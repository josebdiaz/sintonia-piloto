// Sintonía · E1.5 · d6: «Mago in» por plan y aviso del pulso a quien atendió (v0.1, 29/11/2026). n8n.N19.
// Néstor aprobó d6 el 29/11 (claude/nestor-d3-d6.md §4): d6.1 = A, «Mago in» de E1.5 = suma de los minutos que declara quien
// atendió cada escalamiento del plan, con los minutos de reloj al lado; d6.2 = escalamientos por plan y por causa; d6.3 = NASA-TLX
// y encuesta del mago a quien atendió, una vez por plan, aunque el plan se caiga; d6.4 = sin SUS.
// Plan terminado = se cayó o ya salió el aviso de «en casa» (la etapa «cierre» de motor/parada.js).
// Sin texto del grupo, nombres ni números: los alias de quien atiende son del equipo y van sin dígitos.
// Puro. Prueba: node n8n/motor/prueba-pulso.js
const PULSO = (() => {
  const lleno = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  const num = (v) => { const n = Number(v); return isFinite(n) && String(v).trim() !== '' ? n : 0; };
  const alias = (s) => String(s || '').replace(/[^\p{L} ._-]/gu, '').trim().slice(0, 20);
  const CAUSAS = { motor_fallo: 'el motor falló', corregi_mensaje: 'corrigió un mensaje', por_su_cuenta: 'HUMANO', por_diseno: 'por diseño' };
  const TLX = ['mental', 'fisica', 'temporal', 'desempeno', 'esfuerzo', 'frustracion'];

  function terminado(p) { return String(p.estado || '').toLowerCase() === 'caido' || lleno(p.aviso_casa_enviado); }

  /** «Mago in» de un plan (d6.1 = A) con el desglose de d6.2. */
  function resumen(plan_id, escalamientos) {
    const es = (escalamientos || []).filter((e) => e && String(e.plan_id || '') === String(plan_id));
    const r = { plan_id, n: es.length, por_causa: {}, sin_cerrar: 0, minutos_declarados: 0, minutos_reloj: 0, quien: [] };
    es.forEach((e) => {
      if (!lleno(e.t_cierre)) { r.sin_cerrar++; return; }
      const c = CAUSAS[e.causa] ? e.causa : 'sin_causa';
      r.por_causa[c] = (r.por_causa[c] || 0) + 1;
      r.minutos_declarados += num(e.minutos); r.minutos_reloj += num(e.minutos_reloj);
      const a = alias(e.quien); if (a && a !== 'sin_alias' && !r.quien.includes(a)) r.quien.push(a);
    });
    return r;
  }

  function texto(p, r, form_url) {
    const causas = Object.keys(r.por_causa).map((k) => r.por_causa[k] + ' ' + (CAUSAS[k] || 'sin causa')).join(', ');
    const url = String(form_url || '').trim();
    const enlace = url ? url + (url.includes('?') ? '&' : '?') + 'plan_id=' + encodeURIComponent(p.plan_id) : '';
    return 'Sintonía E1.5 · plan ' + p.plan_id + (String(p.estado || '').toLowerCase() === 'caido' ? ' (se cayó)' : ' (terminó)') + ': '
      + (r.n ? r.n + (r.n === 1 ? ' escalamiento' : ' escalamientos') + (causas ? ' (' + causas + ')' : '') + (r.sin_cerrar ? ', ' + r.sin_cerrar + ' sin cerrar' : '')
        : 'sin escalamientos')
      + '. «Mago in»: ' + r.minutos_declarados + ' min declarados (' + r.minutos_reloj + ' min de reloj)'
      + (r.quien.length ? '. Atendió: ' + r.quien.join(', ') : '')
      + '. Quien atendió responde una vez por plan el NASA-TLX y la encuesta del mago (sin SUS, d6): '
      + (enlace || 'falta pulso_form_url en la Config de W5') + '.';
  }

  /** x = { planes (e15_planes), escalamientos, form_url, ahora } → ítems a avisar (uno por plan terminado sin pulso_avisado). */
  function pendientes(x) {
    x = x || {};
    const t = new Date(x.ahora || Date.now()).toISOString();
    return (x.planes || []).filter((p) => p && p.plan_id && terminado(p) && !lleno(p.pulso_avisado)).map((p) => {
      const r = resumen(p.plan_id, x.escalamientos);
      return { plan_id: p.plan_id, grupo_wa: p.grupo_wa || '', codigo: 'pulso_mago', aviso: texto(p, r, x.form_url), resumen: r,
        marca: { plan_id: p.plan_id, pulso_avisado: t, mago_in_min: String(r.minutos_declarados), mago_in_reloj_min: String(r.minutos_reloj), n_escalamientos: String(r.n) } };
    });
  }

  /** Formulario «Pulso de quien atiende»: NASA-TLX sin ponderar (0–100) y comentario corto. Devuelve { ok, fila } o { ok: false, error }. */
  function leerFormulario(f, ahora) {
    f = f || {};
    const plan_id = String(f.plan_id || f['Plan'] || '').trim();
    if (!/^pl_[0-9a-z]{10}$/i.test(plan_id) && !/^[\w-]{3,40}$/.test(plan_id)) return { ok: false, error: 'sin_plan' };
    const fila = { t: new Date(ahora || Date.now()).toISOString(), plan_id, quien: alias(f.quien || f['Tu alias']) || 'sin_alias', condicion: 'E1.5' };
    let suma = 0;
    for (const k of TLX) {
      const v = f['tlx_' + k] !== undefined ? f['tlx_' + k] : f[k];
      const n = Number(v);
      if (String(v ?? '').trim() === '' || !isFinite(n) || n < 0 || n > 100) return { ok: false, error: 'falta_tlx_' + k };
      fila['tlx_' + k] = String(Math.round(n)); suma += Math.round(n);
    }
    fila.tlx_raw = String(Math.round(suma / TLX.length * 10) / 10);
    fila.comentario = String(f.comentario || f['Comentario'] || '').replace(/\+?\d[\d\s().-]{6,}\d/g, '').replace(/@\S+/g, '').trim().slice(0, 300);
    return { ok: true, fila };
  }
  return { terminado, resumen, pendientes, leerFormulario, TLX, version: '0.1' };
})();
if (typeof module !== 'undefined') module.exports = PULSO;
