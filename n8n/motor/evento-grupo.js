// Sintonía · E1.5 · evento del grupo y /asistencia (v0.1, 3/12/2026). n = 0, sin WhatsApp.
// Lo usan `SW · Enviar evento` y `SW · Respuestas al evento` (n8n/motor/construir-evento.py). Puro: no lee tablas ni envía.
// Prueba: node n8n/motor/prueba-evento-grupo.js
// Qué copia de E1 (consola 2.16.0): al terminar /confirmado, el mago crea el evento del grupo (WhatsApp → Adjuntar → Evento)
// con los datos de `/evento`; si no lo crea, manda `/asistencia` («¿Van?» · Me apunto / No puedo). Decidido el 29/11 (ola.D6):
// mientras `prueba.E1` (n8n/eventos/README.md) no pase, los dos los hace una persona. Este archivo deja el camino del motor
// construido y APAGADO: con `activo = false`, `SW · Enviar evento` manda a quien atiende el mismo aviso de antes.
// Sin `fin`: la consola no lo define y el motor no inventa una hora de término.
const EVENTO_GRUPO = (() => {
  const CORCHETE = /[[\]{}]/;                       // n8n.N3, igual que eventos/evento.js
  const JID = /^[\d-]{10,40}@g\.us$/;
  const HORA = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/;
  const parse = (v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return null; } };
  const reqId = (plan) => ('e15_' + String(plan || '').replace(/[^\w-]+/g, '-') + '_evento').slice(0, 80);
  // Texto de /asistencia de la consola 2.16.0 (snippets/sintonia-e1.js). La prueba compara con el snippet para que no se desvíe.
  const ASISTENCIA = { q: '¿Van?', ops: ['Me apunto', 'No puedo'], multi: false };

  // Hora de Cali (UTC-5, sin horario de verano) → ms
  function msCali(s) {
    const m = HORA.exec(String(s || '').trim());
    if (!m) return NaN;
    return Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00-05:00');
  }

  /**
   * x = { plan_id, grupo_wa, hora_encuentro ('YYYY-MM-DD HH:mm', de «Decidir ronda»), evento (de SINTONIA.texto('/evento')), ahora_iso? }
   * → { ok: true, cuerpo } para POST /evento del servicio de eventos · o { ok: false, motivo }
   */
  function armar(x) {
    x = x || {};
    const ev = parse(x.evento) || null;
    const plan = String(x.plan_id || '').trim(), grupo = String(x.grupo_wa || '').trim();
    if (!plan) return { ok: false, motivo: 'sin_plan' };
    if (!JID.test(grupo)) return { ok: false, motivo: 'sin_grupo_wa' };
    if (!ev || typeof ev !== 'object') return { ok: false, motivo: 'sin_datos_de_evento' };
    const titulo = String(ev.titulo || '').trim(), descripcion = String(ev.descripcion || '').trim();
    const lugar = String(ev.ubicacion || '').trim();
    if (!titulo) return { ok: false, motivo: 'sin_titulo' };
    if (titulo.length > 100) return { ok: false, motivo: 'titulo_largo' };
    if (descripcion.length > 2048) return { ok: false, motivo: 'descripcion_larga' };
    if (CORCHETE.test([titulo, descripcion, lugar].join(' '))) return { ok: false, motivo: 'texto_con_corchetes' };
    const inicio = String(x.hora_encuentro || '').trim().replace('T', ' ');
    const t = msCali(inicio);
    if (!Number.isFinite(t)) return { ok: false, motivo: 'sin_hora_encuentro' };
    const ahora = x.ahora_iso ? Date.parse(x.ahora_iso) : Date.now();
    if (t <= ahora) return { ok: false, motivo: 'hora_pasada' };
    const cuerpo = { grupo, plan_id: plan, req_id: reqId(plan), titulo, inicio };
    if (descripcion) cuerpo.descripcion = descripcion;
    if (lugar) cuerpo.lugar = { nombre: lugar.slice(0, 200) };
    return { ok: true, cuerpo };
  }

  /** Respuesta del servicio a POST /evento → { ok, evento_id, ya_existia } o { ok: false, motivo } */
  function leer(status, body) {
    const b = parse(body) || {};
    const s = Number(status);
    if (s === 200 && b.ok === true && /^[A-Za-z0-9]{8,64}$/.test(String(b.evento_id || '')))
      return { ok: true, evento_id: String(b.evento_id), ya_existia: b.ya_existia === true };
    const error = String(b.error || (s ? 'http_' + s : 'sin_respuesta'));
    return { ok: false, motivo: 'eventos_' + error.replace(/[^\w-]+/g, '_').slice(0, 40) };
  }

  /** Encuesta de /asistencia para `SW · Enviar mensaje` (entrada `encuesta`). */
  const asistencia = () => JSON.stringify(ASISTENCIA);

  /** Aviso de `SW · Respuestas al evento` (eventos/servidor.js v0.2) → fila de conteos de e15_planes. Solo conteos. */
  function respuesta(body) {
    const b = parse(body) || {};
    if (b.tipo !== 'respuesta_evento') return { ok: false, motivo: 'tipo' };
    const id = String(b.evento_id || '');
    if (!/^[A-Za-z0-9]{8,64}$/.test(id)) return { ok: false, motivo: 'evento_id' };
    const c = b.conteos || {}, n = (k) => Number(c[k]);
    for (const k of ['voy', 'no_voy', 'tal_vez']) if (!Number.isInteger(n(k)) || n(k) < 0 || n(k) > 1000) return { ok: false, motivo: 'conteos' };
    const fila = { ev_voy: String(n('voy')), ev_no_voy: String(n('no_voy')), ev_tal_vez: String(n('tal_vez')),
      ev_respondieron: String(n('voy') + n('no_voy') + n('tal_vez')), t_ev_respuesta: new Date().toISOString() };
    return { ok: true, evento_id: id, plan_id: String(b.plan_id || ''), fila };
  }

  const MAGO = ' Tus minutos van a «Mago in».';
  const avisos = {
    // Con activo = false: el mismo texto que W3 mandaba hasta el 2/12 (ola.D6). No cambia nada para quien atiende.
    apagado: (p) => 'Plan ' + p + ' confirmado en el grupo. Toca /evento: crear el evento de WhatsApp con los datos del plan. '
      + 'Si no lo creas, manda /asistencia (encuesta «¿Van?» · Me apunto / No puedo, una sola respuesta).' + MAGO,
    fallo: (p, m) => 'Plan ' + p + ' confirmado, pero el motor no pudo crear el evento del grupo (' + m + '). '
      + 'Créalo a mano con los datos del plan; si no, manda /asistencia (encuesta «¿Van?» · Me apunto / No puedo).' + MAGO,
    asistencia_ok: (p, m) => 'Plan ' + p + ': el evento del grupo no salió (' + m + ') y el motor mandó /asistencia («¿Van?»). '
      + 'Revisa en el grupo que haya salido. El tercer mensaje de /confirmado habla del evento: si alguien pregunta, responde tú.' + MAGO,
    asistencia_mal: (p, m, e) => 'Plan ' + p + ': ni el evento (' + m + ') ni /asistencia (' + (e || 'envio_fallido') + ') salieron. '
      + 'Crea el evento o manda /asistencia desde la consola.' + MAGO
  };

  return { armar, leer, asistencia, respuesta, avisos, reqId, ASISTENCIA, version: '0.1' };
})();
if (typeof module !== 'undefined') module.exports = EVENTO_GRUPO;
