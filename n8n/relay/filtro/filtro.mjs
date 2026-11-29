// Sintonía · E1.5 · filtro de entrada (relay R2, v0.4, 29/11/2026: + GRUPOS_ARCHIVO, los grupos que crea el motor (PLAN-grupos §8.4);
// v0.3, 28/11/2026: + R1, secreto en la ruta; v0.2: pid y sin números, relay.D1; v0.1: solo R2)
// Entre Evolution y n8n: reenvía solo lo que E15-00 procesaría (misma regla que n8n/motor/entrada.js v0.5)
// y descarta el resto antes de que cueste una ejecución de n8n. No guarda ni registra contenido: solo conteos.
// Variables: DESTINO (URL del webhook de n8n), GRUPOS (JID, o JID=g_código, separados por coma), PUERTO (8790 por defecto), LOG=1 (un motivo por evento, sin contenido).
// relay.D1 (v0.2): con BACKEND_URL, MOTOR_KEY y SAL_RELAY, cada mensaje sale con `sintonia.pid` y sin números ni nombres (../pid.mjs).
// Sin esas tres, se comporta como v0.1. Si falta una de las tres, no arranca (a medias sería peor que ninguna).
// R1 (v0.3): con SECRETO (mínimo 24 caracteres), solo acepta POST a /in/<SECRETO>; lo demás responde 401 y no llega a n8n.
// Sin SECRETO se comporta como v0.2 (así sigue funcionando el webhook actual hasta cambiar su URL en Evolution).
import http from 'node:http';
import crypto from 'node:crypto';
import { gruposVivos, preparar, nuevaCache } from '../pid.mjs';

/** R1 · ¿la ruta trae el secreto? Comparación en tiempo constante. Sin secreto configurado, todo pasa (v0.2). */
export function autorizado(url, secreto) {
  if (!secreto) return true;
  const ruta = String(url || '').split('?')[0], esperado = '/in/' + secreto;
  const a = Buffer.from(ruta), b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function decidir(body, grupos) {
  const b = body && body.body && !body.event ? body.body : (body || {});
  const ev = String(b.event || '').toLowerCase().replace(/[-_]/g, '.');
  const d = b.data || {};
  if (/^group\.participants\.update$|^groups\.(update|upsert)$/.test(ev)) {
    const g = (Array.isArray(b.data) ? b.data[0] : b.data) || {};
    return grupos.includes(String(g.id || g.groupJid || '')) ? 'pasa' : 'grupo_no_permitido';
  }
  if (!/^messages\.(upsert|update)$/.test(ev)) return 'evento_no_mensaje';
  const key = d.key || {};
  const grupo = String(key.remoteJid || d.remoteJid || '');
  if (!grupo.endsWith('@g.us')) return 'no_es_grupo';
  if (!grupos.includes(grupo)) return 'grupo_no_permitido';
  if (ev === 'messages.update') {
    const msg = d.message || {};
    const esVoto = /poll(Update|Vote)/i.test(String(d.messageType || '')) || d.pollUpdates || msg.pollUpdateMessage || d.votes || d.pollVote;
    if (!esVoto) return 'actualizacion';   // entregado / leído: E15-00 los ignora
  }
  return 'pasa';
}

const esPrincipal = import.meta.url === `file://${process.argv[1]}`;
if (esPrincipal) {
  // v0.4 (29/11, grp): GRUPOS del .env más los grupos que creó el motor y n8n confirmó (GRUPOS_ARCHIVO, opcional; se relee cada 5 s)
  const vivos = gruposVivos(process.env.GRUPOS, process.env.GRUPOS_ARCHIVO || ''), DESTINO = process.env.DESTINO;
  const D1 = ['BACKEND_URL', 'MOTOR_KEY', 'SAL_RELAY'].filter((k) => process.env[k]);
  if (D1.length && D1.length < 3) { console.error('relay.D1 a medias: faltan', ['BACKEND_URL', 'MOTOR_KEY', 'SAL_RELAY'].filter((k) => !process.env[k]).join(', ')); process.exit(1); }
  const conPid = D1.length === 3, cache = nuevaCache();
  const PUERTO = Number(process.env.PUERTO || 8790);
  if (!DESTINO || !vivos().size) { console.error('Falta DESTINO o GRUPOS'); process.exit(1); }
  const DETALLE = process.env.LOG === '1', SECRETO = process.env.SECRETO || '';
  if (SECRETO && SECRETO.length < 24) { console.error('SECRETO muy corto (mínimo 24)'); process.exit(1); }
  const cuenta = {}; const suma = (k) => { cuenta[k] = (cuenta[k] || 0) + 1; if (DETALLE) console.log(new Date().toISOString(), k); };
  setInterval(() => { if (Object.keys(cuenta).length) { console.log(new Date().toISOString(), JSON.stringify(cuenta)); for (const k in cuenta) delete cuenta[k]; } }, 600000);
  async function reenviar(raw, headers, intento = 1) {
    try {
      const r = await fetch(DESTINO, { method: 'POST', headers, body: raw, signal: AbortSignal.timeout(15000) });
      if (r.status >= 500 && intento < 3) throw new Error('n8n ' + r.status);
      suma(r.ok ? 'reenviado' : 'n8n_' + r.status);
    } catch (e) {
      if (intento < 3) return setTimeout(() => reenviar(raw, headers, intento + 1), 2000 * intento);
      suma('fallo_reenvio');
    }
  }
  http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/salud') { res.writeHead(200); return res.end('ok'); }
    if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
    if (!autorizado(req.url, SECRETO)) { suma('sin_secreto'); req.resume(); res.writeHead(401); return res.end(); }   // R1
    const partes = []; let largo = 0;
    req.on('data', c => { largo += c.length; if (largo < 5e6) partes.push(c); });
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}');   // Evolution no espera a n8n
      const raw = Buffer.concat(partes);
      let body; try { body = JSON.parse(raw.toString('utf8')); } catch { return suma('json_invalido'); }
      const r = decidir(body, [...vivos().keys()]);
      if (r !== 'pasa') return suma(r);
      const h = { 'content-type': req.headers['content-type'] || 'application/json' };
      for (const k of Object.keys(req.headers)) if (/^(authorization|x-|apikey)/i.test(k)) h[k] = req.headers[k];
      if (!conPid) return reenviar(raw, h);
      preparar(body, { grupos: vivos(), sal: process.env.SAL_RELAY, url: process.env.BACKEND_URL, key: process.env.MOTOR_KEY, cache })
        .then((limpio) => { suma('pid_' + limpio.sintonia.motivo); reenviar(Buffer.from(JSON.stringify(limpio)), Object.assign(h, { 'content-type': 'application/json' })); })
        .catch(() => suma('fallo_preparar'));   // sin limpiar no se reenvía: n8n no debe ver números
    });
  }).listen(PUERTO, () => console.log('filtro v0.4 en', PUERTO, '· R1:', SECRETO ? 'sí' : 'no', '· grupos:', vivos().size, '· archivo:', !!process.env.GRUPOS_ARCHIVO, '· pid:', conPid ? 'sí (relay.D1)' : 'no'));
}
