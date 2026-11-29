// Sintonía · E1.5 · /horario cuando el parche no se pone de acuerdo en la hora (ola.D5, v0.1, 29/11/2026). n = 0.
// Decidido (equipo, 29/11, tarde): las franjas vienen del formulario de inscripción; /horario sale solo si no hay acuerdo (el mago lo
// usó en E1). Horas por franja: mañana 9 a. m.; tarde 4 y 5 p. m.; noche 8 y 9 p. m. Se elige según el plan: primero las de la franja
// de la hora del plan y, si no alcanzan para una encuesta (2 opciones), las de las otras franjas que marcó el parche, en orden del día.
// Si todo el parche coincide en una franja distinta de la del plan, las horas de esa franja (con una sola hora, se fija sin encuesta).
// Encuesta igual a la consola 2.16.0 («¿A qué hora nos encontramos?», varias respuestas). Gana la más votada; empate → la más cercana
// a la hora del plan. A las 2 h sin votos sale un recordatorio con conteo; 2 h después, sin votos, entra una persona.
// v0.2 (29/11, señales): lo que el parche dijo en el chat durante la votación (senales.js) pesa sobre el formulario: un «en la tarde no
// puedo» cuenta como desacuerdo aunque esa persona hubiera marcado la tarde, y un «de noche sí» suma esa franja a las marcadas.
// Puro. Lo usa cierre.js (W3). Prueba: node n8n/motor/prueba-horario.js
const HORARIO = (() => {
  const ORDEN = ['manana', 'tarde', 'noche'];
  const HORAS = { manana: ['9:00 a. m.'], tarde: ['4:00 p. m.', '5:00 p. m.'], noche: ['8:00 p. m.', '9:00 p. m.'] };
  const H24 = { '9:00 a. m.': '09:00', '4:00 p. m.': '16:00', '5:00 p. m.': '17:00', '8:00 p. m.': '20:00', '9:00 p. m.': '21:00' };
  const PREGUNTA = '¿A qué hora nos encontramos?';
  const TEXTO = 'Sus franjas no coinciden en una hora. Marquen todas las que les sirven y cierro con la que más gente pueda.';
  const recordatorio = (votaron, total) => 'Van ' + votaron + ' de ' + total + '. ¿A qué hora les queda mejor? Pueden marcar en la encuesta de arriba ⏳';
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const ts = (v) => { const t = Date.parse(String(v || '')); return isFinite(t) ? t : 0; };
  const parse = (v, d) => { if (typeof v !== 'string') return v == null ? d : v; try { return JSON.parse(v); } catch (e) { return d; } };
  const min = (hhmm) => { const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };

  /** «dias: … · franjas: tarde, noche · fechas: …» → ['tarde', 'noche'] */
  function franjasDe(disp) {
    const m = String(disp || '').match(/franjas:\s*([^·]*)/);
    return m ? m[1].split(',').map(norm).filter((x) => ORDEN.includes(x)) : [];
  }
  function franjaDeHora(hhmm) { const x = min(hhmm); return isNaN(x) ? '' : x < 720 ? 'manana' : x < 1080 ? 'tarde' : 'noche'; }

  /** Opciones según el plan (ola.D5) */
  function opciones(planFr, marcadas) {
    const ops = planFr ? HORAS[planFr].slice() : [];
    for (const f of ORDEN) if (ops.length < 2 && f !== planFr && marcadas.includes(f)) ops.push(...HORAS[f]);
    return ORDEN.flatMap((f) => HORAS[f]).filter((h) => ops.includes(h));   // en orden del día
  }

  function votos(enc, entradas) {
    const id = String(enc.encuesta_id || ''), porVotante = {};
    for (const f of entradas || []) {
      if (!f || f.accion !== 'voto_encuesta' || String(f.encuesta_id || '') !== id) continue;
      const v = String(f.votante || '').trim(), o = parse(f.opciones, null);
      if (v && Array.isArray(o)) { if (o.length) porVotante[v] = o; else delete porVotante[v]; }
    }
    const conteos = {};
    Object.values(porVotante).forEach((o) => o.forEach((et) => { conteos[et] = (conteos[et] || 0) + 1; }));
    return { votaron: Object.keys(porVotante).length, conteos };
  }

  /**
   * x = { motor (view=motor), plan_id, hora_plan ('HH:mm' o ''), encuestas (e15_encuestas), entradas (e15_entrada), total,
   *       ahora_iso, plazo_min (120), t_recordatorio (de e15_planes) }
   * → { estado: 'no_aplica' | 'fijo' | 'enviar' | 'esperar' | 'recordar' | 'escalar' | 'cerrar', hora24?, mensaje?, motivo? }
   */
  function decidir(x) {
    x = x || {};
    const m = parse(x.motor, {}) || {}, mm = typeof m.data === 'string' ? parse(m.data, {}) : m;
    const plan = ((mm && mm.planes) || []).find((p) => String(p.plan_id) === String(x.plan_id));
    const grupo = plan && ((mm.grupos) || []).find((g) => String(g.grupo_id) === String(plan.grupo_id));
    if (!grupo) return { estado: 'no_aplica', motivo: 'sin_grupo_en_view_motor' };
    const personas = (grupo.miembros || []).map((p) => franjasDe(p.disponibilidad)).filter((f) => f.length);
    if (personas.length < 2) return { estado: 'no_aplica', motivo: 'sin_franjas' };
    const planFr = franjaDeHora(x.hora_plan);
    // v0.2 · señales de la etapa (conteos, sin seudónimos)
    const SE = typeof SENALES !== 'undefined' ? SENALES : (typeof require === 'function' ? require('./senales.js') : null);
    const res = SE && Array.isArray(x.senales) && x.senales.length ? SE.resumen(x.senales, { ahora: x.ahora_iso, desde: x.senales_desde }) : null;
    const frS = (res && res.franja) || {};
    const noPuede = (f) => Number((frS[f] || {}).no_puede) > 0, dicePuede = (f) => (Number((frS[f] || {}).puede) || 0) + (Number((frS[f] || {}).prefiere) || 0) > 0;
    const comunes = ORDEN.filter((f) => personas.every((p) => p.includes(f)) && !noPuede(f));
    if (comunes.length && (!planFr || comunes.includes(planFr))) return { estado: 'no_aplica', motivo: 'hay_acuerdo' };
    const marcadas = ORDEN.filter((f) => personas.some((p) => p.includes(f)) || dicePuede(f));
    // Si el parche coincide en una franja que no es la del plan, se ofrecen las horas de esa franja (con una sola, se fija sin encuesta)
    const ops = comunes.length ? ORDEN.filter((f) => comunes.includes(f)).flatMap((f) => HORAS[f]) : opciones(planFr, marcadas);
    if (ops.length < 2) return ops.length ? { estado: 'fijo', hora24: H24[ops[0]], motivo: 'una_sola_hora' } : { estado: 'no_aplica', motivo: 'sin_horas' };

    const encs = (x.encuestas || []).filter((e) => e && String(e.plan_id || '') === String(x.plan_id) && String(e.paso || '') === '/horario' && e.encuesta_id)
      .sort((a, b) => ts(a.t_envio) - ts(b.t_envio));
    const enc = encs[encs.length - 1];
    if (!enc) return { estado: 'enviar', opciones: ops, mensaje: { paso: '/horario', texto: TEXTO, encuesta: JSON.stringify({ q: PREGUNTA, ops, multi: true }) } };

    const total = Number(x.total) || 0, v = votos(enc, x.entradas);
    const ahora = ts(x.ahora_iso) || Date.now(), plazo = (Number(x.plazo_min) > 0 ? Number(x.plazo_min) : 120) * 60000;
    const cerrar = () => {
      const orden = parse(enc.opciones, ops) || ops, ref = min(x.hora_plan);
      let gana = '', n = -1;
      for (const et of orden) {
        const c = v.conteos[et] || 0, cerca = (a) => (isNaN(ref) ? 0 : Math.abs(min(H24[a]) - ref));
        if (c > n || (c === n && cerca(et) < cerca(gana))) { gana = et; n = c; }
      }
      return { estado: 'cerrar', hora24: H24[gana] || '', conteos: v.conteos, votaron: v.votaron };
    };
    if (total && v.votaron >= total) return cerrar();
    const desde = ts(enc.t_envio);
    if (!desde || ahora - desde < plazo) return { estado: 'esperar', votaron: v.votaron };
    if (v.votaron > 0) return cerrar();
    const tRec = ts(x.t_recordatorio);
    if (!tRec) return { estado: 'recordar', mensaje: { paso: '/horario_recordatorio', texto: recordatorio(0, total || personas.length), encuesta: '' } };
    if (ahora - tRec < plazo) return { estado: 'esperar', votaron: 0 };
    return { estado: 'escalar', motivo: 'Nadie eligió la hora en /horario (4 h, con recordatorio). Elegir la hora con el parche y cerrar desde el formulario de W3.' };
  }
  return { decidir, franjasDe, franjaDeHora, opciones, HORAS, H24, TEXTO, PREGUNTA, version: '0.2' };
})();
if (typeof module !== 'undefined') module.exports = HORARIO;
