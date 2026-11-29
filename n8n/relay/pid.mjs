// Sintonía · E1.5 · el relay pone el pid (relay.D1, v0.1, 28/11/2026)
// Decisión del equipo (José, 28/11): opción C. El relay resuelve número → pid con `view=resolver` del backend y
// n8n nunca ve números (n8n.N22). Lo que sale hacia n8n lleva `sintonia.pid` y, en lugar de cada número, un hash con sal.
// Puro salvo `resolver` (recibe fetch). Prueba: node n8n/relay/prueba-pid.mjs → ✓
import crypto from 'node:crypto';
import fs from 'node:fs';

// GRUPOS del .env: «jid» o «jid=grupo_id» separados por coma (la forma vieja del filtro v0.1 sigue valiendo, sin pid)
export function leerGrupos(s) {
  const m = new Map();
  for (const x of String(s || '').split(',').map((y) => y.trim()).filter(Boolean)) {
    const [jid, gid] = x.split('=').map((y) => y.trim());
    m.set(jid, /^g_[0-9a-f]{10}$/i.test(gid || '') ? gid.toLowerCase() : '');
  }
  return m;
}

// grp (29/11, PLAN-grupos §8.4): los grupos que crea el motor se agregan solos a un archivo compartido por el filtro y la salida
// (GRUPOS_ARCHIVO, JSON { v: 1, grupos: { g_…: { jid, estado: 'creado' | 'confirmado', t, req_id } } }). Solo cuentan los
// «confirmado»: n8n confirma después de guardar la fila en e15_grupos, así E15-00 nunca ve un grupo nuevo sin su fila.
// El archivo no tiene números ni nombres. Se relee cada `ttlMs` (5 s) sin reiniciar el contenedor.
export function leerArchivoGrupos(archivo) {
  try { const j = JSON.parse(fs.readFileSync(archivo, 'utf8')); return j && j.grupos && typeof j.grupos === 'object' ? j.grupos : {}; }
  catch { return {}; }
}
export function gruposVivos(envStr, archivo, { ttlMs = 5000, ahora = () => Date.now() } = {}) {
  const fijos = leerGrupos(envStr);
  let cache = null, t = 0;
  return () => {
    if (cache && ahora() - t < ttlMs) return cache;
    const m = new Map(fijos);
    if (archivo) for (const [gid, x] of Object.entries(leerArchivoGrupos(archivo)))
      if (x && x.estado === 'confirmado' && /^\d{10,30}@g\.us$/.test(String(x.jid || '')) && /^g_[0-9a-f]{10}$/i.test(gid)) m.set(String(x.jid), gid.toLowerCase());
    cache = m; t = ahora(); return m;
  };
}

const digitos = (s) => String(s || '').split('@')[0].split(':')[0].replace(/\D/g, '');
// Número de quien escribe. Con LID (Evolution 2.3.x), el número viene en participantAlt / senderPn; si solo hay LID, no hay número.
export function numeroDe(data) {
  const d = data || {}, k = d.key || {};
  const cand = [k.participantAlt, k.senderPn, d.participantAlt, d.senderPn, k.participant, d.participant];
  for (const c of cand) if (c && /@s\.whatsapp\.net$/.test(String(c))) return digitos(c);
  return '';
}

export const hashDe = (sal, v) => crypto.createHash('sha256').update(String(sal) + '|' + String(v)).digest('hex').slice(0, 16);

// Quita del cuerpo todo número, LID y nombre de participantes antes de reenviar. El número del propio Sintonía (`sender`,
// la instancia) se queda: E15-00 lo usa para saber que el número entró a un grupo (bienvenida) y no es dato de nadie del parche.
// El autor queda como un hash estable: del número si se conoce (aunque llegue como LID o como número) y, si no, del LID.
export function limpiar(body, sal) {
  const b = JSON.parse(JSON.stringify(body || {}));
  const r = b.body && !b.event ? b.body : b;
  const d = r.data;
  const propio = digitos(r.sender);
  const tapar = (v) => (v ? hashDe(sal, digitos(v) || String(v)) + '@relay' : v);
  if (d && !Array.isArray(d)) {
    const num = numeroDe(d);
    delete d.pushName; delete d.verifiedBizName;
    for (const o of [d, d.key || {}]) for (const c of ['participant', 'participantAlt', 'senderPn', 'senderLid', 'participantLid']) if (o[c]) o[c] = num ? tapar(num) : tapar(o[c]);
  }
  // Eventos de grupo: participantes a la vista solo si es el propio número; el resto, oculto
  const grupos = Array.isArray(d) ? d : d ? [d] : [];
  for (const g of grupos) {
    for (const lista of ['participants', 'participantsData']) {
      if (!Array.isArray(g[lista])) continue;
      g[lista] = g[lista].map((p) => {
        const ids = [p && p.id, p && p.jid && p.jid.id, p && p.phoneNumber, typeof p === 'string' ? p : ''].map(digitos).filter(Boolean);
        return propio && ids.includes(propio) ? p : { id: 'oculto', admin: p && p.admin ? p.admin : null };
      });
    }
    for (const c of ['author', 'owner', 'subjectOwner', 'descOwner']) if (g[c]) g[c] = tapar(g[c]);
  }
  return b;
}

// Caché en memoria: la llave es un hash (grupo + número), nunca el número. Sí: 10 min · no miembro: 1 min · error: no se guarda.
export function nuevaCache() { return new Map(); }
export async function resolver({ numero, grupo_id, url, key, sal, fetch: f = fetch, cache, ahora = Date.now() }) {
  if (!grupo_id) return { pid: '', motivo: 'grupo_sin_codigo' };
  if (!numero) return { pid: '', motivo: 'sin_numero' };   // solo LID: el evento sigue, sin pid (como hoy)
  if (!url || !key) return { pid: '', motivo: 'relay_sin_backend' };
  const llave = hashDe(sal, grupo_id + '|' + numero), c = cache && cache.get(llave);
  if (c && c.vence > ahora) return { pid: c.pid, rol: c.rol, motivo: c.pid ? 'cache' : 'no_miembro' };
  try {
    const u = url + (url.includes('?') ? '&' : '?') + new URLSearchParams({ view: 'resolver', key, wa: numero, grupo_id });
    const r = await f(u, { redirect: 'follow', signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    const pid = j && j.ok && /^p_[\w-]+$/.test(String(j.pid || '')) ? String(j.pid) : '';
    if (cache) cache.set(llave, { pid, rol: pid ? String(j.rol || '') : '', vence: ahora + (pid ? 600e3 : 60e3) });
    return pid ? { pid, rol: String(j.rol || ''), motivo: 'resuelto' } : { pid: '', motivo: j && j.error === 'no_miembro' ? 'no_miembro' : 'resolver_sin_pid' };
  } catch { return { pid: '', motivo: 'resolver_error' }; }   // falla abierto en la entrada: el voto o evento no se pierde, solo va sin pid
}

// Todo junto: devuelve el cuerpo listo para n8n (sin números) con `sintonia: { v, pid, rol, motivo }`.
export async function preparar(body, { grupos, sal, ...op }) {
  const r = body && body.body && !body.event ? body.body : (body || {});
  const d = r.data && !Array.isArray(r.data) ? r.data : {};
  const jid = String((d.key && d.key.remoteJid) || d.remoteJid || '');
  const esMensaje = /^messages\.(upsert|update)$/.test(String(r.event || '').toLowerCase().replace(/[-_]/g, '.'));
  const propio = !!((d.key && d.key.fromMe) || d.fromMe === true);
  const res = esMensaje && !propio ? await resolver({ numero: numeroDe(d), grupo_id: grupos.get(jid) || '', sal, ...op }) : { pid: '', motivo: propio ? 'propio' : 'no_es_mensaje' };
  const limpio = limpiar(body, sal);
  (limpio.body && !limpio.event ? limpio.body : limpio).sintonia = { v: 1, pid: res.pid, rol: res.rol || '', motivo: res.motivo };
  return limpio;
}
