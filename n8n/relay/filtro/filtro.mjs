// Sintonía · E1.5 · filtro de entrada (relay R2, v0.1, 28/11/2026)
// Entre Evolution y n8n: reenvía solo lo que E15-00 procesaría (misma regla que n8n/motor/entrada.js v0.5)
// y descarta el resto antes de que cueste una ejecución de n8n. No guarda ni registra contenido: solo conteos.
// Variables: DESTINO (URL del webhook de n8n), GRUPOS (JID separados por coma), PUERTO (8790 por defecto), LOG=1 (un motivo por evento, sin contenido).
import http from 'node:http';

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
  const DESTINO = process.env.DESTINO, GRUPOS = String(process.env.GRUPOS || '').split(',').map(s => s.trim()).filter(Boolean);
  const PUERTO = Number(process.env.PUERTO || 8790);
  if (!DESTINO || !GRUPOS.length) { console.error('Falta DESTINO o GRUPOS'); process.exit(1); }
  const DETALLE = process.env.LOG === '1';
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
    const partes = []; let largo = 0;
    req.on('data', c => { largo += c.length; if (largo < 5e6) partes.push(c); });
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}');   // Evolution no espera a n8n
      const raw = Buffer.concat(partes);
      let body; try { body = JSON.parse(raw.toString('utf8')); } catch { return suma('json_invalido'); }
      const r = decidir(body, GRUPOS);
      if (r !== 'pasa') return suma(r);
      const h = { 'content-type': req.headers['content-type'] || 'application/json' };
      for (const k of Object.keys(req.headers)) if (/^(authorization|x-|apikey)/i.test(k)) h[k] = req.headers[k];
      reenviar(raw, h);
    });
  }).listen(PUERTO, () => console.log('filtro v0.1 en', PUERTO, '· grupos:', GRUPOS.length));
}
