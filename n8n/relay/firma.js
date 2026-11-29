// Sintonía · E1.5 · firma de salida (relay.D2, v0.2, 29/11/2026: firma el pid de un mensaje a una persona; v0.1, 28/11/2026)
// Decisión del equipo (José, 28/11): token firmado, HMAC-SHA256 sobre el texto exacto y el req_id, con una clave
// compartida entre n8n y el relay que nunca va al repo. Falla cerrado: sin clave, sin firma, firma vieja o texto
// cambiado después de firmar → no sale.
// El mismo archivo sirve en los dos lados:
//   · n8n: se pega en el nodo Code «Firmar» justo antes de «Enviar al grupo» (mismo flujo, sin ejecución aparte) y se llama FIRMA.firmar.
//   · relay: `import FIRMA from './firma.js'` y FIRMA.verificar en POST /out, antes de la cola.
// Lo firmado: versión, hora, req_id, grupo, tipo y el contenido exacto (texto, o pregunta + opciones de la encuesta).
// El grupo y el tipo también entran: un texto aprobado para un grupo no puede salir en otro.
// Prueba: node n8n/relay/prueba-firma.mjs → ✓
const FIRMA = (() => {
  const crypto = require('crypto');
  const V = 'v1';
  const VENCE_S = 900;     // 15 min: más que el Revisor (30 s, ag.F1) y la cola; menos que la ventana de un reintento viejo
  const FUTURO_S = 60;     // tolerancia de reloj entre n8n Cloud y el servidor

  // Sin normalizar nada: un espacio o una tilde de más cambian la firma (es el punto).
  function contenido(m) {
    if (m.tipo === 'encuesta') {
      const e = m.encuesta || {};
      return [String(e.pregunta ?? e.q ?? ''), ...((e.opciones || e.ops || []).map(String)), e.multiple ? 'multiple' : 'una'].join('\n');
    }
    return String(m.texto ?? '');
  }
  // v0.2 (29/11): un mensaje a una persona (relay salida v0.2) firma también su pid: lo aprobado para una persona no sale a otra.
  // Sin pid, la base es la misma de v0.1 (los mensajes al grupo no cambian).
  function base(m, t) { return [V, String(t), String(m.req_id || ''), String(m.grupo || ''), String(m.tipo || 'texto'), contenido(m)]
    .concat(m.pid ? ['pid:' + String(m.pid)] : []).join('\n'); }
  function hmac(clave, s) { return crypto.createHmac('sha256', String(clave)).update(s, 'utf8').digest('hex'); }

  // m: { req_id, grupo, tipo: 'texto' | 'encuesta', texto?, encuesta? } · clave: la de Config/credencial · ahoraMs opcional
  function firmar(m, clave, ahoraMs) {
    if (!clave || String(clave).length < 32) throw new Error('firma: falta la clave o es corta (mínimo 32 caracteres)');
    if (!m || !m.req_id) throw new Error('firma: falta req_id');
    const t = Math.floor((ahoraMs ?? Date.now()) / 1000);
    return V + '.' + t + '.' + hmac(clave, base(m, t));
  }

  // Devuelve { ok: true } o { ok: false, motivo } con motivo en: sin_clave · sin_req_id · sin_firma · formato · vencida · del_futuro · firma_alterada
  function verificar(m, clave, ahoraMs) {
    if (!clave || String(clave).length < 32) return { ok: false, motivo: 'sin_clave' };    // relay mal configurado: no sale nada
    if (!m || !m.req_id) return { ok: false, motivo: 'sin_req_id' };
    const f = String(m.firma || '');
    if (!f) return { ok: false, motivo: 'sin_firma' };
    const p = f.split('.');
    if (p.length !== 3 || p[0] !== V || !/^\d{9,11}$/.test(p[1]) || !/^[0-9a-f]{64}$/.test(p[2])) return { ok: false, motivo: 'formato' };
    const t = Number(p[1]), ahora = Math.floor((ahoraMs ?? Date.now()) / 1000);
    if (ahora - t > VENCE_S) return { ok: false, motivo: 'vencida' };
    if (t - ahora > FUTURO_S) return { ok: false, motivo: 'del_futuro' };
    const esperado = Buffer.from(hmac(clave, base(m, t)), 'hex'), llego = Buffer.from(p[2], 'hex');
    if (esperado.length !== llego.length || !crypto.timingSafeEqual(esperado, llego)) return { ok: false, motivo: 'firma_alterada' };
    return { ok: true };
  }
  return { firmar, verificar, contenido, VENCE_S };
})();
if (typeof module !== 'undefined') module.exports = FIRMA;
