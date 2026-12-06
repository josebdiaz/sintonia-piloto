// Sintonía · E1.5 · W1: deduplicar por plan y ronda, restricciones de la ronda 2, relojes cortos (v0.1), crear el plan por el motor (v0.2, 29/11/2026) y conteos para el cruce de agendas (v0.3, 4/12/2026). v0.4 (6/12/2026): `leerCrearPlan` da ronda 1 y deja el número del plan en `plan_n`. v0.5 (6/12/2026): restricciones cuentan por votante.
//   · crear_plan (B4, pendiente 49; backend 2.11.0): la entrada «Desde el motor» con grupo_id y sin plan_id crea el plan con view=motor
//     (quien organiza por rol, sin nombres) y `crear_plan` con req_id. Las fechas las elige SINTONIA.fechasPlan como la consola (n8n.N12).
//   · dedup (n8n.N7): W1 publica una vez por plan_id + ronda. Una fila con t_publicado y sin ronda_publicada cuenta como ronda 1.
//   · restricciones (pendiente 48): en la ronda 2, lo que el grupo ya dijo va a `proponer_ia` como `restricciones`, como en E1
//     lo pega el mago. El motor no guarda el texto del chat (aviso v3, «sin historial»): junta lo que sí tiene (las opciones que
//     no sirvieron y el conteo final de WhatsApp de esa encuesta) y, si una persona lo escribe en el formulario, su texto.
//     Nunca nombres ni números: se quitan menciones, teléfonos y correos y se corta a 1.500 caracteres (el tope del backend).
//   · relojes (n8n.N23): relojes cortos solo si el grupo está en Config `relojes_cortos_grupos` Y el backend dice modo = prueba
//     (view=motor). Un grupo real nunca los recibe por una lista mal escrita.
//   · conteos (v0.3, 4/12/2026, hallazgo A del recorrido de E1.5): por la entrada «Desde el motor» W1 no traía `conteos` y el cruce de
//     agendas (d7) no corría: salían las fechas de quien organiza aunque alguien no pudiera. Ahora arma la misma línea «Quiénes pueden»
//     de la consola (mago.html, coincidencias: «Sáb 5 dic 2 de 3 · Dom 6 dic 1 de 3») con la disponibilidad de cada miembro de view=motor.
//     Sin nadie con disponibilidad marcada devuelve '' y W1 sigue como antes (la consola tampoco muestra la línea).
// Puro: no lee tablas ni llama a nadie. Prueba: node n8n/motor/prueba-w1.js
const W1 = (() => {
  const TEL = /\+?\d[\d\s().-]{6,}\d/g, MENCION = /@\S+/g, CORREO = /\S+@\S+\.\S+/g;
  const parse = (v, d) => { if (v === undefined || v === null || v === '') return d; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return d; } };
  const ts = (v) => { const t = Date.parse(String(v || '')); return isFinite(t) ? t : 0; };
  const codigos = (s) => String(s || '').split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^g_[0-9a-f]{10}$/.test(x));

  function limpiar(t, max) {
    return String(t || '').replace(CORREO, '').replace(MENCION, '').replace(TEL, '').replace(/[\[\]{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max || 600);
  }

  /** fila = la de e15_planes (o vacía); ronda = la que pide la entrada. */
  function dedup(fila, ronda) {
    const r = Math.max(1, Number(ronda) || 1), f = fila || {};
    const hecha = f.t_publicado ? Math.max(1, Number(f.ronda_publicada) || 1) : 0;
    if (hecha >= r) return { publicar: false, ronda: r, motivo: 'ya_publicado_ronda_' + hecha };
    return { publicar: true, ronda: r, motivo: '' };
  }

  /** x = { ronda, plan_id, encuestas (e15_encuestas), entradas (e15_entrada), texto_persona } → string ('' en la ronda 1 sin texto). */
  function restricciones(x) {
    x = x || {};
    const r = Math.max(1, Number(x.ronda) || 1);
    const partes = [];
    if (r >= 2) {
      const encs = (x.encuestas || []).filter((e) => e && String(e.plan_id || '') === String(x.plan_id || '') && ['/encuesta', '/empate'].includes(String(e.paso || '')))
        .sort((a, b) => ts(a.t_envio) - ts(b.t_envio));
      const enc = encs[encs.length - 1];
      if (enc) {
        const ops = parse(enc.opciones, []).map(String).filter((o) => !/^(cualquiera|ninguna)/i.test(o.trim()));
        const votos = (x.entradas || []).filter((e) => e && e.accion === 'voto_encuesta' && String(e.encuesta_id || '') === String(enc.encuesta_id || ''))
          .sort((a, b) => ts(a.hora) - ts(b.hora) || (Number(a.id) || 0) - (Number(b.id) || 0));
        // v0.5 (6/12/2026, hallazgo de la PdC-2): sin historial en el conector, el agregado de cada voto es parcial («1 de 1»).
        // Como cierre.js: se cuenta por votante seudonimizado (su último voto reemplaza al anterior); el agregado queda de respaldo.
        const etq = (y) => String(y && (y.opcion != null ? y.opcion : y.name) || '').trim();
        const porVotante = {};
        for (const v of votos) {
          const sel = parse(v.opciones, null), quien = String(v.votante || '').trim();
          if (!quien || !Array.isArray(sel)) continue;
          if (sel.length) porVotante[quien] = sel.map((o) => String(o).trim()); else delete porVotante[quien];
        }
        const quienes = Object.keys(porVotante);
        let cuenta, nv;
        if (quienes.length) {
          cuenta = (f) => quienes.filter((q) => porVotante[q].some(f)).length;
          nv = quienes.length;
        } else {
          const ult = votos.length ? parse(votos[votos.length - 1].conteos, []) : [];
          cuenta = (f) => (ult || []).filter((y) => f(etq(y))).reduce((s, y) => s + (Number(y.n != null ? y.n : (y.voters || []).length) || 0), 0);
          nv = votos.length ? Number(votos[votos.length - 1].n_votantes) : NaN;
        }
        const n = (o) => cuenta((t) => t === o);
        const ninguna = cuenta((t) => /^ninguna/i.test(t));
        if (ops.length) partes.push('Ronda ' + r + ': en la ronda anterior ninguna opción le sirvió al grupo. No repetir: ' + ops.map((o) => limpiar(o, 60) + ' (' + n(o) + ')').join('; ') + '.');
        if (ninguna) partes.push('«Ninguna me sirve»: ' + ninguna + (isFinite(nv) && nv > 0 ? ' de ' + nv + ' que votaron' : '') + '.');
      }
    }
    const t = limpiar(x.texto_persona, 900);
    if (t) partes.push('Lo que dijo el grupo: ' + t);
    return partes.join(' ').slice(0, 1500);
  }

  /** ¿relojes cortos? Solo con el código en Config y modo = prueba en el backend (view=motor). */
  function relojes(x) {
    x = x || {};
    const g = String(x.grupo_id || '').toLowerCase();
    if (!g || !codigos(x.lista).includes(g)) return { relojes: 'normales', motivo: 'no_en_config' };
    if (String(x.modo_backend || '').toLowerCase() !== 'prueba') return { relojes: 'normales', motivo: 'modo_no_prueba', aviso: true };
    return { relojes: 'cortos', motivo: '' };
  }
  /** Lee view=motor y devuelve el modo del grupo ('' si no se pudo). */
  function modoDe(resp, grupo_id) {
    const j = typeof resp === 'string' ? parse(resp, {}) : (resp && typeof resp.data === 'string' ? parse(resp.data, {}) : resp || {});
    const g = ((j && j.grupos) || []).find((y) => String(y.grupo_id || '').toLowerCase() === String(grupo_id || '').toLowerCase());
    return g ? String(g.modo || '') : '';
  }
  /** Minutos con relojes cortos: divide entre factor (60 por defecto: 2 h → 2 min), nunca menos de 1. */
  function acortar(min, rel, factor) {
    const m = Number(min);
    if (rel !== 'cortos' || !isFinite(m)) return m;
    return Math.max(1, Math.round(m / (Number(factor) > 0 ? Number(factor) : 60)));
  }
  /** B4 · ¿se puede crear el plan de este grupo? motor = respuesta de view=motor&grupo_id. Devuelve { ok, grupo, pid_organizador, req_id, total } o { ok: false, error } */
  function pedirPlan(x) {
    x = x || {};
    const j = typeof x.motor === 'string' ? parse(x.motor, {}) : (x.motor && typeof x.motor.data === 'string' ? parse(x.motor.data, {}) : x.motor || {});
    if (!j || j.ok === false) return { ok: false, error: 'view_motor_' + String((j && j.error) || 'sin_respuesta') };
    const g = (j.grupos || []).find((y) => String(y.grupo_id) === String(x.grupo_id));
    if (!g) return { ok: false, error: 'grupo_no_es_e15' };
    if (String(g.estado) !== 'activo') return { ok: false, error: 'grupo_no_activo_' + String(g.estado || '') };
    const ps = (j.planes || []).filter((p) => String(p.grupo_id) === String(g.grupo_id));
    const vivo = ps.find((p) => ['borrador', 'en_revision', 'votando'].includes(String(p.estado)));
    if (vivo) return { ok: false, error: 'plan_en_curso', plan_id: vivo.plan_id };
    const org = (g.miembros || []).find((y) => y && y.rol === 'organizador');
    if (!org) return { ok: false, error: 'sin_organizador' };
    return { ok: true, grupo: g, pid_organizador: org.pid, total: String(Number(g.n_consentidos) || (g.miembros || []).length),
      req_id: ('e15_' + String(g.grupo_id) + '_crear_plan_' + (ps.length + 1)).slice(0, 80) };
  }
  /** v0.3 · línea de conteos para `SW · Cruce de agendas` (agenda.js la lee igual que la de la consola). fechas = lista 'AAAA-MM-DD'. */
  const DSC = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], MSC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const isoDe = (s) => { const q = String(s).trim().split(/[\/-]/).map(Number); return q.length === 3 && q.every((n) => isFinite(n) && n > 0) ? q[0] + '-' + String(q[1]).padStart(2, '0') + '-' + String(q[2]).padStart(2, '0') : ''; };
  function fechasMiembro(dispo) { const m = String(dispo || '').match(/fechas:\s*([^·]*)/); return m ? m[1].split(',').map(isoDe).filter(Boolean) : []; }
  function franjasDe(dispo) { const m = String(dispo || '').match(/franjas:\s*([^·]*)/); return m ? m[1].split(',').map((x) => x.trim().replace('manana', 'mañana')).filter(Boolean).join(', ') : ''; }
  function conteos(grupo, fechas) {
    const ms = (grupo && grupo.miembros) || [], con = ms.filter((m) => m && m.disponibilidad);
    const lista = (Array.isArray(fechas) ? fechas : String(fechas || '').split(/[,\s]+/)).map(isoDe).filter(Boolean);
    if (!con.length || !lista.length) return '';
    const total = ms.length;
    return lista.map((k) => {
      const n = con.filter((m) => fechasMiembro(m.disponibilidad).includes(k)).length;
      const q = k.split('-').map(Number), d = new Date(Date.UTC(q[0], q[1] - 1, q[2], 12));
      return DSC[d.getUTCDay()] + ' ' + q[2] + ' ' + MSC[q[1] - 1] + ' ' + n + ' de ' + total;
    }).join(' · ');
  }
  function leerCrearPlan(resp) {
    const j = typeof resp === 'string' ? parse(resp, {}) : (resp && typeof resp.data === 'string' ? parse(resp.data, {}) : resp || {});
    // v0.4 (6/12, PdC-2): el backend devuelve en `ronda` el número del plan en el grupo; un plan recién creado va en la ronda de votación 1
    if (j && j.ok && /^pl_[0-9a-z]{10}$/.test(String(j.plan_id || ''))) return { ok: true, plan_id: j.plan_id, ronda: '1', plan_n: String(j.ronda || '1') };
    return { ok: false, error: 'crear_plan_' + String((j && j.error) || 'sin_respuesta') };
  }
  return { dedup, restricciones, relojes, modoDe, acortar, limpiar, pedirPlan, leerCrearPlan, conteos, franjasDe, version: '0.5' };
})();
if (typeof module !== 'undefined') module.exports = W1;
