// Sintonía · E1.5 · registro de acciones y escalamientos (v0.2, 29/11/2026: el aviso del pulso, d6, no abre escalamiento; v0.1, 28/11/2026, noche). Para d3 (qué es error, propuesta B)
// y para los minutos de «Mago in» (d6 los mide Néstor). Puro: no lee tablas ni envía nada.
// Lo usan `SW · Avisar revisor` (abre un escalamiento por aviso), `SW · Escalamientos` (formulario al cerrar) y
// `SW · Parada E1.5` (motor/parada.js). Lo pega n8n/motor/construir-registro.py. Prueba: node n8n/motor/prueba-registro.js
// Sin texto del grupo, nombres ni números: los avisos ya van con conteos; el alias de quien atiende va sin dígitos.
const REGISTRO = (() => {
  // Etapa de cada paso (d3: se calcula al cierre de cada etapa con el acumulado)
  const ETAPAS = [
    [/^\/(opciones|opcion_\d|dia|encuesta|recordatorio|empate)/, 'votacion'],
    [/^\/(confirmado|salida|reprogramar)/, 'confirmacion'],
    [/^\/(hoy|checkpoint|todos|llegaron|no_llega)/, 'dia'],
    [/^\/(en_casa|retro|pulso)/, 'cierre'],
    [/^\/(ingreso|bienvenida)/, 'entrada'],
  ];
  const etapaDe = (tipo) => { const t = String(tipo || '').trim(); const e = ETAPAS.find(([re]) => re.test(t)); return e ? e[1] : 'otra'; };

  // Causa provisional mientras nadie llena el formulario. Néstor puede mover códigos con Config (codigos_error, codigos_diseno).
  // error = el motor falló (d3 B: no entendió, se trabó, Gemini devolvió algo inválido, quedó bloqueado por n8n.N3)
  const ERROR = ['envio_fallido', 'marca_fallida', 'sin_grupo', 'evento_no_registrado', 'voto_sin_descifrar', 'empate_texto_invalido',
    'falta_hora_encuentro', 'cierre_invalido', 'sin_opciones', 'sin_encuesta', 'respuesta_no_json', 'error'];
  const ERROR_PREFIJO = ['redactar_', 'corchetes', 'estado_', 'proponer_ia_fallo', 'error_'];
  // humano = alguien escribió HUMANO por su cuenta; diseño = el carril pasa por una persona (d4) o la regla lo pide
  const HUMANO = ['pidio_humano'];
  const DISENO = ['faltan_por_llegar', 'faltan_en_casa', 'retro_por_persona', 'salir', 'sensible', 'ninguna_sin_rondas', 'empate_persistente',
    'faltan_votos', 'sin_votos', 'sin_ganadora', 'plan_ya_cerrado', 'plan_ya_caido', 'sticker', 'encuesta_de_participante', 'envios_pausados',
    'ronda_2', 'plan_caido'];
  const DISENO_PREFIJO = ['agenda_nivel_', 'empate_ronda_', 'aceptacion_'];
  // Estos avisos no abren escalamiento: son consecuencia de uno ya abierto (pausa) o del cálculo de la parada
  const SIN_ESCALAMIENTO = ['pausa_', 'grupo_pausado', 'parada_', 'pulso_'];   // v0.2: pulso_mago (d6) es un pedido al equipo, no un escalamiento

  const lista = (s) => String(s || '').split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
  const empieza = (c, ps) => ps.some((p) => c.startsWith(p));
  function causaProvisional(codigo, cfg) {
    const c = String(codigo || '').trim().toLowerCase();
    const extraE = lista(cfg && cfg.codigos_error), extraD = lista(cfg && cfg.codigos_diseno);
    if (extraD.includes(c)) return 'diseno';
    if (extraE.includes(c)) return 'error';
    if (HUMANO.includes(c)) return 'humano';
    if (DISENO.includes(c) || empieza(c, DISENO_PREFIJO)) return 'diseno';
    if (ERROR.includes(c) || empieza(c, ERROR_PREFIJO)) return 'error';
    return 'por_clasificar';   // no_entendido, medio_no_soportado, vacio…: lo decide quien atendió
  }

  // Causas del formulario «Cerrar escalamiento» → clave. motor_fallo y corregi_mensaje son error en d3 (B)
  const CAUSAS = [
    [/^el motor/i, 'motor_fallo'],
    [/^correg/i, 'corregi_mensaje'],
    [/humano|por su cuenta/i, 'por_su_cuenta'],
    [/dise/i, 'por_diseno'],
  ];
  const causaDe = (s) => { const t = String(s || '').trim(); if (['motor_fallo', 'corregi_mensaje', 'por_su_cuenta', 'por_diseno'].includes(t)) return t;
    const c = CAUSAS.find(([re]) => re.test(t)); return c ? c[1] : ''; };
  const ES_ERROR = new Set(['motor_fallo', 'corregi_mensaje']);

  const alias = (s) => String(s || '').replace(/[^\p{L} ._-]/gu, '').trim().slice(0, 20) || 'sin_alias';
  const codigoGrupo = (s) => { const c = String(s || '').trim().toLowerCase(); return /^g_[0-9a-f]{10}$/.test(c) ? c : ''; };
  const idEsc = (ahora, azar) => 'e_' + Number(new Date(ahora || Date.now())).toString(36) + String(azar === undefined ? Math.random().toString(36).slice(2, 6) : azar);
  const ES_ID = /^e_[0-9a-z]{6,14}$/;
  const iso = (t) => new Date(t || Date.now()).toISOString();
  const minutosEntre = (a, b) => { const x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? '' : String(Math.max(0, Math.round((y - x) / 6e4))); };

  /**
   * SW · Avisar revisor: ¿este aviso abre un escalamiento? x = { plan_id, motivo, codigo }, cfg = { form_url }.
   * Devuelve { abre, fila (para e15_escalamientos), sufijo (se agrega al aviso: el código y, si hay, el enlace del formulario) }.
   */
  function abrir(x, cfg, ahora, azar) {
    x = x || {}; cfg = cfg || {};
    const codigo = String(x.codigo || '').trim().toLowerCase();
    if (empieza(codigo, SIN_ESCALAMIENTO)) return { abre: false, fila: null, sufijo: '' };
    const esc_id = idEsc(ahora, azar);
    const prov = causaProvisional(codigo, cfg);
    const fila = { esc_id, t_abre: iso(ahora), grupo_id: codigoGrupo(x.grupo_id), plan_id: String(x.plan_id || ''), flujo: String(x.flujo || ''),
      motivo: String(x.motivo || '').slice(0, 300), codigo, t_cierre: '', causa: '', minutos: '', minutos_reloj: '', quien: '' };
    const url = String(cfg.form_url || '').trim();
    const sufijo = '\nAviso ' + esc_id + (prov === 'error' ? ' (posible falla del motor)' : '') + '. Al terminar, ciérralo'
      + (url ? ': ' + url + (url.includes('?') ? '&' : '?') + 'esc_id=' + esc_id : ' en «Cerrar escalamiento»') + ' con la causa y tus minutos.';
    return { abre: true, fila, sufijo, causa_provisional: prov };
  }

  /**
   * Formulario «Cerrar escalamiento» → pedido. Con código de aviso, cierra ese escalamiento. Sin código pero con el código
   * del grupo, abre y cierra uno nuevo (p. ej., «corregí un mensaje del motor» que nadie avisó: error visible de d3).
   */
  function leerFormulario(f) {
    f = f || {};
    const esc_id = String(f.esc_id || f['Código del aviso'] || '').trim().toLowerCase();
    const grupo_id = codigoGrupo(f['Código del grupo'] || f.grupo_id);
    const causa = causaDe(f['Causa'] || f.causa);
    const m = Number(String(f['Minutos que le dedicaste'] !== undefined ? f['Minutos que le dedicaste'] : f.minutos).replace(',', '.'));
    if (esc_id && !ES_ID.test(esc_id)) return { ok: false, error: 'codigo_invalido', mensaje: 'El código del aviso empieza por e_ (viene en el aviso).' };
    if (!esc_id && !grupo_id) return { ok: false, error: 'sin_codigo', mensaje: 'Pon el código del aviso o, si no hubo aviso, el código del grupo (g_…).' };
    if (!causa) return { ok: false, error: 'sin_causa', mensaje: 'Elige la causa.' };
    if (!isFinite(m) || m < 0 || m > 600) return { ok: false, error: 'minutos_invalidos', mensaje: 'Los minutos van de 0 a 600.' };
    return { ok: true, esc_id, grupo_id, causa, minutos: String(Math.round(m)), quien: alias(f['Tu alias'] || f.quien), nueva: !esc_id };
  }

  /** Cierra (o crea y cierra) la fila. fila = la de e15_escalamientos o null. Volver a cerrar corrige la causa y los minutos. */
  function cerrar(fila, p, ahora) {
    const t = iso(ahora);
    if (!p || !p.ok) return { ok: false, mensaje: (p && p.mensaje) || 'Pedido inválido.' };
    if (!p.nueva && (!fila || !fila.esc_id)) return { ok: false, error: 'no_existe', mensaje: 'No encontré ese aviso. Revisa el código o usa el código del grupo.' };
    const base = p.nueva ? { esc_id: idEsc(ahora), t_abre: t, grupo_id: p.grupo_id, plan_id: '', flujo: 'formulario', motivo: '', codigo: 'formulario' } : fila;
    const out = Object.assign({}, base, { t_cierre: t, causa: p.causa, minutos: p.minutos, minutos_reloj: minutosEntre(base.t_abre, t), quien: p.quien });
    const ya = !p.nueva && fila.t_cierre ? ' (corregido)' : '';
    return { ok: true, nueva: !!p.nueva, fila: out, error_d3: ES_ERROR.has(p.causa),
      mensaje: 'Listo' + ya + ': aviso ' + out.esc_id + ' cerrado como «' + p.causa.replace(/_/g, ' ') + '», ' + p.minutos + ' min.' };
  }

  /** ¿Este escalamiento cuenta como error de d3? Con causa, manda la causa; sin causa, el código (provisional). */
  function esError(e, cfg) {
    const c = String((e && e.causa) || '');
    if (c) return { error: ES_ERROR.has(c), provisional: false, causa: c };
    const p = causaProvisional(e && e.codigo, cfg);
    return { error: p === 'error', provisional: true, causa: p };
  }

  /** v0.3 (hallazgo D del 4/12): un aviso que llega sin plan_id (E15-00: no_entendido, sensible, HUMANO) toma el grupo y el plan
   *  vivo del grupo de WhatsApp, para que sus minutos de «Mago in» queden en su plan. planes = filas de e15_planes, grupos = de e15_grupos. */
  const VIVOS = ['votando', 'confirmado', 'en_curso', 'borrador', 'en_revision', 'publicado'];
  function delGrupo(grupo_wa, planes, grupos) {
    const wa = String(grupo_wa || '').trim();
    if (!wa) return { grupo_id: '', plan_id: '' };
    const g = (grupos || []).filter((r) => r && String(r.grupo_wa || '') === wa).pop() || {};
    const ps = (planes || []).filter((r) => r && r.plan_id && String(r.grupo_wa || '') === wa)
      .sort((a, b) => (Date.parse(a.t_publicado || '') || 0) - (Date.parse(b.t_publicado || '') || 0));
    const vivo = ps.filter((r) => VIVOS.includes(String(r.estado || ''))).pop() || ps[ps.length - 1] || {};
    return { grupo_id: codigoGrupo(g.grupo_id), plan_id: String(vivo.plan_id || '') };
  }
  return { etapaDe, causaProvisional, abrir, delGrupo, leerFormulario, cerrar, esError, causaDe, alias, codigoGrupo, ES_ERROR, SIN_ESCALAMIENTO, version: '0.3' };
})();
if (typeof module !== 'undefined') module.exports = REGISTRO;
