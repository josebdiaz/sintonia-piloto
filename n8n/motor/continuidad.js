// Sintonía · E1.5 · W2, W4 y W5: recordatorio de voto, día del plan y en casa (v0.6, 8/12/2026: «¿Ya en casa?» se dirige a quienes fueron, vuelta 72; v0.5, 8/12/2026: orden del día simulado y salto con /checkpoint, vuelta 72; v0.4, 6/12/2026: recorrido acelerado, rec, pendiente 72; v0.3, 6/12/2026: ventana de 12 h para /en_casa; v0.2, 29/11/2026: relojes cortos por plan, n8n.N23; v0.1, 29/11).
// Decide, por plan y en cada vuelta del reloj, qué toca y arma el mensaje con los textos de la consola 2.16.0
// (SINTONIA.texto): /recordatorio · /hoy · /checkpoint · /todos · /en_casa · /retro. Nada inventado: si un dato falta,
// no sale (corchetes) y avisa a una persona. Los conteos de llegada y de «en casa» salen de las encuestas nativas que manda
// el motor (e15_encuestas + votos en e15_entrada), no de `view=plan`: así no espera `n_llegaron` (n8n.N27).
// Lo que va a una persona (d4: /no_llega, el aviso de «todavía no en casa», los enlaces personales de /retro, n8n.N18)
// no sale solo: avisa al revisor con conteos, nunca nombres.
// Se pega en los nodos Code DESPUÉS de snippets/sintonia-e1.js y motor/cierre.js (usa SINTONIA y CIERRE).
// Prueba: node n8n/motor/prueba-continuidad.js
const CONTINUIDAD = (() => {
  const H = 36e5, M = 6e4, OFF = 5 * H;   // Cali: UTC−5, sin horario de verano
  const DEF = {
    recordatorio_min: 120,   // N5: al grupo 2 h después de publicar (consola 2.16.0)
    hoy_hora: 9,             // /hoy «en la mañana» del día del plan (hora fija del equipo, se cambia en Config)
    ventana_h: 3,            // W4 mira hasta 3 h después del encuentro
    no_llega_min: 30,        // a los 30 min del checkpoint, si faltan, avisa a una persona (/no_llega va por una persona, d4)
    casa_h: 3,               // N5: /en_casa 3 h después del encuentro…
    noche_desde: 20,         // …o, si el encuentro es desde las 8:00 p. m., al día siguiente a las 10:00
    casa_manana_h: 10,
    casa_ventana_h: 12,      // v0.3 (6/12): /en_casa no sale al grupo más de 12 h después de su hora; pasa a una persona
    casa_revisar_min: 120,
    recorrido_casa_min: 6,   // v0.4 · rec (pendiente 72): con `recorrido = si`, /en_casa 6 min después del encuentro simulado, sin noche_desde   // piso de seguridad: si 2 h después de /en_casa faltan respuestas, avisa a una persona
    retro_tras_min: 15,      // N5: el pulso va con /en_casa; sale en la vuelta siguiente del reloj
    recorrido_casa_tras_cp_min: 3,   // v0.5 · vuelta 72 (8/12): en el recorrido, /en_casa nunca antes de /checkpoint + 3 min
    recorrido_retro_min: 4,  // v0.5 · vuelta 72 (8/12): en el recorrido, /retro al menos 4 min después de /en_casa (antes, 1 min)
  };
  const ES_HUELLA = /^[A-Za-z0-9+/]{43}=$/;
  const DESCRIBE = {   // describe de cada comando en la consola 2.16.0 (columna 4 de TPL)
    '/recordatorio': 'recordar que falta votar, sin presión',
    '/hoy': 'recordar que hoy es el plan, con el conteo de confirmados',
    '/todos': 'celebrar breve que ya llegó todo el parche',
    '/retro': 'invitar a responder la encuesta de cierre después del plan',
  };
  const CARRIL = { '/recordatorio': 'datos', '/hoy': 'datos', '/todos': 'social', '/retro': 'social' };
  const PERSONA = 'Usa «Pasar al mago» en la consola';
  // v0.6 · vuelta 72 (dec. José 8/12): la encuesta de /en_casa va al grupo entero y quien marcó «No voy a poder» sentía que se le esperaba.
  // Solo cambia la pregunta (diferencia declarada frente a la consola 2.16.0); las opciones quedan iguales para no tocar el conteo.
  const PREGUNTA_CASA = 'Para quienes fueron: ¿ya en casa?';

  function cfgDe(c, fila) {
    const r = Object.assign({}, DEF);
    Object.keys(DEF).forEach((k) => { const v = Number(c && c[k]); if (c && c[k] !== undefined && c[k] !== '' && isFinite(v)) r[k] = v; });
    // v0.2 · n8n.N23: W1 marca `relojes = cortos` en e15_planes solo para grupos del equipo en modo prueba; los minutos se dividen
    // entre `factor_corto` (60: 2 h → 2 min), nunca menos de 1. Las horas fijas del día (hoy_hora, casa_h…) no cambian.
    if (fila && String(fila.relojes || '') === 'cortos') {
      const fac = Number(c && c.factor_corto) > 0 ? Number(c && c.factor_corto) : 60;
      ['recordatorio_min', 'no_llega_min', 'casa_revisar_min', 'retro_tras_min'].forEach((k) => { r[k] = Math.max(1, Math.round(r[k] / fac)); });
      r.relojes = 'cortos';
    }
    r.redactar = String(c && c.redactar) === 'true';
    r.retro_al_grupo = String(c && c.retro_al_grupo) === 'true';
    // v0.4 · rec: el recorrido acelerado (W3 marcó `recorrido = si` después del salto) manda /retro con los enlaces personales
    // solo para ese plan; el `retro_al_grupo` de Config sigue igual para los demás
    r.recorrido = !!(fila && String(fila.recorrido || '') === 'si');
    if (r.recorrido) { r.retro_al_grupo = true; r.retro_tras_min = Math.max(r.retro_tras_min, r.recorrido_retro_min); }
    r.casa_revisar_min = Math.max(r.casa_revisar_min, r.retro_tras_min);   // /retro primero: el aviso de «en casa» saca el plan de W5
    return r;
  }
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const parse = (v, d) => { if (v === undefined || v === null || v === '') return d; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return d; } };
  const ts = (v) => { if (!v) return 0; const t = Date.parse(String(v)); return isFinite(t) ? t : 0; };
  // Hora de encuentro: «AAAA-MM-DD HH:mm» (consola y W3) es hora de Cali; con zona (ISO del backend) se respeta.
  function tEnc(v) {
    const s = String(v || '').trim();
    if (!s) return 0;
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(s)) return ts(s.replace(' ', 'T') + '-05:00');
    return ts(s);
  }
  const pared = (ms) => new Date(ms - OFF);   // getUTC* = reloj de Cali
  const aCali = (y, m, d, h) => Date.UTC(y, m, d, h || 0) + OFF;
  const txtCali = (ms) => { const d = pared(ms), p = (n) => String(n).padStart(2, '0');
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()); };
  const iso = (ms) => new Date(ms).toISOString();

  // ── Lectura del plan (view=plan) y de la fila de e15_planes ──
  function leer(x) {
    const r = CIERRE.normalizarPlan(x.respuesta);
    const f = x.fila || {};
    const p = r.plan || {};
    const enc = tEnc(f.hora_encuentro) || tEnc(p.hora_encuentro) || tEnc(f.t_encuentro);
    return { ok: r.ok, error: r.error, p, f, enc, ahora: ts(x.ahora_iso) || Date.now(),
      plan_id: String(f.plan_id || p.plan_id || x.plan_id || ''), grupo_wa: String(f.grupo_wa || x.grupo_wa || '') };
  }
  // Plan y grupo mínimos para SINTONIA.texto: sin nombres ni números; los miembros son marcadores para el conteo.
  function ctx(L, estado) {
    const n = Math.max(0, Number(L.p.n_invitados) || 0), ap = Math.max(0, Math.min(n, Number(L.p.n_apuntados) || 0));
    const miembros = Array.from({ length: n }, (_, k) => ({ pid: 'm' + k, nombre: '' }));
    const est = {}; for (let k = 0; k < ap; k++) est['m' + k] = { apuntado: true };
    const plan = { plan_id: L.plan_id, grupo_id: 'G', estado, opciones: L.p.opciones || [], estado_por_pid: est };
    if (estado === 'cerrado') Object.assign(plan, { elegida: Number(L.p.elegida), hora_encuentro: L.enc ? txtCali(L.enc) : '',
      t_cerrado: L.f.t_confirmado || '' });
    return { plan, grupo: { grupo_id: 'G', disponibilidad: '', miembros } };
  }
  function titulo(cmd) { const c = (SINTONIA.comandos || []).find((x) => x.cmd === cmd); return c ? c.titulo : cmd; }
  function sobre(cmd, texto, L, sufijo, flujo, valores) {
    return { tipo: cmd, a_quien: 'grupo', carril: CARRIL[cmd] || 'datos', momento: titulo(cmd), describe: DESCRIBE[cmd] || '',
      bloque_json: JSON.stringify(CIERRE.bloque(texto, valores || [])), plantilla: texto, plan_id: L.plan_id, flujo,
      req_id: SINTONIA.reqId(L.plan_id, 'redactar', sufijo) };
  }
  const base = (L, extra) => Object.assign({ accion: 'nada', plan_id: L.plan_id, grupo_wa: L.grupo_wa, paso: '', texto: '', encuesta: '',
    evento_msg: '', redactar: null, marcas: {}, motivo: '', codigo: '' }, extra || {});
  const error = (L, codigo, motivo) => base(L, { accion: 'error', codigo, motivo: motivo + '. No se envió nada al grupo. ' + PERSONA });
  function comunes(L) {
    if (!L.plan_id) return base(L, { accion: 'nada', motivo: 'sin_plan_id' });
    if (!L.grupo_wa) return error(L, 'sin_grupo_wa', 'El plan no tiene grupo de WhatsApp en e15_planes');
    if (!L.ok) return error(L, L.error || 'view_plan_fallido', 'No se pudo leer el plan en el backend (view=plan)');
    if (String(L.p.estado || '').toLowerCase() === 'caido') return base(L, { accion: 'marcar', motivo: 'plan_caido', marcas: { estado: 'caido' } });
    return null;
  }
  // Un mensaje de la consola listo para SW · Enviar; con corchetes no sale (n8n.N3).
  function mensaje(L, cmd, x, marcas, opt) {
    const r = SINTONIA.texto(cmd, x);
    if (!r) return null;
    if (SINTONIA.tieneCorchetes(r)) return error(L, 'corchetes_' + cmd.slice(1), cmd + ' quedó con datos faltantes ([corchetes])');
    const texto = (r.txts || []).join('\n');
    const o = base(L, { accion: 'enviar', paso: cmd, texto, encuesta: r.poll ? JSON.stringify(r.poll) : '', evento_msg: (opt && opt.evento_msg) || '', marcas });
    if (opt && opt.redactar && texto && !r.poll) o.redactar = sobre(cmd, texto, L, opt.sufijo || cmd.slice(1), opt.flujo, opt.valores);
    return o;
  }
  function valoresPlan(L) {
    const op = (L.p.opciones || [])[Number(L.p.elegida)] || {};
    return [op.titulo].concat((op.paradas || []).map((s) => s.nombre)).filter(Boolean);
  }

  /**
   * Conteo de una encuesta nativa del motor (/checkpoint, /en_casa): la última de ese paso para el plan.
   * Voto individual (con seudónimo): vale el último de cada persona. Si solo llegan conteos agregados, vale el último agregado.
   * @returns {{ encuesta_id, t_envio, ops, por_opcion: Object<string,number>, votaron, fuente }}
   */
  function contarEncuesta(encuestas, entradas, plan_id, paso) {
    const encs = (encuestas || []).filter((e) => e && String(e.plan_id || '') === String(plan_id) && String(e.paso || '') === paso)
      .sort((a, b) => ts(a.t_envio || a.createdAt) - ts(b.t_envio || b.createdAt));
    const enc = encs[encs.length - 1];
    if (!enc) return { encuesta_id: '', t_envio: '', ops: [], por_opcion: {}, votaron: 0, fuente: 'sin_encuesta' };
    const ops = (parse(enc.opciones, []) || []).map(String);
    const shas = parse(enc.shas, {}) || {};
    const etiqueta = (o) => { let t = String(o || ''); if (ES_HUELLA.test(t) && shas[t]) t = shas[t]; const k = ops.findIndex((x) => norm(x) === norm(t)); return k >= 0 ? ops[k] : null; };
    const filas = (entradas || []).filter((f) => f && f.accion === 'voto_encuesta' && String(f.encuesta_id || '') === String(enc.encuesta_id))
      .sort((a, b) => ts(a.hora || a.createdAt) - ts(b.hora || b.createdAt));
    const porVotante = {}; let agg = null, individual = false;
    for (const f of filas) {
      const sel = parse(f.opciones, null), conteos = parse(f.conteos, null);
      if (String(f.votante || '').trim() && Array.isArray(sel)) {
        individual = true;
        const e = sel.map(etiqueta).filter(Boolean);
        if (e.length) porVotante[f.votante] = e[0]; else delete porVotante[f.votante];   // encuesta de una sola respuesta
      } else if (Array.isArray(conteos)) agg = conteos;
    }
    const por_opcion = Object.fromEntries(ops.map((o) => [o, 0]));
    let votaron = 0, fuente = 'sin_votos';
    if (individual) { Object.values(porVotante).forEach((o) => { por_opcion[o]++; }); votaron = Object.keys(porVotante).length; fuente = 'encuesta_nativa'; }
    else if (agg) { agg.forEach((c) => { const o = etiqueta(c && c.opcion); if (o) por_opcion[o] += Number(c.n) || 0; });
      votaron = Object.values(por_opcion).reduce((s, n) => s + n, 0); fuente = 'encuesta_agregada'; }
    return { encuesta_id: String(enc.encuesta_id), t_envio: String(enc.t_envio || ''), ops, por_opcion, votaron, fuente };
  }
  const cuenta = (c, i) => (c.ops[i] ? c.por_opcion[c.ops[i]] || 0 : 0);

  // ── W2 · /recordatorio (una vez por plan, al grupo, 2 h después de publicar) ──
  function recordatorio(x) {
    const c = cfgDe(x.cfg, x.fila), L = leer(x), pre = comunes(L);
    if (pre) return pre;
    if (L.f.recordatorio_enviado) return base(L, { motivo: 'ya_enviado' });
    if (String(L.p.estado || '').toLowerCase() !== 'votando') return base(L, { motivo: 'no_votando' });   // N15
    const tPub = ts(L.f.t_publicado);
    if (!tPub) return error(L, 'sin_t_publicado', 'W2 no sabe cuándo se publicaron las opciones (t_publicado vacío)');
    if (L.ahora < tPub + c.recordatorio_min * M) return base(L, { motivo: 'aun_no' });
    const v = CIERRE.contarVotos({ plan_id: L.plan_id, opciones: L.p.opciones, n_invitados: L.p.n_invitados,
      t_publicado: L.f.t_publicado, encuestas: x.encuestas, entradas: x.entradas });
    const total = Number(L.p.n_invitados) || 0;
    if (total < 1) return error(L, 'sin_n_invitados', 'El plan no trae n_invitados');
    const marcas = { recordatorio_enviado: iso(L.ahora) };
    if (v.votaron >= total) return base(L, { accion: 'marcar', motivo: 'todos_votaron', marcas });
    const k = ctx(L, 'votando');
    // Sin votos contados, sin conteo (2.8.1: la consola deja el campo vacío y omite «Van n de N»)
    const m = mensaje(L, '/recordatorio', Object.assign(k, { conteos: { dvp: v.votaron > 0 ? String(v.votaron) : '' } }), marcas,
      { evento_msg: 'recordatorio', redactar: c.redactar, flujo: 'W2' });
    return m || base(L, { accion: 'marcar', motivo: 'sin_texto', marcas });
  }

  // ── W4 · día del plan: /hoy → /checkpoint → /todos (o aviso a una persona si faltan) ──
  function diaDelPlan(x) {
    const c = cfgDe(x.cfg, x.fila), L = leer(x), pre = comunes(L);
    if (pre) return pre;
    if (String(L.p.estado || '').toLowerCase() !== 'cerrado') return base(L, { motivo: 'no_cerrado' });
    if (!L.enc) return error(L, 'sin_hora_encuentro', 'W4 no encuentra la hora del encuentro');
    const f = L.f, enc = L.enc, ahora = L.ahora, k = ctx(L, 'cerrado'), fin = enc + c.ventana_h * H;
    // Fuera de la ventana: W4 deja de mirar este plan (w4_fin), así no consulta el backend cada 15 min para siempre
    if (ahora > fin) return base(L, { accion: 'marcar', motivo: 'fuera_de_ventana', marcas: { w4_fin: iso(ahora) } });
    // 1 · /hoy en la mañana del día, solo con el plazo para confirmar cumplido (n8n.N13) y si cabe antes de /salida (2 h antes)
    // v0.5 · vuelta 72: en el recorrido no hay /hoy (el salto ya dice que hoy es el día); antes W4 gastaba una vuelta marcándolo
    if (!c.recorrido && !f.hoy_enviado && !f.checkpoint_enviado) {
      const d = pared(enc), manana = aCali(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), c.hoy_hora);
      const pz = SINTONIA.plazo(k.plan), tPlazo = pz && pz.iso ? ts(pz.iso) : 0;
      if (ahora >= Math.max(manana, tPlazo)) {
        if (enc - ahora <= 2 * H) return base(L, { accion: 'marcar', motivo: 'hoy_omitido_por_salida', marcas: { hoy_enviado: iso(ahora) } });
        return mensaje(L, '/hoy', k, { hoy_enviado: iso(ahora) }, { redactar: c.redactar, flujo: 'W4', valores: valoresPlan(L) })
          || base(L, { accion: 'marcar', motivo: 'hoy_sin_texto', marcas: { hoy_enviado: iso(ahora) } });
      }
    }
    if (ahora < enc) return base(L, { motivo: 'aun_no' });
    // 2 · /checkpoint (encuesta nativa) a la hora del encuentro
    if (!f.checkpoint_enviado) {
      const cp = mensaje(L, '/checkpoint', k, { checkpoint_enviado: iso(ahora) }, {});
      if (!cp) return error(L, 'checkpoint_sin_texto', '/checkpoint no se pudo armar');
      // v0.5 · vuelta 72 (dec. José 8/12, opción a): el aviso del salto ya no sale suelto después de /confirmado; va justo antes de
      // «¿Ya llegaron?», como texto de la misma salida (SW · Enviar manda el texto y después la encuesta)
      if (c.recorrido && cp.accion === 'enviar' && f.salto_enviado) cp.texto = [CIERRE.TEXTO_SALTO, cp.texto].filter(Boolean).join('\n');
      return cp;
    }
    if (f.llegaron_enviado) return base(L, { motivo: 'ya_llegaron' });
    // 3 · conteo de la encuesta: «Ya llegué» frente a quienes siguen en el plan (n_invitados − «No voy a poder»)
    const cc = contarEncuesta(x.encuestas, x.entradas, L.plan_id, '/checkpoint');
    const total = Number(L.p.n_invitados) || 0, llego = cuenta(cc, 0), camino = cuenta(cc, 1), noVa = cuenta(cc, 2);
    const esperados = Math.max(0, total - noVa);
    const conteo = { llegaron: llego, en_camino: camino, no_van: noVa, esperados, fuente: cc.fuente };
    if (esperados > 0 && llego >= esperados) return Object.assign(mensaje(L, '/todos', k, { llegaron_enviado: iso(ahora), w4_fin: iso(ahora) },
      { redactar: c.redactar, flujo: 'W4' }), { conteo });
    const tCp = ts(cc.t_envio) || ts(f.checkpoint_enviado) || enc;
    if (!f.aviso_llegada_enviado && ahora >= tCp + c.no_llega_min * M)
      return base(L, { accion: 'avisar', codigo: 'faltan_por_llegar', conteo, marcas: { aviso_llegada_enviado: iso(ahora) },
        motivo: 'Llegada: ' + llego + ' de ' + esperados + ' marcaron «Ya llegué» (' + camino + ' en camino, ' + noVa + ' no van). ' +
          '/no_llega va por una persona (d4): pregunta por privado desde el teléfono de Sintonía, sin nombres en el grupo' });
    return base(L, { motivo: 'esperando_llegadas', conteo });
  }

  // ── W5 · /en_casa (encuesta nativa) → aviso si faltan → /retro ──
  function momentoCasa(enc, c) {
    if (c && c.recorrido) return enc + c.recorrido_casa_min * M;   // v0.4 · rec: sin pasar al día siguiente de noche
    const d = pared(enc);
    if (d.getUTCHours() >= c.noche_desde) return aCali(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, c.casa_manana_h);
    return enc + c.casa_h * H;
  }
  function enCasa(x) {
    const c = cfgDe(x.cfg, x.fila), L = leer(x), pre = comunes(L);
    if (pre) return pre;
    if (String(L.p.estado || '').toLowerCase() !== 'cerrado') return base(L, { motivo: 'no_cerrado' });
    if (!L.enc) return error(L, 'sin_hora_encuentro', 'W5 no encuentra la hora del encuentro');
    const f = L.f, ahora = L.ahora, k = ctx(L, 'cerrado');
    let tCasa = momentoCasa(L.enc, c);
    // v0.5 · vuelta 72 (8/12): en el recorrido, «¿Ya en casa?» espera a «¿Ya llegaron?». Con el reloj atrasado salían al revés
    if (c.recorrido && !f.en_casa_enviado) {
      if (!f.checkpoint_enviado) return base(L, { motivo: 'esperando_checkpoint', t_casa: iso(tCasa) });
      tCasa = Math.max(tCasa, ts(f.checkpoint_enviado) + c.recorrido_casa_tras_cp_min * M);
    }
    if (ahora < tCasa) return base(L, { motivo: 'aun_no', t_casa: iso(tCasa) });
    // v0.3 (6/12, PdC-1, n = 1): con el reloj apagado y vuelto a prender, un plan del 5/12 recibió «¿Ya en casa?» 19 h tarde.
    // Fuera de la ventana no se pregunta al grupo: el piso de seguridad pasa a una persona, una sola vez
    if (!f.en_casa_enviado && ahora > tCasa + c.casa_ventana_h * H) {
      return base(L, { accion: 'avisar', codigo: 'en_casa_tarde', marcas: { en_casa_enviado: iso(ahora), aviso_casa_enviado: iso(ahora) },
        motivo: 'En casa: /en_casa no salió a su hora (' + iso(tCasa) + ') y ya pasaron más de ' + c.casa_ventana_h + ' h. No se mandó al grupo: '
          + 'revisa con quien organiza si todos llegaron bien' });
    }
    // 1 · /en_casa al grupo (d4: sale sola, como encuesta)
    if (!f.en_casa_enviado) {
      const mc = mensaje(L, '/en_casa', k, { en_casa_enviado: iso(ahora) }, {});
      if (mc && mc.accion === 'enviar' && mc.encuesta) { const q = JSON.parse(mc.encuesta); q.q = PREGUNTA_CASA; mc.encuesta = JSON.stringify(q); }
      return mc || error(L, 'en_casa_sin_texto', '/en_casa no se pudo armar');
    }
    const tEnv = ts(f.en_casa_enviado);
    // 2 · /retro: el aviso al grupo promete enlaces por privado; mientras no existan (n8n.N18) lo hace una persona
    if (!f.retro_enviado && ahora >= tEnv + c.retro_tras_min * M) {
      const marcas = { retro_enviado: iso(ahora) };
      if (!c.retro_al_grupo) return base(L, { accion: 'avisar', codigo: 'retro_por_persona', marcas,
        motivo: 'Toca /retro: el aviso al grupo y los enlaces personales (retro.html con pid y plan_id) los manda una persona desde la consola, como en E1. '
          + 'Con retro_al_grupo = true (y SW · Enviar a una persona encendido), el motor manda los dos (n8n.N18)' });
      const mr = mensaje(L, '/retro', k, marcas, { evento_msg: 'msg_retro', redactar: c.redactar, flujo: 'W5' });
      return mr ? Object.assign(mr, { retro_personal: true }) : error(L, 'retro_sin_texto', '/retro no se pudo armar');
    }
    // 3 · piso de seguridad: si a las 2 h faltan «Ya en casa», una persona pregunta (conteos, nunca nombres)
    if (!f.aviso_casa_enviado && ahora >= tEnv + c.casa_revisar_min * M) {
      const cc = contarEncuesta(x.encuestas, x.entradas, L.plan_id, '/en_casa');
      const cp = contarEncuesta(x.encuestas, x.entradas, L.plan_id, '/checkpoint');
      const llegaron = cuenta(cp, 0), total = Number(L.p.n_invitados) || 0;
      const esperados = llegaron > 0 ? llegaron : Math.max(0, total - cuenta(cp, 2));
      const casa = cuenta(cc, 0), todavia = cuenta(cc, 1);
      const conteo = { en_casa: casa, todavia_no: todavia, esperados, fuente: cc.fuente };
      const marcas = { aviso_casa_enviado: iso(ahora) };
      if (esperados > 0 && casa >= esperados) return base(L, { accion: 'marcar', motivo: 'todos_en_casa', conteo, marcas });
      return base(L, { accion: 'avisar', codigo: 'faltan_en_casa', conteo, marcas,
        motivo: 'En casa: ' + casa + ' de ' + esperados + ' marcaron «Ya en casa» (' + todavia + ' «Todavía no»). ' +
          'Una persona pregunta por privado desde el teléfono de Sintonía (piso de seguridad); 123 ante una emergencia' });
    }
    return base(L, { motivo: 'esperando' });
  }

  // ── B2 · n8n.N18: enlaces personales de /retro por SW · Enviar a una persona (backend 2.11.0, view=motor) ──
  // Mismo texto que la consola (txtPulso con el enlace retro.html?pid&plan_id). El nombre no lo ve n8n: va @@NOMBRE@@ y lo pone
  // el relay (d-acep.3). Solo a quien sigue activo en el grupo y todavía no respondió (retro_pids). Uno por persona, con req_id.
  function retroPersonal(x) {
    x = x || {};
    const m = typeof x.motor === 'string' ? parse(x.motor, {}) : (x.motor && typeof x.motor.data === 'string' ? parse(x.motor.data, {}) : x.motor || {});
    const pl = ((m && m.planes) || []).find((p) => String(p.plan_id) === String(x.plan_id));
    if (!pl) return { ok: false, error: 'plan_no_en_view_motor', personas: [] };
    const g = ((m && m.grupos) || []).find((y) => String(y.grupo_id) === String(pl.grupo_id));
    if (!g) return { ok: false, error: 'grupo_no_en_view_motor', personas: [] };
    const ya = new Set((pl.retro_pids || []).map(String));
    const personas = (g.miembros || []).filter((y) => y && /^p_[0-9a-z]{10}$/.test(String(y.pid)) && !ya.has(String(y.pid))).map((y) => {
      const r = SINTONIA.texto('/retro', { plan: Object.assign({}, pl, { estado: 'cerrado' }), grupo: { grupo_id: g.grupo_id, miembros: (g.miembros || []).map((z) => ({ pid: z.pid, nombre: '@@NOMBRE@@' })) }, persona_pid: y.pid });
      const texto = r && r.txts && r.txts[0] ? r.txts[0] : '';
      return { pid: y.pid, texto, paso: '/retro', plan_id: pl.plan_id, req_id: SINTONIA.reqId(pl.plan_id, 'retro_' + y.pid, pl.ronda || 1) };
    }).filter((y) => y.texto && !SINTONIA.tieneCorchetes({ txts: [y.texto] }));
    return { ok: true, personas, ya_respondieron: ya.size };
  }

  return { recordatorio, diaDelPlan, enCasa, contarEncuesta, momentoCasa, tEnc, txtCali, retroPersonal, DEF, PREGUNTA_CASA, version: '0.6' };
})();
if (typeof module !== 'undefined') module.exports = CONTINUIDAD;
