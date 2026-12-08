// Sintonía · E1.5 · relay de salida (R4–R8 de ../SPEC.md, v0.3, 29/11/2026: avisa la entrega con el id del mensaje, relay.D4;
// v0.2, 29/11/2026: a una persona por pid; v0.1, 28/11/2026). n = 0.
// v0.3 · relay.D4 (dec. equipo, 29/11: «que avise»): cuando Evolution responde 2xx, el relay lee el id que WhatsApp le dio al mensaje
// (`key.id`) y lo manda a ENTREGADO_URL (webhook de `SW · Entregado` en n8n) con { req_id, id_mensaje, tipo, grupo, paso }. Sin texto,
// sin número y sin nombre. Así E15-00 encuentra el id en `e15_enviados` (pausa.P2) y la encuesta queda en `e15_encuestas` con su id.
// El aviso no frena la cola: se reintenta 3 veces (1, 3 y 9 s) y, si no llega, avisa por R8 (`relay_entrega_sin_aviso`).
// v0.2 · B1 del motor (n8n.N18, aceptación): `pid` en el mensaje = a una persona del grupo. El número lo resuelve AQUÍ el relay con
// view=miembros_relay del backend 2.11.0 (RELAY_KEY), en memoria y por 5 min; nunca va a la cola, a los registros ni a n8n.
// El nombre de pila (d-acep.3: «el nombre lo pone el código en la plantilla; el modelo no lo ve») lo pone también el relay:
// n8n firma el texto con la marca @@NOMBRE@@ y el relay la cambia al enviar. Sin nombre, la marca y su coma se quitan.
// n8n → relay → Evolution. La llave de Evolution vive solo aquí; n8n manda con su token y la firma de relay.D2 (../firma.js).
// Hace: autentica a n8n (Bearer), verifica la firma, frena lo que no debe salir (R5), deduplica por req_id, encola por grupo
// en orden (R4), respeta un ritmo por grupo (R6), tiene interruptor global (R7) y avisa los fallos sin texto (R8).
// No guarda texto en registros. La cola sí lo guarda en disco mientras espera (máximo 24 h) y lo borra al entregarlo.
// Variables (.env del servidor, nunca en el repo):
//   EVOLUTION_URL, EVOLUTION_KEY, INSTANCIA · RELAY_TOKEN (n8n) · RELAY_ADMIN (pausa) · FIRMA_CLAVE (≥ 32, la misma de n8n)
//   GRUPOS (JID o JID=g_código, separados por coma; los mismos del filtro) · ERRORES_URL (webhook de n8n para R8, opcional)
//   PUERTO (8791) · COLA (archivo, ./cola-salida.json) · POR_MINUTO (6 por grupo) · PAUSA_MS (1500 entre mensajes del mismo grupo)
//   PAUSA=1 arranca pausado · LOG=1 un renglón por evento (sin texto ni números)
//   BACKEND_URL y RELAY_KEY (v0.2, opcionales): sin ellas, un mensaje con pid se rechaza (422 persona_sin_backend)
//   GRUPOS_ARCHIVO (v0.3, grp.G1 = B): grupos que creó el motor y n8n confirmó; con BACKEND_URL y RELAY_KEY habilita POST /grupo y
//   /grupo/confirmar (./grupo.mjs). RESPALDO_MAX (5), RESPALDO_PAUSA_MIN_MS (8000), RESPALDO_PAUSA_MAX_MS (25000): provisionales hasta relay.D3
//   ENTREGADO_URL y ENTREGADO_TOKEN (v0.3): webhook de `SW · Entregado` y su clave (cabecera x-sintonia-relay). Sin ellas, la
//   salida no arranca: sin aviso de entrega, cada texto del motor pausaría el grupo (pausa.P2)
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { gruposVivos } from '../pid.mjs';
import { crearGrupos, evolutionGrupos } from './grupo.mjs';

const FIRMA = createRequire(import.meta.url)('../firma.js');
export const VERSION = 'salida v0.3.1';
const PASO = /^\/?[\w-]{1,40}$/;
const GID_RE = /^g_[0-9a-f]{10}$/;              // v0.3: el paso viaja de ida y vuelta (no lleva texto)
const PID = /^p_[0-9a-z]{10}$/;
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
  const pid = m.pid === undefined || m.pid === '' ? '' : String(m.pid);
  // v0.3 · D8 (dec. equipo 29/11): a quien organiza un parche en reclutamiento, que aún no tiene grupo de WhatsApp. `grupo` = g_… y
  // solo con pid; el backend (≥ 2.12.0) solo devuelve a quien organiza para un grupo en reclutando, así que no sale a nadie más.
  const sinGrupo = GID_RE.test(grupo);
  if (sinGrupo && !pid) return { ok: false, status: 422, motivo: 'grupo_no_permitido' };
  if (!sinGrupo && (!grupo.endsWith('@g.us') || !grupos.has(grupo))) return { ok: false, status: 422, motivo: 'grupo_no_permitido' };
  if (pid && !PID.test(pid)) return { ok: false, status: 422, motivo: 'pid_invalido' };
  if (pid && !sinGrupo && !grupos.get(grupo)) return { ok: false, status: 422, motivo: 'persona_sin_codigo_de_grupo' };   // GRUPOS necesita jid=g_código
  if (pid && m.tipo === 'encuesta') return { ok: false, status: 422, motivo: 'persona_solo_texto' };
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
  const paso = PASO.test(String(m.paso || '')) ? String(m.paso) : '';
  return { ok: true, msj: Object.assign({ req_id: String(m.req_id), grupo, tipo, cuerpo, paso, t_llega: ahora, intentos: 0, t_proximo: 0 },
    pid ? { pid, grupo_id: sinGrupo ? grupo : grupos.get(grupo) } : {}) };
}

/** v0.2 · cambia @@NOMBRE@@ por el nombre de pila (solo letras, 20 como máximo). Sin nombre: «@@NOMBRE@@, ¿c…» → «¿C…». */
export function conNombre(cuerpo, nombre) {
  const t = String((cuerpo && cuerpo.text) || '');
  if (!t.includes('@@NOMBRE@@')) return cuerpo;
  const n = String(nombre || '').replace(/[^\p{L} '-]/gu, '').trim().split(/\s+/)[0].slice(0, 20);
  const txt = n ? t.split('@@NOMBRE@@').join(n)
    : t.replace(/,\s*@@NOMBRE@@/g, '').replace(/@@NOMBRE@@,?\s*([¿¡]?)(\p{L})/gu, (_, p, c) => p + c.toUpperCase()).split('@@NOMBRE@@').join('');
  return Object.assign({}, cuerpo, { text: txt });
}

/** Cola y ritmo: cada persona es su propio carril; al grupo, el grupo. */
export function carrilDe(m) { return m.pid ? m.grupo + '#' + m.pid : m.grupo; }

/** v0.2 · resuelve pid → número con view=miembros_relay (RELAY_KEY). Caché en memoria por grupo, 5 min. Devuelve dígitos o ''. */
export function resolverMiembros({ backend, llave, fetch: f = fetch, ttlMs = 300000, ahora = () => Date.now() }) {
  const cache = new Map();
  return async (grupo_id, pid) => {
    let c = cache.get(grupo_id);
    if (!c || ahora() - c.t > ttlMs) {
      const r = await f(backend + '?view=miembros_relay&grupo_id=' + encodeURIComponent(grupo_id) + '&key=' + encodeURIComponent(llave), { signal: AbortSignal.timeout(15000) });
      const j = await r.json().catch(() => ({}));
      if (!j || !j.ok) return '';
      c = { t: ahora(), m: new Map((j.miembros || []).map((x) => [String(x.pid), { d: String(x.whatsapp || '').replace(/\D/g, ''), n: String(x.nombre_pila || '') }])) }; cache.set(grupo_id, c);
    }
    const x = c.m.get(String(pid));
    if (!x || !x.d) return '';
    return { numero: x.d.length === 10 && x.d.startsWith('3') ? '57' + x.d : x.d, nombre: x.n };   // la hoja guarda +57…; Evolution quiere solo dígitos
  };
}


const igual = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };
const bearer = (req) => String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');

/** Arma el relay de salida. cfg.enviar(msj) → Promise<{ status }> se puede cambiar en pruebas (Evolution falso). */
export function crearSalida(cfg) {
  const c = Object.assign({ porMinuto: 6, pausaMs: 1500, pausado: false, archivo: '', ahora: () => Date.now(), log: () => {}, avisar: async () => {},
    entregado: null, esperaAviso: (ms) => new Promise((ok) => setTimeout(ok, ms)) }, cfg);
  if (typeof c.entregado !== 'function') throw new Error('Falta el aviso de entrega (ENTREGADO_URL y ENTREGADO_TOKEN, relay.D4)');
  if (!c.token || !c.admin || igual(c.token, c.admin)) throw new Error('RELAY_TOKEN y RELAY_ADMIN son obligatorios y distintos');
  if (!c.clave || String(c.clave).length < 32) throw new Error('FIRMA_CLAVE falta o es corta');
  const G = () => (typeof c.grupos === 'function' ? c.grupos() : c.grupos);   // v0.3: Map fijo o lista viva (GRUPOS_ARCHIVO)
  if (!c.grupos || !G().size) throw new Error('GRUPOS vacío');
  const personas = typeof c.resolver === 'function';   // v0.2: sin resolver, nada a una persona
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
    if (m && m.pid && !personas) { suma('rechazo_persona_sin_backend'); return { status: 422, motivo: 'persona_sin_backend' }; }
    const v = validar(m, { grupos: G(), clave: c.clave, ahora: c.ahora() });
    if (!v.ok) { suma('rechazo_' + v.motivo); if (v.motivo === 'corchetes') avisar(v.motivo, m); return { status: v.status, motivo: v.motivo }; }
    limpiarVistos();
    if (st.vistos[v.msj.req_id]) { suma('repetido'); return { status: 409, motivo: 'repetido' }; }
    st.vistos[v.msj.req_id] = c.ahora(); st.cola.push(v.msj); guardar(); suma('en_cola');
    const posicion = st.cola.filter((x) => carrilDe(x) === carrilDe(v.msj)).length;
    setImmediate(bombear);
    return { status: 202, motivo: 'en_cola', posicion };
  }

  // v0.3 · grp.G1 = B: el respaldo por enlace entra a la cola como un mensaje a una persona (el número se resuelve al enviar)
  function encolarPersona(x) {
    if (st.vistos[x.req_id]) return false;
    st.vistos[x.req_id] = c.ahora();
    st.cola.push({ req_id: x.req_id, grupo: x.jid, tipo: 'texto', cuerpo: { text: x.texto }, paso: '/invitacion', pid: x.pid, grupo_id: x.grupo_id,
      t_llega: c.ahora(), intentos: 0, t_proximo: x.t_proximo || 0 });
    guardar(); suma('respaldo_en_cola'); setImmediate(bombear); return true;
  }
  const grupos = c.gruposMotor ? crearGrupos(Object.assign({ clave: c.clave, ahora: c.ahora, encolarPersona }, c.gruposMotor)) : null;

  // R8 · a una persona, sin texto: solo req_id, código del grupo y motivo
  function avisar(motivo, m) {
    st.ultimo_error = motivo;
    const g = m && ((/^g_[0-9a-f]{10}$/i.test(String(m.grupo_id || '')) && String(m.grupo_id)) || G().get(String(m.grupo || '')));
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
    const grupos = [...new Set(st.cola.map(carrilDe))];
    let espera = Infinity;
    for (const g of grupos) {
      if (st.enviando[g]) continue;
      const m = st.cola.find((x) => carrilDe(x) === g);
      if (m.t_proximo > t) { espera = Math.min(espera, m.t_proximo - t); continue; }
      if (!listoParaGrupo(g, t)) { espera = Math.min(espera, c.pausaMs); continue; }
      st.enviando[g] = true; st.ritmo[g].push(t);
      enviarUno(m).finally(() => { st.enviando[g] = false; setImmediate(bombear); });
    }
    if (espera < Infinity) programar(espera);
  }
  // v0.3 · relay.D4: aviso de entrega a n8n. Fuera de la cola (no la frena); 3 reintentos; si no llega, R8 sin texto.
  async function avisarEntrega(m, id) {
    const o = { v: 1, origen: 'relay_salida', req_id: m.req_id, id_mensaje: String(id || ''), tipo: m.tipo, paso: m.paso || '',
      grupo: m.pid ? '' : m.grupo, grupo_id: m.grupo_id || G().get(m.grupo) || '', a_persona: !!m.pid, t: new Date(c.ahora()).toISOString() };
    if (!o.id_mensaje) suma('entrega_sin_id');
    for (const ms of [0, 1000, 3000, 9000]) {
      if (ms) await c.esperaAviso(ms);
      try { const r = await c.entregado(o); if (r && r.status >= 200 && r.status < 300) { suma('entrega_avisada'); return; } } catch { /* reintenta */ }
    }
    suma('entrega_sin_aviso'); avisar('entrega_sin_aviso', m);
  }
  async function enviarUno(m) {
    const t0 = c.ahora();
    let status = 0, id = '';
    try {
      if (m.pid) {   // v0.2: el número se busca al enviar, en memoria; si no aparece, es definitivo y avisa sin número
        const num = await c.resolver(m.grupo_id, m.pid).catch(() => null);
        if (num === null) status = 0;
        else if (!num) status = 404;
        else { const r = await c.enviar(Object.assign({}, m, { destino: num.numero || num, cuerpo: conNombre(m.cuerpo, num.nombre) })); status = Number(r.status) || 0; id = r.id || ''; }
      } else { const r = await c.enviar(m); status = Number(r.status) || 0; id = r.id || ''; }
    } catch { status = 0; }
    if (st.pausado && status === 0) return;   // se pausó mientras salía: se reintenta al reanudar
    if (status >= 200 && status < 300) {
      st.cola = st.cola.filter((x) => x !== m); guardar(); suma('enviado'); c.log('latencia_ms ' + (c.ahora() - t0));
      avisarEntrega(m, id).catch(() => suma('entrega_sin_aviso'));
      return;
    }
    const definitivo = status >= 400 && status < 500 && status !== 408 && status !== 429;
    m.intentos++;
    if (definitivo || m.intentos >= REINTENTOS) {
      st.cola = st.cola.filter((x) => x !== m); guardar(); suma('fallo_' + (definitivo ? 'evolution_' + status : 'reintentos'));
      avisar(m.pid && status === 404 ? 'persona_no_encontrada' : definitivo ? 'evolution_' + status : 'sin_entregar', m); return;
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
    if (ruta === '/grupo' || ruta === '/grupo/confirmar') {   // v0.3 · grp.G1 = B
      if (!grupos) return responder(res, 404, { ok: false, motivo: 'grupos_apagado' });
      if (st.pausado) return responder(res, 503, { ok: false, motivo: 'pausado' });
      if (!igual(bearer(req), c.token)) { suma('no_autorizado'); return responder(res, 401, { ok: false, motivo: 'no_autorizado' }); }
      const bg = await leerCuerpo(req);
      if (bg.grande) return responder(res, 413, { ok: false, motivo: 'muy_grande' });
      let mg; try { mg = JSON.parse(bg.raw); } catch { return responder(res, 400, { ok: false, motivo: 'json_invalido' }); }
      const r = ruta === '/grupo' ? await grupos.crear(mg) : grupos.confirmar(mg);
      suma((ruta === '/grupo' ? 'grupo_' : 'grupo_confirmar_') + (r.ok ? 'ok' : r.motivo));
      const { status, ...cuerpo } = r;
      return responder(res, status, Object.assign({ ok: !!r.ok }, cuerpo));
    }
    if (ruta !== '/out') return responder(res, 404, { ok: false });
    if (!igual(bearer(req), c.token)) { suma('no_autorizado'); return responder(res, 401, { ok: false, motivo: 'no_autorizado' }); }
    const b = await leerCuerpo(req);
    if (b.grande) { suma('muy_grande'); return responder(res, 413, { ok: false, motivo: 'muy_grande' }); }
    let m; try { m = JSON.parse(b.raw); } catch { suma('json_invalido'); return responder(res, 400, { ok: false, motivo: 'json_invalido' }); }
    const r = recibir(m);
    return responder(res, r.status, { ok: r.status === 202, motivo: r.motivo, posicion: r.posicion });
  });
  return { server, st, recibir, bombear, grupos, pausar: (p) => { st.pausado = !!p; if (!p) setImmediate(bombear); } };
}

/** Envío real a Evolution 2.3.x (mismas rutas que SW · Enviar). */
export function enviarEvolution({ url, key, instancia, fetch: f = fetch }) {
  return async (m) => {
    const ruta = m.tipo === 'encuesta' ? 'sendPoll' : 'sendText';
    const r = await f(`${url}/message/${ruta}/${instancia}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: key },
      body: JSON.stringify(Object.assign({ number: m.destino || m.grupo }, m.cuerpo)), signal: AbortSignal.timeout(20000) });
    const j = await r.json().catch(() => ({}));   // v0.3: Evolution 2.3.x responde el mensaje con key.id
    return { status: r.status, id: String((j && j.key && j.key.id) || '') };
  };
}

/** v0.3 · aviso de entrega al webhook de `SW · Entregado` (relay.D4). La clave va en la cabecera, nunca en la URL. */
export function avisoEntrega({ url, token, fetch: f = fetch }) {
  return (o) => f(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sintonia-relay': token }, body: JSON.stringify(o), signal: AbortSignal.timeout(10000) })
    .then((r) => ({ status: r.status }));
}

const esPrincipal = import.meta.url === `file://${process.argv[1]}`;
if (esPrincipal) {
  const e = process.env, faltan = ['EVOLUTION_URL', 'EVOLUTION_KEY', 'INSTANCIA', 'RELAY_TOKEN', 'RELAY_ADMIN', 'FIRMA_CLAVE', 'GRUPOS', 'ENTREGADO_URL', 'ENTREGADO_TOKEN'].filter((k) => !e[k]);
  if (faltan.length) { console.error('Faltan variables:', faltan.join(', ')); process.exit(1); }
  const DETALLE = e.LOG === '1';
  const s = crearSalida({
    token: e.RELAY_TOKEN, admin: e.RELAY_ADMIN, clave: e.FIRMA_CLAVE, grupos: gruposVivos(e.GRUPOS, e.GRUPOS_ARCHIVO || ''),
    gruposMotor: e.GRUPOS_ARCHIVO && e.BACKEND_URL && e.RELAY_KEY ? {
      archivo: e.GRUPOS_ARCHIVO,
      evo: evolutionGrupos({ url: e.EVOLUTION_URL, key: e.EVOLUTION_KEY, instancia: e.INSTANCIA }),
      miembros: (gid) => fetch(e.BACKEND_URL + '?view=miembros_relay&grupo_id=' + encodeURIComponent(gid) + '&key=' + encodeURIComponent(e.RELAY_KEY), { signal: AbortSignal.timeout(15000) }).then((r) => r.json()),
      respaldo: { max: Number(e.RESPALDO_MAX || 5), pausaMinMs: Number(e.RESPALDO_PAUSA_MIN_MS || 8000), pausaMaxMs: Number(e.RESPALDO_PAUSA_MAX_MS || 25000) } } : null,
    archivo: e.COLA || './cola-salida.json', porMinuto: Number(e.POR_MINUTO || 6), pausaMs: Number(e.PAUSA_MS || 1500), pausado: e.PAUSA === '1',
    enviar: enviarEvolution({ url: e.EVOLUTION_URL, key: e.EVOLUTION_KEY, instancia: e.INSTANCIA }),
    resolver: e.BACKEND_URL && e.RELAY_KEY ? resolverMiembros({ backend: e.BACKEND_URL, llave: e.RELAY_KEY }) : undefined,
    entregado: avisoEntrega({ url: e.ENTREGADO_URL, token: e.ENTREGADO_TOKEN }),
    avisar: e.ERRORES_URL ? (o) => fetch(e.ERRORES_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(10000) }) : async () => {},
    log: (k) => { if (DETALLE) console.log(new Date().toISOString(), k); }
  });
  setInterval(() => console.log(new Date().toISOString(), JSON.stringify(s.st.cuenta)), 600000);
  s.server.listen(Number(e.PUERTO || 8791), () => { console.log(VERSION, 'en', e.PUERTO || 8791, '· grupos:', s.st && gruposVivos(e.GRUPOS, e.GRUPOS_ARCHIVO || '')().size, '· crear grupos:', !!s.grupos, '· a personas:', !!(e.BACKEND_URL && e.RELAY_KEY), '· pausado:', s.st.pausado); s.bombear(); });
}
