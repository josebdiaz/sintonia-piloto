// Sintonía · E1.5 · recordatorio de aceptación (B3, v0.1, 29/11/2026). Nota de diseño: n8n/agentes/aceptacion.md.
// Copia E1: grupo en `reclutando`, faltan aceptaciones y pasaron 2 h desde la última aceptación o el último recordatorio.
// d-acep.1 = máximo 3 por grupo · d-acep.2 = sin horario · d-acep.3 = el nombre lo pone el código (aquí @@NOMBRE@@, lo cambia el
// relay; el modelo no interviene) · d-acep.4 = en Cali el mago usa el texto de la consola 2.16.0 → por §6 de la nota, E1.5 copia
// ese texto (`textos = consola`, por defecto); `textos = acep` usa acep.M1–M4, que quedan para después del congelamiento.
// Lee view=motor (backend 2.11.0, sin nombres ni números). Puro. Prueba: node n8n/motor/prueba-aceptacion.js
const ACEPTACION = (() => {
  const H = 36e5, M = 6e4;
  const BASE = 'https://sintonia.my/piloto/';
  const ts = (v) => { const t = Date.parse(String(v || '')); return isFinite(t) ? t : 0; };
  const codigos = (s) => String(s || '').split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^g_[0-9a-f]{10}$/.test(x));
  const enlace = (inv) => BASE + 'unirse.html?inv=' + encodeURIComponent(String(inv || ''));
  const parse = (v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return {}; } };

  /** Textos. consola = primerMensaje de piloto/mago.html (consola 2.16.0); acep = acep.M1–M4 (aprobados el 28/11). */
  function textos(g, modo) {
    const total = Number(g.n_invitados) || 0, n = Number(g.n_consentidos) || 0, faltan = Math.max(0, total - n), url = enlace(g.codigo_invitacion);
    if (modo === 'acep') {
      const aOrg = faltan === 1
        ? 'Hola, @@NOMBRE@@. Ya casi: en tu parche falta 1 de ' + total + ' por aceptar. Si le reenvías este enlace, lo hace en 2 minutos: ' + url
        : 'Hola, @@NOMBRE@@. En tu parche aún faltan ' + faltan + ' de ' + total + ' por aceptar. Si les reenvías este enlace, cada quien lo hace en 2 minutos: ' + url;
      const reenviar = faltan >= 2   // acep.M3 nunca con faltan = 1: señalaría a la única persona que falta
        ? '¡Parche! Para que Sintonía nos arme el plan aún faltan ' + faltan + ' de ' + total + ' por aceptar. Si no lo has hecho, es aquí y toma 2 minutos: ' + url
        : '¡Hola! Cuando puedas, acepta aquí para entrar al plan del parche con Sintonía. Toma 2 minutos: ' + url;
      return { faltan, mensajes: [{ id: faltan === 1 ? 'acep.M2' : 'acep.M1', texto: aOrg }, { id: faltan >= 2 ? 'acep.M3' : 'acep.M4', texto: reenviar }] };
    }
    return { faltan, mensajes: [{ id: 'consola.primerMensaje', texto: 'Hola, @@NOMBRE@@. Soy Sintonía, tu +1 de confianza para que el plan sí se dé.'
      + (n === 1 ? ' Ya aceptó 1 de ' : ' Ya aceptaron ' + n + ' de ') + (total || n) + ' en tu parche. Yo no tengo los números de los demás: reenvíales este enlace para que cada quien acepte. ' + url }] };
  }

  /** x = { motor (view=motor), filas (e15_aceptacion), cfg, ahora } → [{ grupo_id, pid, mensajes, n, marca, aviso }] */
  function pendientes(x) {
    x = x || {};
    const cfg = x.cfg || {}, ahora = ts(x.ahora) || Date.now();
    const max = Number(cfg.max_recordatorios) > 0 ? Number(cfg.max_recordatorios) : 3;
    const cada = (Number(cfg.intervalo_min) > 0 ? Number(cfg.intervalo_min) : 120) * M;
    const prueba = codigos(cfg.grupos_prueba);
    const m = parse(x.motor) || {}, mm = m && typeof m.data === 'string' ? parse(m.data) : m;
    const filas = new Map((x.filas || []).filter((f) => f && f.grupo_id).map((f) => [String(f.grupo_id), f]));
    const out = [];
    ((mm && mm.grupos) || []).forEach((g) => {
      if (String(g.estado) !== 'reclutando') return;
      if (String(g.modo) === 'prueba' && !prueba.includes(String(g.grupo_id))) return;   // como E1: modo ≠ prueba (salvo los del equipo, en Config)
      const t = textos(g, cfg.textos === 'acep' ? 'acep' : 'consola');
      if (t.faltan <= 0 || !g.codigo_invitacion) return;
      const f = filas.get(String(g.grupo_id)) || {};
      const n = Number(f.n_recordatorios) || 0;
      if (n >= max) return;   // d-acep.1
      const desde = Math.max(ts(g.t_ultima_aceptacion), ts(f.t_ultimo));
      if (!desde || ahora - desde < cada) return;
      const org = (g.miembros || []).find((y) => y && y.rol === 'organizador');
      if (!org) return;
      out.push({ grupo_id: g.grupo_id, pid: org.pid, n: n + 1, faltan: t.faltan, total: Number(g.n_invitados) || 0, mensajes: t.mensajes,
        req_id: 'e15_' + g.grupo_id + '_acep_' + (n + 1),
        marca: { grupo_id: g.grupo_id, n_recordatorios: String(n + 1), t_ultimo: new Date(ahora).toISOString() },
        aviso: 'Recordatorio de aceptación ' + (n + 1) + ' de ' + max + ' · grupo ' + g.grupo_id + ': faltan ' + t.faltan + ' de ' + (Number(g.n_invitados) || 0)
          + '. Mándale a quien organiza, desde la consola, «Recordar a … que comparta la invitación»' });
    });
    return out;
  }
  return { pendientes, textos, enlace, version: '0.1' };
})();
if (typeof module !== 'undefined') module.exports = ACEPTACION;
