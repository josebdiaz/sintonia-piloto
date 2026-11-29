// Sintonía · E1.5 · aviso de entrega del relay de salida (relay.D4, v0.1, 29/11/2026). n = 0.
// Decisión del equipo (29/11): el relay «avisa» a n8n cuando Evolution entrega, con el id que WhatsApp le dio al mensaje.
// Lo usa `SW · Entregado` (n8n/motor/construir-entregado.py). Puro: no lee tablas ni envía nada. Prueba: node n8n/motor/prueba-entregado.js
// Entra: { v, origen, req_id, id_mensaje, tipo, paso, grupo, grupo_id, a_persona, t }. Nunca texto, número ni nombre: si llega
// algo que lo parezca, se rechaza sin guardarlo.
const ENTREGADO = (() => {
  const REQ_ID = /^[\w.:-]{8,120}$/, ID = /^[A-Za-z0-9]{8,64}$/, GRUPO = /^\d{10,30}@g\.us$/, GID = /^g_[0-9a-z]{10}$/, PASO = /^\/?[\w-]{1,40}$/;
  const PERMITIDOS = ['v', 'origen', 'req_id', 'id_mensaje', 'tipo', 'paso', 'grupo', 'grupo_id', 'a_persona', 't'];
  /** @returns {{ ok, motivo?, fila_enviados?, encuesta? }} */
  function leer(o) {
    if (!o || typeof o !== 'object') return { ok: false, motivo: 'json_invalido' };
    const extra = Object.keys(o).filter((k) => !PERMITIDOS.includes(k));
    if (extra.length) return { ok: false, motivo: 'campo_no_permitido' };   // p. ej. «texto»: no se guarda nada
    if (o.origen !== 'relay_salida') return { ok: false, motivo: 'origen' };
    if (!REQ_ID.test(String(o.req_id || ''))) return { ok: false, motivo: 'sin_req_id' };
    const tipo = o.tipo === 'encuesta' ? 'encuesta' : o.tipo === 'texto' ? 'texto' : '';
    if (!tipo) return { ok: false, motivo: 'tipo_invalido' };
    const id = String(o.id_mensaje || '');
    if (!ID.test(id)) return { ok: true, sin_id: true, motivo: 'entrega_sin_id', req_id: o.req_id };   // se avisa: E15-00 no lo encontrará
    const a_persona = o.a_persona === true;
    const grupo = String(o.grupo || '');
    if (!a_persona && !GRUPO.test(grupo)) return { ok: false, motivo: 'grupo_invalido' };
    const gid = GID.test(String(o.grupo_id || '')) ? String(o.grupo_id) : '';
    const paso = PASO.test(String(o.paso || '')) ? String(o.paso) : '';
    const t = isNaN(Date.parse(o.t)) ? new Date().toISOString() : new Date(o.t).toISOString();
    return {
      ok: true, req_id: String(o.req_id), tipo, a_persona, grupo_id: gid,
      // A una persona no va a e15_enviados: su eco llega por privado y E15-00 solo atiende grupos
      fila_enviados: a_persona ? null : { id_mensaje: id, grupo_wa: grupo, paso, t },
      encuesta: tipo === 'encuesta' && !a_persona ? { req_id: String(o.req_id), encuesta_id: id, t_envio: t } : null,
    };
  }
  return { leer };
})();
if (typeof module !== 'undefined') module.exports = ENTREGADO;
