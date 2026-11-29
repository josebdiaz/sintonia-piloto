// Sintonía · E1.5 · relay de salida (R4–R8 de ../SPEC.md, v0.1, 28/11/2026). Sin desplegar: n = 0.
// n8n → relay → Evolution. La llave de Evolution vive solo aquí; n8n manda con su token y la firma de relay.D2 (../firma.js).
// Hace: autentica a n8n (Bearer), verifica la firma, frena lo que no debe salir (R5), deduplica por req_id, encola por grupo
// en orden (R4), respeta un ritmo por grupo (R6), tiene interruptor global (R7) y avisa los fallos sin texto (R8).
// No guarda texto en registros. La cola sí lo guarda en disco mientras espera (máximo 24 h) y lo borra al entregarlo.
// Variables (.env del servidor, nunca en el repo):
//   EVOLUTION_URL, EVOLUTION_KEY, INSTANCIA · RELAY_TOKEN (n8n) · RELAY_ADMIN (pausa) · FIRMA_CLAVE (≥ 32, la misma de n8n)
//   GRUPOS (JID o JID=g_código, separados por coma; los mismos del filtro) · ERRORES_URL (webhook de n8n para R8, opcional)
//   PUERTO (8791) · COLA (archivo, ./cola-salida.json) · POR_MINUTO (6 por grupo) · PAUSA_MS (1500 entre mensajes del mismo grupo)
//   PAUSA=1 arranca pausado · LOG=1 un renglón por evento (sin texto ni números)
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { leerGrupos } from '../pid.mjs';

const FIRMA = createRequire(import.meta.url)('../firma.js');
export const VERSION = 'salida v0.1';
const CORCHETES = /[\[\]]|\{\{|\}\}/;        // n8n.N3: nada sin completar al grupo (misma regla que SW · Enviar)
const MAX_CUERPO = 16 * 1024;                // SPEC §5
const VIDA_MS = 24 * 3600e3;                 // SPEC §4: máximo 24 h en cola
const REINTENTOS = 6;                        // 2, 4, 8, 16, 32, 64 s
const REQ_ID = /^[\w.:-]{8,120}$/;

/** R5 · ¿puede salir? Devuelve { ok: true, msj } o { ok: false, status, motivo }. Pura: se prueba sin red. */
export function validar(m, { grupos, clave, ahora = Date.now() }) {
  if (!m || typeof m !== 'object') return { ok: false, status: 400, motivo: 'json_invalido' };
  if (!REQ_ID.test(String(m.req_id || ''))) return { ok: false, status: 422, motivo: 'sin_req_id' };
  const grupo = String(m.grupo || '');
  if (!grupo.endsWith('@g.us') || !grupos.has(grupo)) return { ok: false, status: 422, motivo: 'grupo_no_permitido' };
  const tipo = m.tipo === 'encuesta' ? 'encuesta' : (m.tipo === undefined || m.tipo === 'texto' ? 'texto' : '');
  if (!tipo) return { ok: false, status: 422, motivo: 'tipo_invalido' };
  let cuerpo;
  if (tipo === 'texto') {
    const t = String(m.texto ?? '');
    if (!t.trim()) return { ok: false, status: 422, motivo: 'sin_texto' };
    if (t.length > 4096) return { ok: false, status: 422, motivo: 'muy_largo' };
    if (CORCHETES.test(t)) return { ok: false, status: 422, motivo: 'corchetes' };
    cuerpo = { text: t };
  } else {
    const e = m.encuesta || {}, q = String(e.pregunta ?? '').trim(), ops = (e.opciones || []).map((o) => String(o).trim()).filter(Boolean);
    if (!q) return { ok: false, status: 422, motivo: 'encuesta_sin_pregunta' };
    if (ops.length < 2 || ops.length > 12) return { ok: false, status: 422, motivo: 'encuesta_' + ops.length + '_opciones' };
    if (new Set(ops.map((o) => o.toLowerCase())).size !== ops.length) return { ok: false, status: 422, motivo: 'encuesta_opciones_repetidas' };
    if (q.length > 255 || ops.some((o) => o.length > 100)) return { ok: false, status: 422, motivo: 'encuesta_muy_larga' };
    if (CORCHETES.test([q, ...ops].join(' '))) return { ok: false, status: 422, motivo: 'corchetes' };
    cuerpo = { name: q, values: ops, selectableCount: e.multiple ? ops.length : 1 };
  }
  if (!m.firma) return { ok: false, status: 422, motivo: 'sin_aprobacion' };
  const f = FIRMA.verificar(m, clave, ahora);
  if (!f.ok) return { ok: false, status: 422, motivo: 'firma_' + f.motivo };
  return { ok: true, msj: { req_id: String(m.req_id), grupo, tipo, cuerpo, t_llega: ahora, intentos: 0, t_proximo: 0 } };
}

const igual = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };
const bearer = (req) => String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');

/** Arma el relay de salida. cfg.enviar(msj) → Promise<{ status }> se puede cambiar en pruebas (Evolution falso). */
export function crearSalida(cfg) {
  const c = Object.assign({ porMinuto: 6, pausaMs: 1500, pausado: false, archivo: '', ahora: () => Date.now(), log: () => {}, avisar: async () => {} }, cfg);
  if (!c.token || !c.admin || igual(c.token, c.admin)) throw new Error('RELAY_TOKEN y RELAY_ADMIN son obligatorios y distintos');
  if (!c.clave || String(c.clave).length < 32) throw new Error('FIRMA_CLAVE falta o es corta');
  if (!c.grupos || !c.grupos.size) throw new Error('GRUPOS vacío');
  const st = { cola: [], vistos: {}, pausado: !!c.pausado, ultimo_error: '', cuenta: {}, ritmo: {}, enviando: {} };
  const suma = (k) => { st.cuenta[k] = (st.cuenta[k] || 0) + 1; c.log(k); };

  // R4 · la cola sobrevive a un reinicio. Se escribe completa en un archivo temporal y se renombra (no queda a medias).
  function guardar() {
    if (!c.archivo) return;
    const tmp = c.archivo + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ v: 1, cola: st.cola, vistos: st.vistos }), { mode: 0o600 });
    fs.renameSync(tmp, c.archivo);
  }
  if (c.archivo && fs.existsSync(c.archivo)) {
    try { const j = JSON.parse(fs.readFileSync(c.archivo, 'utf8')); st.cola = j.cola || []; st.vistos = j.vistos || {}; suma('cola_recuperada_' + st.cola.length); }
    catch { suma('cola_ilegible'); }
  }
  function limpiarVistos() { const lim = c.ahora() - VIDA_MS; for (const k in st.vistos) if (st.vistos[k] < lim) delete st.vistos[k]; }

  function recibir(m) {
    if (st.pausado) return { status: 503, motivo: 'pausado' };
    const v = validar(m, { grupos: c.grupos, clave: c.clave, ahora: c.ahora() });
    if (!v.ok) { suma('rechazo_' + v.motivo); if (v.motivo === 'corchetes') avisar(v.motivo, m); return { status: v.status, motivo: v.motivo }; }
    limpiarVistos();
    if (st.vistos[v.msj.req_id]) { suma('repetido'); return { status: 409, motivo: 'repetido' }; }
    st.vistos[v.msj.req_id] = c.ahora(); st.cola.push(v.msj); guardar(); suma('en_cola');
    const posicion = st.cola.filter((x) => x.grupo === v.msj.grupo).length;
    setImmediate(bombear);
    return { status: 202, motivo: 'en_cola', posicion };
  }

  // R8 · a una persona, sin texto: solo req_id, código del grupo y motivo
  function avisar(motivo, m) {
    st.ultimo_error = motivo;
    const g = m && c.grupos.get(String(m.grupo || ''));
    Promise.resolve(c.avisar({ v: 1, origen: 'relay_salida', codigo: 'relay_' + motivo, req_id: String((m && m.req_id) || '').slice(0, 120), grupo_id: g || '' })).catch(() => suma('aviso_fallido'));
  }

  // R6 · por grupo: un mensaje a la vez, PAUSA_MS entre dos y como mucho POR_MINUTO en 60 s. El orden de llegada no se rompe:
  // si el primero de un grupo falla, ese grupo espera su reintento y los de atrás no lo adelantan.
  function listoParaGrupo(g, t) {
    const r = st.ritmo[g] || (st.ritmo[g] = []);
    while (r.length && t - r[0] > 60e3) r.shift();
    if (r.length >= c.porMinuto) return false;
    return !r.length || t - r[r.length - 1] >= c.pausaMs;
  }
  let timer = null;
  function programar(ms) { if (timer) return; timer = setTimeout(() => { timer = null; bombear(); }, Math.max(5, ms)); }
  async function bombear() {
    if (st.pausado) return;
    const t = c.ahora();
    const caducos = st.cola.filter((x) => t - x.t_llega > VIDA_MS);
    if (caducos.length) { st.cola = st.cola.filter((x) => t - x.t_llega <= VIDA_MS); caducos.forEach((x) => { suma('caducado'); avisar('caducado', x); }); guardar(); }
    const grupos = [...new Set(st.cola.map((x) => x.grupo))];
    let espera = Infinity;
    for (const g of grupos) {
      if (st.enviando[g]) continue;
      const m = st.cola.find((x) => x.grupo === g);
      if (m.t_proximo > t) { espera = Math.min(espera, m.t_proximo - t); continue; }
      if (!listoParaGrupo(g, t)) { espera = Math.min(espera, c.pausaMs); continue; }
      st.enviando[g] = true; st.ritmo[g].push(t);
      enviarUno(m).finally(() => { st.enviando[g] = false; setImmediate(bombear); });
    }
    if (espera < Infinity) programar(espera);
  }
  async function enviarUno(m) {
    const t0 = c.ahora();
    let status = 0;
    try { status = Number((await c.enviar(m)).status) || 0; } catch { status = 0; }
    if (st.pausado && status === 0) return;   // se pausó mientras salía: se reintenta al reanudar
    if (status >= 200 && status < 300) { st.cola = st.cola.filter((x) => x !== m); guardar(); suma('enviado'); c.log('latencia_ms ' + (c.ahora() - t0)); return; }
    const definitivo = status >= 400 && status < 500 && status !== 408 && status !== 429;
    m.intentos++;
    if (definitivo || m.intentos >= REINTENTOS) {
      st.cola = st.cola.filter((x) => x !== m); guardar(); suma('fallo_' + (definitivo ? 'evolution_' + status : 'reintentos'));
      avisar(definitivo ? 'evolution_' + status : 'sin_entregar', m); return;
    }
    m.t_proximo = c.ahora() + 2000 * 2 ** (m.intentos - 1); guardar(); suma('reintento');
  }

  function leerCuerpo(req) {
    return new Promise((ok) => {
      const partes = []; let largo = 0, grande = false;
      req.on('data', (x) => { largo += x.length; if (largo > MAX_CUERPO) grande = true; else partes.push(x); });
      req.on('end', () => ok(grande ? { grande: true } : { raw: Buffer.concat(partes).toString('utf8') }));
    });
  }
  const responder = (res, status, o) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  const server = http.createServer(async (req, res) => {
    const ruta = String(req.url || '').split('?')[0];
    if (req.method === 'GET' && ruta === '/salud')
      return responder(res, 200, { ok: true, version: VERSION, pausado: st.pausado, en_cola: st.cola.length, ultimo_error: st.ultimo_error });
    if (req.method === 'GET' && ruta === '/metricas') { if (!igual(bearer(req), c.admin)) return responder(res, 401, { ok: false }); return responder(res, 200, { ok: true, cuenta: st.cuenta }); }
    if (req.method !== 'POST') return responder(res, 405, { ok: false });
    if (ruta === '/pausa' || ruta === '/reanudar') {
      if (!igual(bearer(req), c.admin)) { suma('admin_no_autorizado'); return responder(res, 401, { ok: false }); }
      st.pausado = ruta === '/pausa'; suma(st.pausado ? 'pausado' : 'reanudado');
      if (!st.pausado) setImmediate(bombear);
      return responder(res, 200, { ok: true, pausado: st.pausado, en_cola: st.cola.length });
    }
    if (ruta !== '/out') return responder(res, 404, { ok: false });
    if (!igual(bearer(req), c.token)) { suma('no_autorizado'); return responder(res, 401, { ok: false, motivo: 'no_autorizado' }); }
    const b = await leerCuerpo(req);
    if (b.grande) { suma('muy_grande'); return responder(res, 413, { ok: false, motivo: 'muy_grande' }); }
    let m; try { m = JSON.parse(b.raw); } catch { suma('json_invalido'); return responder(res, 400, { ok: false, motivo: 'json_invalido' }); }
    const r = recibir(m);
    return responder(res, r.status, { ok: r.status === 202, motivo: r.motivo, posicion: r.posicion });
  });
  return { server, st, recibir, bombear, pausar: (p) => { st.pausado = !!p; if (!p) setImmediate(bombear); } };
}

/** Envío real a Evolution 2.3.x (mismas rutas que SW · Enviar). */
export function enviarEvolution({ url, key, instancia, fetch: f = fetch }) {
  return async (m) => {
    const ruta = m.tipo === 'encuesta' ? 'sendPoll' : 'sendText';
    const r = await f(`${url}/message/${ruta}/${instancia}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: key },
      body: JSON.stringify(Object.assign({ number: m.grupo }, m.cuerpo)), signal: AbortSignal.timeout(20000) });
    return { status: r.status };
  };
}

const esPrincipal = import.meta.url === `file://${process.argv[1]}`;
if (esPrincipal) {
  const e = process.env, faltan = ['EVOLUTION_URL', 'EVOLUTION_KEY', 'INSTANCIA', 'RELAY_TOKEN', 'RELAY_ADMIN', 'FIRMA_CLAVE', 'GRUPOS'].filter((k) => !e[k]);
  if (faltan.length) { console.error('Faltan variables:', faltan.join(', ')); process.exit(1); }
  const DETALLE = e.LOG === '1';
  const s = crearSalida({
    token: e.RELAY_TOKEN, admin: e.RELAY_ADMIN, clave: e.FIRMA_CLAVE, grupos: leerGrupos(e.GRUPOS),
    archivo: e.COLA || './cola-salida.json', porMinuto: Number(e.POR_MINUTO || 6), pausaMs: Number(e.PAUSA_MS || 1500), pausado: e.PAUSA === '1',
    enviar: enviarEvolution({ url: e.EVOLUTION_URL, key: e.EVOLUTION_KEY, instancia: e.INSTANCIA }),
    avisar: e.ERRORES_URL ? (o) => fetch(e.ERRORES_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(10000) }) : async () => {},
    log: (k) => { if (DETALLE) console.log(new Date().toISOString(), k); }
  });
  setInterval(() => console.log(new Date().toISOString(), JSON.stringify(s.st.cuenta)), 600000);
  s.server.listen(Number(e.PUERTO || 8791), () => { console.log(VERSION, 'en', e.PUERTO || 8791, '· grupos:', leerGrupos(e.GRUPOS).size, '· pausado:', s.st.pausado); s.bombear(); });
}
