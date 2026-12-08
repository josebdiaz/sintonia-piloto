// Sintonía · E1.5 · crear el grupo de WhatsApp desde el relay (grp.G1 = B, PLAN-grupos §8, v0.1, 29/11/2026; v0.2, 8/12). n = 0.
// v0.2 (8/12, grp.V1 con el equipo, n = 1): con LID, la respuesta de crear no trae números y el respaldo no salía. Ahora se vuelve a
// preguntar la lista de participantes y, si aun así no se sabe quién quedó, se manda el enlace a quien no aparece con su número
// (8/12, con el OK de José: mejor un enlace de más a alguien que ya está, que nadie le avise a quien quedó afuera).
// Decidido (equipo, José, 28/11 y 29/11): el motor crea el grupo y agrega a todo el parche; a quien no pueda agregar le manda por
// privado el texto de E1 con el enlace y su nombre de pila (grp.G4). Se arma completo para el grupo del equipo; con gente real
// solo después de V1–V4 (PRUEBA-grupos.md) y de migrar el número.
// n8n → POST /grupo { req_id, grupo_id, firma }  → el relay lee view=miembros_relay (RELAY_KEY), crea el grupo, aplica ajustes,
//   cuenta quién quedó adentro, encola el respaldo por enlace (cola de la salida, a una persona por pid) y responde
//   { ok, grupo_id, jid, n_miembros, n_agregados, n_por_enlace, n_sin_determinar, ya_existia }. Nunca números ni nombres.
// n8n → POST /grupo/confirmar { req_id, grupo_id, jid, firma } después de guardar la fila en e15_grupos: recién ahí el grupo entra a la
//   lista de permitidos (GRUPOS_ARCHIVO), que leen el filtro y la salida. Así E15-00 no ve un grupo nuevo sin su fila.
// Lo de Evolution 2.3.8 que no se ha probado está marcado [Por verificar V1–V4] y vive en `evolutionGrupos` (un solo lugar).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { leerArchivoGrupos } from '../pid.mjs';
const FIRMA = createRequire(import.meta.url)('../firma.js');
const GID = /^g_[0-9a-f]{10}$/i, JID = /^\d{10,30}@g\.us$/, REQ_ID = /^[\w.:-]{8,120}$/;
const dig = (s) => String(s || '').split('@')[0].split(':')[0].replace(/\D/g, '');
const con57 = (d) => (d.length === 10 && d.startsWith('3') ? '57' + d : d);

/** E1, consola 2.16.0 (mago.html, «Invitar a…»), con la marca del nombre que pone la salida (d-acep.3, grp.G4). */
export const invitaTxt = (enlace) => `Hola, @@NOMBRE@@. Soy Sintonía. Este es el grupo del plan de tu parche: ${enlace}. Si prefieres no seguir, responde SALIR.`;
export const descripcion = (gid) => `Grupo del plan con Sintonía · ${gid}`;

/** Lo que se firma: el mismo esquema de relay.D2 (../firma.js), con tipo propio y el código del grupo como contenido. */
export const paraFirmar = {
  crear: (m) => ({ req_id: m.req_id, grupo: '', tipo: 'grupo', texto: String(m.grupo_id || '') }),
  confirmar: (m) => ({ req_id: m.req_id, grupo: String(m.jid || ''), tipo: 'grupo_ok', texto: String(m.grupo_id || '') }),
};
export function verificarFirma(tipo, m, clave, ahora) {
  if (!m || !m.firma) return { ok: false, motivo: 'sin_aprobacion' };
  const f = FIRMA.verificar(Object.assign(paraFirmar[tipo](m), { firma: m.firma }), clave, ahora);
  return f.ok ? { ok: true } : { ok: false, motivo: 'firma_' + f.motivo };
}

/** Quién quedó adentro, según lo que devuelve Evolution [Por verificar V1: con LID, el id puede no traer el número]. */
export function agregadosDe(respuesta) {
  const ps = (respuesta && (respuesta.participants || (respuesta.data && respuesta.data.participants))) || [];
  const s = new Set(); let sinNumero = 0;
  for (const p of ps) {
    const cand = [p.phoneNumber, p.jid, p.id].map(String).find((x) => /@s\.whatsapp\.net$/.test(x) || /^\d{10,15}$/.test(x));
    const ok = !p.error && !(Number(p.status) >= 400);   // Baileys marca 403/408/409 por participante que no se pudo agregar
    if (cand && ok) s.add(dig(cand)); else if (!cand && ok) sinNumero++;
  }
  return { numeros: s, sinNumero };
}

/** Rutas de Evolution v2 para grupos (documentación de Evolution v2). Un solo lugar para corregir lo que muestre V1–V4. */
export function evolutionGrupos({ url, key, instancia, fetch: f = fetch }) {
  const h = { 'content-type': 'application/json', apikey: key }, T = () => AbortSignal.timeout(30000);
  const j = async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) });
  return {
    crear: (subject, description, participants) => f(`${url}/group/create/${instancia}`, { method: 'POST', headers: h, signal: T(),
      body: JSON.stringify({ subject, description, participants }) }).then(j),
    ajuste: (jid, action) => f(`${url}/group/updateSetting/${instancia}?groupJid=${encodeURIComponent(jid)}`, { method: 'POST', headers: h, signal: T(),
      body: JSON.stringify({ action }) }).then(j),
    efimeros: (jid, expiration) => f(`${url}/group/toggleEphemeral/${instancia}?groupJid=${encodeURIComponent(jid)}`, { method: 'POST', headers: h, signal: T(),
      body: JSON.stringify({ expiration }) }).then(j),
    participantes: (jid) => f(`${url}/group/participants/${instancia}?groupJid=${encodeURIComponent(jid)}`, { headers: h, signal: T() }).then(j),
    enlace: (jid) => f(`${url}/group/inviteCode/${instancia}?groupJid=${encodeURIComponent(jid)}`, { headers: h, signal: T() }).then(j),
  };
}

/** Archivo de grupos del motor: se escribe completo y se renombra (como la cola). Sin números ni nombres. */
export function guardarGrupo(archivo, gid, datos) {
  const g = leerArchivoGrupos(archivo); g[gid] = Object.assign({}, g[gid] || {}, datos);
  const tmp = archivo + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ v: 1, grupos: g }), { mode: 0o600 }); fs.renameSync(tmp, archivo);
  return g[gid];
}

/**
 * Arma los dos manejadores. ctx: { clave, archivo, evo (evolutionGrupos), miembros(gid) → { ok, nombre, miembros:[{pid, whatsapp, nombre_pila}] },
 *   encolarPersona({ req_id, jid, grupo_id, pid, texto, t_proximo }), azar(), ahora(), respaldo: { max, pausaMinMs, pausaMaxMs } }
 */
export function crearGrupos(ctx) {
  const c = Object.assign({ azar: Math.random, ahora: () => Date.now(), respaldo: { max: 5, pausaMinMs: 8000, pausaMaxMs: 25000 },
    esperaParticipantesMs: 4000, esperar: (ms) => new Promise((r) => setTimeout(r, ms)) }, ctx);
  if (!c.archivo) throw new Error('GRUPOS_ARCHIVO es obligatorio para crear grupos');
  const enCurso = new Set();

  async function crear(m) {
    if (!m || !REQ_ID.test(String(m.req_id || ''))) return { status: 422, motivo: 'sin_req_id' };
    const gid = String(m.grupo_id || '').toLowerCase();
    if (!GID.test(gid)) return { status: 422, motivo: 'grupo_id_invalido' };
    const f = verificarFirma('crear', m, c.clave, c.ahora()); if (!f.ok) return { status: 422, motivo: f.motivo };
    const previo = leerArchivoGrupos(c.archivo)[gid];
    if (previo && previo.jid) return { status: 200, ok: true, ya_existia: true, grupo_id: gid, jid: previo.jid, estado: previo.estado,
      n_miembros: previo.n_miembros || 0, n_agregados: previo.n_agregados || 0, n_por_enlace: previo.n_por_enlace || 0, n_sin_determinar: previo.n_sin_determinar || 0 };
    if (enCurso.has(gid)) return { status: 409, motivo: 'en_curso' };
    enCurso.add(gid);
    try {
      const v = await c.miembros(gid).catch(() => null);
      if (!v || !v.ok) return { status: 409, motivo: 'grupo_no_elegible' };   // sin activo/E2 el backend no responde miembros
      const lista = (v.miembros || []).map((x) => ({ pid: String(x.pid), num: con57(dig(x.whatsapp)) })).filter((x) => x.num.length >= 11);
      if (lista.length < 1) return { status: 409, motivo: 'sin_miembros' };
      const subject = String(v.nombre || 'Plan con Sintonía').slice(0, 25);   // consola: máx. 25
      const r = await c.evo.crear(subject, descripcion(gid), lista.map((x) => x.num));
      const jid = String((r.json && (r.json.id || (r.json.data && r.json.data.id) || r.json.groupJid)) || '');
      if (r.status >= 300 || !JID.test(jid)) return { status: 502, motivo: 'evolution_crear_' + r.status };
      guardarGrupo(c.archivo, gid, { jid, estado: 'creado', req_id: m.req_id, t: new Date(c.ahora()).toISOString() });
      // Ajustes de E1 (grp.V4): solo administradores cambian datos del grupo y mensajes temporales apagados.
      // «Solo administradores agregan» no está en updateSetting de Evolution v2 [Por verificar V4]: si no existe, se anota como diferencia con E1.
      const aj = await Promise.allSettled([c.evo.ajuste(jid, 'locked'), c.evo.efimeros(jid, 0)]);
      const ajustes_ok = aj.every((x) => x.status === 'fulfilled' && x.value.status < 300);
      // Quién quedó adentro: primero la respuesta de crear; si no trae participantes, se pregunta [Por verificar V1]
      let a = agregadosDe(r.json);
      if (lista.some((x) => !a.numeros.has(x.num))) {   // v0.2: la lista del grupo sí trae el número (phoneNumber) aunque haya LID
        await c.esperar(c.esperaParticipantesMs);
        const b = agregadosDe((await c.evo.participantes(jid).catch(() => ({ json: {} }))).json);
        a = { numeros: new Set([...a.numeros, ...b.numeros]), sinNumero: b.numeros.size || b.sinNumero ? b.sinNumero : a.sinNumero };
      }
      const faltan = lista.filter((x) => !a.numeros.has(x.num));
      // Si aun así hay LID sin número, no se sabe si quien falta ya está: igual se le manda el enlace (v0.2) y se cuenta como sin determinar
      const indeterminado = a.sinNumero > 0 && faltan.length > 0;
      let n_por_enlace = 0;
      if (faltan.length) {
        const e = await c.evo.enlace(jid).catch(() => ({ json: {} }));
        const enlace = String((e.json && (e.json.inviteUrl || (e.json.inviteCode && 'https://chat.whatsapp.com/' + e.json.inviteCode))) || '');
        if (/^https:\/\/chat\.whatsapp\.com\/[\w-]{10,}$/.test(enlace)) {
          let t = c.ahora();
          for (const x of faltan.slice(0, c.respaldo.max)) {   // tope provisional hasta relay.D3 (después de V1–V2)
            t += c.respaldo.pausaMinMs + Math.floor(c.azar() * (c.respaldo.pausaMaxMs - c.respaldo.pausaMinMs));
            c.encolarPersona({ req_id: m.req_id.slice(0, 100) + '_inv_' + x.pid.slice(-6), jid, grupo_id: gid, pid: x.pid, texto: invitaTxt(enlace), t_proximo: t });
            n_por_enlace++;
          }
        }
      }
      const res = { n_miembros: lista.length, n_agregados: lista.length - faltan.length, n_por_enlace,
        n_sin_determinar: indeterminado ? faltan.length : 0, ajustes_ok };
      guardarGrupo(c.archivo, gid, res);
      return Object.assign({ status: 200, ok: true, ya_existia: false, grupo_id: gid, jid }, res);
    } finally { enCurso.delete(gid); }
  }

  function confirmar(m) {
    if (!m || !REQ_ID.test(String(m.req_id || ''))) return { status: 422, motivo: 'sin_req_id' };
    const gid = String(m.grupo_id || '').toLowerCase(), jid = String(m.jid || '');
    if (!GID.test(gid) || !JID.test(jid)) return { status: 422, motivo: 'datos_invalidos' };
    const f = verificarFirma('confirmar', m, c.clave, c.ahora()); if (!f.ok) return { status: 422, motivo: f.motivo };
    const previo = leerArchivoGrupos(c.archivo)[gid];
    if (!previo || previo.jid !== jid) return { status: 409, motivo: 'no_lo_creo_el_relay' };   // solo grupos que creó el motor
    guardarGrupo(c.archivo, gid, { estado: 'confirmado', t_confirmado: new Date(c.ahora()).toISOString() });
    return { status: 200, ok: true, grupo_id: gid, jid, estado: 'confirmado' };
  }
  return { crear, confirmar };
}
