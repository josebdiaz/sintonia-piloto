// Sintonía · E1.5 · envío a una persona (B1, v0.2, 29/11/2026: también a quien organiza un parche en reclutamiento, sin grupo de
// WhatsApp todavía: `grupo_wa` = el código g_… (D8, dec. equipo 29/11: la aceptación sale sola con acep.M1–M4); v0.1, 29/11/2026). Lo usan n8n.N18 (enlaces personales de /retro) y la aceptación (acep.M1–M2).
// n8n nunca ve ni escribe un número: manda el pid y el grupo; el relay de salida v0.2 resuelve el número con view=miembros_relay
// (RELAY_KEY, backend 2.11.0) y pone el nombre de pila donde va @@NOMBRE@@ (d-acep.3). El modelo no interviene aquí.
// Puro salvo FIRMA (n8n/relay/firma.js, en el mismo nodo). Prueba: node n8n/motor/prueba-persona.js
const PERSONA = (() => {
  const F = (typeof FIRMA !== 'undefined') ? FIRMA : require('../relay/firma.js');
  const PID = /^p_[0-9a-z]{10}$/, REQ = /^[\w.:-]{8,120}$/, GID = /^g_[0-9a-f]{10}$/;
  const TEL = /(?<![\w/=.-])\+?[\d][\d\s().-]{6,}\d(?![\w])/, CORREO = /\S+@\S+\.\S+/, CORCHETES = /[\[\]]|\{\{|\}\}/;
  /** x = { pid, grupo_wa, texto, req_id, paso, plan_id } · cfg = { activo, firma_clave } → { ok, mensaje } o { ok: false, error } */
  function preparar(x, cfg) {
    x = x || {}; cfg = cfg || {};
    if (String(cfg.activo) !== 'true') return { ok: false, error: 'persona_apagado' };
    const pid = String(x.pid || '').trim(), grupo = String(x.grupo_wa || '').trim(), texto = String(x.texto || ''), req_id = String(x.req_id || '').trim();
    if (!PID.test(pid)) return { ok: false, error: 'pid_invalido' };
    if (!grupo.endsWith('@g.us') && !GID.test(grupo)) return { ok: false, error: 'sin_grupo' };   // v0.2: g_… = parche sin grupo de WhatsApp
    if (!REQ.test(req_id)) return { ok: false, error: 'sin_req_id' };
    if (!texto.trim()) return { ok: false, error: 'sin_texto' };
    if (texto.length > 4096) return { ok: false, error: 'muy_largo' };
    if (CORCHETES.test(texto)) return { ok: false, error: 'corchetes' };   // n8n.N3
    if (TEL.test(texto) || CORREO.test(texto)) return { ok: false, error: 'dato_personal' };   // ni números ni correos en el texto
    const clave = String(cfg.firma_clave || '');
    if (clave.length < 32 || clave.startsWith('PEGAR_')) return { ok: false, error: 'sin_firma_clave' };
    const m = { req_id, grupo, pid, tipo: 'texto', texto };
    m.firma = F.firmar(m, clave);
    return { ok: true, mensaje: m };
  }
  /** Respuesta de POST /out (relay salida v0.2). 202 y 409 = ya quedó en cola. */
  function leer(status, cuerpo) {
    const s = Number(status) || 0, j = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
    if (s === 202) return { ok: true, resultado: 'enviado', motivo: 'en_cola' };
    if (s === 409) return { ok: true, resultado: 'enviado', motivo: 'repetido' };
    if (s === 503) return { ok: false, resultado: 'frenado', motivo: 'relay_pausado' };
    if (s === 422) return { ok: false, resultado: 'bloqueado', motivo: 'relay_' + String(j.motivo || 'rechazo') };
    if (s === 401) return { ok: false, resultado: 'fallo_envio', motivo: 'relay_no_autorizado' };
    return { ok: false, resultado: 'fallo_envio', motivo: 'relay_' + (s || 'sin_respuesta') };
  }
  return { preparar, leer, version: '0.2' };
})();
if (typeof module !== 'undefined') module.exports = PERSONA;
