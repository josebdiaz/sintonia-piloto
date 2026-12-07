// Sintonía · E1.5 · W3: cierre automático de ronda y salida (v0.5, 6/12/2026: salto del recorrido acelerado, rec, pendiente 72; v0.4, 6/12/2026; v0.3, 6/12/2026; v0.2, 3/12/2026; v0.1, 28/11/2026).
// v0.4 (6/12, hallazgo de la PdC-2, carrera de la ronda 2): W1 guarda `t_publicado` y la ronda nueva ANTES de mandar la encuesta.
//   En ese hueco W3 contaba la encuesta de la ronda anterior (sus «Ninguna») y escalaba `ninguna_sin_rondas`. Ahora solo cuentan
//   las encuestas enviadas desde `t_publicado` (con 30 s de tolerancia); si hay encuestas viejas y ninguna nueva, W3 espera
//   (`encuesta_pendiente`) y, pasada la gracia (`gracia_encuesta_min`, 30 min), escala una vez (`encuesta_no_registrada`).
// v0.3 (6/12, hallazgo de la PdC-2): la ronda de votación sale de `ronda_votacion` (e15_planes.ronda_publicada, la que publicó W1),
//   no de `plan.ronda` del backend, que es el número del plan dentro del grupo (plan 1, plan 2 de continuidad…). Con plan.ronda,
//   el plan 2 de un parche leía «ronda 2» y con «Ninguna me sirve» escalaba (`ninguna_sin_rondas`) en vez de abrir la ronda 2.
// v0.2 (3/12, pendiente 69, dec. equipo 3/12): el desempate tiene plazo propio (`plazo_desempate_min`, 2 h por defecto) contado
//   desde que salió la encuesta `/empate`, y cada mensaje al grupo lleva `req_envio` fijo (plan, ronda, paso, orden) para que
//   un reintento no lo mande dos veces (n8n.N20; el relay responde 409 al mismo req_id).
// Cuenta los votos de `e15_entrada` (encuesta nativa y texto, sin pasar por `votar` del backend),
// decide la ronda (empate → /empate; ninguna → ronda 2 con `reabrir_opciones`; ganadora → `cerrar_plan`
// con los conteos completos en `decision`) y arma los mensajes de la consola 2.16.0 (/empate, /confirmado, /salida).
// Se pega en los nodos Code de W3 DESPUÉS de `snippets/sintonia-e1.js` (usa `SINTONIA`) y se prueba con
// `node n8n/motor/prueba-cierre.js`. Sin claves, nombres ni números: los datos entran por los argumentos.
const CIERRE = (() => {
  const DATO = /\d|https?:\/\/|\b(Dónde|Cuándo|Salida|Aprox|Mapa|Cómo llegar|Privacidad)\b/;
  const EMOJI_FIN = /\s*\p{Extended_Pictographic}[\p{Extended_Pictographic}\u200d\ufe0f\u{1F3FB}-\u{1F3FF}]*\s*$/u;

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function bloque(t, valores) {
    valores = valores || [];
    return String(t || '').split('\n').flatMap((l) => l.split(/(?<=[.!?])\s+(?=[¡¿\p{Lu}])/u))
      .map((x) => x.replace(EMOJI_FIN, '').trim()).filter((x) => x && (DATO.test(x) || valores.some((v) => v && x.includes(v))));
  }

  function parseJson(v, def) {
    if (v === undefined || v === null || v === '') return def;
    if (typeof v !== 'string') return v;
    try { return JSON.parse(v); } catch (e) { return def; }
  }

  function normalizarPlan(r) {
    let d = r || {};
    if (typeof d.data === 'string') {
      try { d = JSON.parse(d.data); } catch (e) { return { ok: false, error: 'respuesta_no_json', plan: {} }; }
    }
    if (typeof d === 'string') {
      try { d = JSON.parse(d); } catch (e) { return { ok: false, error: 'respuesta_no_json', plan: {} }; }
    }
    const p = d.plan || d.data || d || {};
    const ops = Array.isArray(p.opciones) ? p.opciones : parseJson(p.opciones_json, []);
    return {
      ok: d.ok === true,
      error: d.ok === true ? '' : String(d.error || d.code || 'view_plan_fallido'),
      plan: Object.assign({}, p, { opciones: Array.isArray(ops) ? ops.slice(0, 3) : [] })
    };
  }

  function ts(v) {
    if (!v) return 0;
    const t = Date.parse(String(v));
    return Number.isFinite(t) ? t : 0;
  }

  /**
   * Encuentra la encuesta activa para opciones (`/empate` más reciente si existe, si no `/encuesta` más reciente)
   * y la encuesta de fechas (`/dia` más reciente) entre las filas de `e15_encuestas` del plan.
   */
  function seleccionarEncuestas(encuestas, planId, desdeMs, tolMs) {
    const todas = (Array.isArray(encuestas) ? encuestas : [])
      .filter((e) => e && (!planId || String(e.plan_id || '') === String(planId)))
      .sort((a, b) => ts(a.t_envio || a.createdAt) - ts(b.t_envio || b.createdAt));
    // v0.4: solo las de la ronda vigente (enviadas desde t_publicado); las de rondas anteriores no cuentan
    const corte = desdeMs > 0 ? desdeMs - (Number.isFinite(tolMs) ? tolMs : 30000) : 0;
    const delPlan = corte ? todas.filter((e) => ts(e.t_envio || e.createdAt) >= corte) : todas;
    const previas = todas.length - delPlan.length;
    const empates = delPlan.filter((e) => String(e.paso || '') === '/empate');
    const principales = delPlan.filter((e) => String(e.paso || '') === '/encuesta');
    const dias = delPlan.filter((e) => String(e.paso || '') === '/dia');
    const encuestaOpciones = empates.length ? empates[empates.length - 1] : (principales[principales.length - 1] || null);
    return {
      encuesta: encuestaOpciones,
      es_desempate: empates.length > 0,
      n_empates: empates.length,
      encuesta_dia: dias.length ? dias[dias.length - 1] : null,
      // v0.4: hay encuestas de rondas anteriores y todavía ninguna de esta (W1 la está mandando)
      pendiente: !encuestaOpciones && previas > 0 && todas.some((e) => ['/encuesta', '/empate'].includes(String(e.paso || '')))
    };
  }

  // Mapea una etiqueta de encuesta a índice 0..2, 'cualquiera', 'ninguna' o null.
  function clasificarEtiqueta(etiqueta, opcionesPlan) {
    const n = norm(etiqueta);
    if (!n) return null;
    if (/cualquiera|todas/.test(n)) return 'cualquiera';
    if (/ninguna/.test(n)) return 'ninguna';
    for (let k = 0; k < opcionesPlan.length; k++) {
      const o = opcionesPlan[k] || {};
      const corto = norm(SINTONIA.corto(o.titulo || ''));
      const full = norm(o.titulo || '');
      if ((corto && n === corto) || (full && n === full) || (corto && n.includes(corto))) return k;
    }
    const m = n.match(/^(?:opcion\s*)?([123])$/);
    if (m) {
      const idx = Number(m[1]) - 1;
      if (idx >= 0 && idx < opcionesPlan.length) return idx;
    }
    return null;
  }

  /**
   * Cuenta los votos de `e15_entrada` para la encuesta activa y votos de texto del plan.
   * No envía votos a `votar` del backend: produce el objeto `decision` completo para `cerrar_plan` / `reabrir_opciones`.
   *
   * @param {object} x  { plan_id, opciones, n_invitados, t_publicado?, encuestas?, entradas? }
   * @returns {{ votaron, total, votos, cualquiera, ninguna, es_desempate, n_empates, encuesta_id, fuente, fecha_ganadora, conteo_fechas }}
   */
  function contarVotos(x) {
    x = x || {};
    const ops = Array.isArray(x.opciones) ? x.opciones.slice(0, 3) : [];
    const nOps = ops.length || 3;
    const total = Number(x.n_invitados) > 0 ? Number(x.n_invitados) : 0;
    const sel = seleccionarEncuestas(x.encuestas, x.plan_id, ts(x.t_publicado), x.tolerancia_ms);
    const enc = sel.encuesta;
    const encId = enc ? String(enc.encuesta_id || '') : '';
    const desde = Math.max(ts(x.t_publicado), enc ? ts(enc.t_envio) : 0);

    const filas = (Array.isArray(x.entradas) ? x.entradas : [])
      .slice()
      .sort((a, b) => ts(a.hora || a.createdAt) - ts(b.hora || b.createdAt));

    // 1. Votos de encuesta nativa (por votante seudonimizado: último voto reemplaza al anterior)
    const porVotante = {};   // votante -> { opciones: Set<number>, cualquiera: bool, ninguna: bool }
    let ultimoAgregado = null;
    let hayIndividual = false;

    for (const f of filas) {
      if (!f) continue;
      if (f.accion === 'voto_encuesta') {
        if (encId && String(f.encuesta_id || '') !== encId) continue;
        if (!encId && sel.encuesta_dia && String(f.encuesta_id || '') === String(sel.encuesta_dia.encuesta_id || '')) continue;
        const votante = String(f.votante || '').trim();
        const opts = parseJson(f.opciones, null);
        const agg = parseJson(f.conteos, null);
        if (votante && Array.isArray(opts)) {
          hayIndividual = true;
          const reg = { opciones: new Set(), cualquiera: false, ninguna: false };
          for (const et of opts) {
            const c = clasificarEtiqueta(et, ops);
            if (typeof c === 'number' && c >= 0 && c < nOps) reg.opciones.add(c);
            else if (c === 'cualquiera') reg.cualquiera = true;
            else if (c === 'ninguna') reg.ninguna = true;
          }
          if (reg.opciones.size || reg.cualquiera || reg.ninguna) porVotante[votante] = reg;
          else delete porVotante[votante];   // quitó todos sus votos
        } else if (Array.isArray(agg) && agg.length) {
          ultimoAgregado = { conteos: agg, n_votantes: Number(f.n_votantes) || 0 };
        }
      }
    }

    // 2. Votos por texto (`accion === 'voto'`) posteriores al inicio de la ronda/desempate
    let textoAnonimos = 0;
    const votosTextoExtra = Array(nOps).fill(0);
    let cqTextoExtra = 0;
    let ningTextoExtra = 0;

    for (const f of filas) {
      if (!f || f.accion !== 'voto') continue;
      const tFila = ts(f.hora || f.createdAt);
      if (desde && tFila && tFila < desde) continue;
      const votante = String(f.votante || '').trim();
      const veto = f.veto === true || String(f.veto || '').toLowerCase() === 'si';
      const opNum = f.opcion === '' || f.opcion === null || f.opcion === undefined ? NaN : Number(f.opcion);

      if (votante) {
        hayIndividual = true;
        const reg = { opciones: new Set(), cualquiera: false, ninguna: false };
        if (veto) reg.ninguna = true;
        else if (opNum === -1) reg.cualquiera = true;
        else if (Number.isInteger(opNum) && opNum >= 0 && opNum < nOps) reg.opciones.add(opNum);
        else continue;
        porVotante[votante] = reg;
      } else {
        if (veto) { ningTextoExtra++; textoAnonimos++; }
        else if (opNum === -1) { cqTextoExtra++; textoAnonimos++; }
        else if (Number.isInteger(opNum) && opNum >= 0 && opNum < nOps) { votosTextoExtra[opNum]++; textoAnonimos++; }
      }
    }

    const votos = Array(nOps).fill(0);
    let cualquiera = 0;
    let ninguna = 0;
    let votaron = 0;
    let fuente = 'sin_votos';

    if (hayIndividual) {
      const llaves = Object.keys(porVotante);
      votaron = llaves.length + textoAnonimos;
      for (const k of llaves) {
        const reg = porVotante[k];
        reg.opciones.forEach((idx) => { votos[idx]++; });
        if (reg.cualquiera) cualquiera++;
        if (reg.ninguna) ninguna++;
      }
      for (let i = 0; i < nOps; i++) votos[i] += votosTextoExtra[i];
      cualquiera += cqTextoExtra;
      ninguna += ningTextoExtra;
      fuente = encId ? (sel.es_desempate ? 'desempate' : 'encuesta_nativa') : 'texto';
    } else if (ultimoAgregado) {
      for (const item of ultimoAgregado.conteos) {
        const c = clasificarEtiqueta(item && item.opcion, ops);
        const n = Number(item && item.n) || 0;
        if (typeof c === 'number' && c >= 0 && c < nOps) votos[c] += n;
        else if (c === 'cualquiera') cualquiera += n;
        else if (c === 'ninguna') ninguna += n;
      }
      for (let i = 0; i < nOps; i++) votos[i] += votosTextoExtra[i];
      cualquiera += cqTextoExtra;
      ninguna += ningTextoExtra;
      votaron = (ultimoAgregado.n_votantes || Math.max(...votos, cualquiera, ninguna, 0)) + textoAnonimos;
      fuente = sel.es_desempate ? 'desempate_agregado' : 'encuesta_agregada';
    } else if (textoAnonimos > 0) {
      for (let i = 0; i < nOps; i++) votos[i] = votosTextoExtra[i];
      cualquiera = cqTextoExtra;
      ninguna = ningTextoExtra;
      votaron = textoAnonimos;
      fuente = 'texto';
    }

    // 3. Encuesta de día (`/dia`), si existe
    const diaRes = contarDia(sel.encuesta_dia, filas);

    return {
      votaron,
      total,
      votos,
      cualquiera,
      ninguna,
      es_desempate: sel.es_desempate,
      n_empates: sel.n_empates,
      encuesta_id: encId,
      encuesta_pendiente: sel.pendiente === true,   // v0.4
      t_desempate: sel.es_desempate && enc ? (ts(enc.t_envio) || ts(enc.createdAt)) : 0,   // v0.2: inicio del plazo del desempate
      fuente,
      fecha_ganadora: diaRes.ganadora,
      conteo_fechas: diaRes.conteos
    };
  }

  function contarDia(encDia, filas) {
    if (!encDia || !encDia.encuesta_id) return { ganadora: '', conteos: {} };
    const id = String(encDia.encuesta_id);
    const orden = parseJson(encDia.opciones, []);
    const porVotante = {};
    let ultimoAgg = null;
    for (const f of filas) {
      if (!f || f.accion !== 'voto_encuesta' || String(f.encuesta_id || '') !== id) continue;
      const votante = String(f.votante || '').trim();
      const opts = parseJson(f.opciones, null);
      const agg = parseJson(f.conteos, null);
      if (votante && Array.isArray(opts)) {
        if (opts.length) porVotante[votante] = opts;
        else delete porVotante[votante];
      } else if (Array.isArray(agg) && agg.length) {
        ultimoAgg = agg;
      }
    }
    const conteos = {};
    const llaves = Object.keys(porVotante);
    if (llaves.length) {
      for (const k of llaves) for (const et of porVotante[k]) conteos[et] = (conteos[et] || 0) + 1;
    } else if (ultimoAgg) {
      for (const item of ultimoAgg) if (item && item.opcion) conteos[String(item.opcion)] = Number(item.n) || 0;
    }
    const etiquetas = orden.length ? orden : Object.keys(conteos);
    let ganadora = '';
    let maxN = 0;
    for (const et of etiquetas) {
      const n = conteos[et] || 0;
      if (n > maxN) { maxN = n; ganadora = et; }   // empate de fechas: gana la primera (más cercana)
    }
    return { ganadora, conteos };
  }

  /**
   * Resuelve una etiqueta de `/dia` (ej. 'Sáb 6 dic') o fecha ISO ('2026-12-06') contra la lista de fechas del plan.
   */
  function resolverFechaIso(etiqueta, fechasPlan) {
    const s = String(etiqueta || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const lista = (Array.isArray(fechasPlan) ? fechasPlan : String(fechasPlan || '').split(/[,\s]+/))
      .map((f) => String(f).trim().replace(/\//g, '-'))
      .filter((f) => /^\d{4}-\d{2}-\d{2}$/.test(f));
    if (!lista.length) return '';
    if (!s) return lista[0];
    const nEt = norm(s);
    for (const iso of lista) {
      const p = iso.split('-').map(Number);
      const d = new Date(Date.UTC(p[0], p[1] - 1, p[2], 17, 0, 0));
      const dia = d.getUTCDate();
      if (nEt.includes(String(dia))) return iso;
    }
    return lista[0];
  }

  /**
   * Extrae 'HH:mm' (24 h) de textos como '19:00', '7:00 p. m.', '7:30 pm', '18:30'.
   */
  function aHora24(txt) {
    const s = String(txt || '').trim().toLowerCase();
    let m = s.match(/\b(\d{1,2}):(\d{2})\s*(a\.?\s*m\.?|p\.?\s*m\.?)?\b/);
    if (!m) return '';
    let h = Number(m[1]), mi = Number(m[2]);
    const ap = (m[3] || '').replace(/[\s.]/g, '');
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return '';
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
  }

  function sumarMinHora(hhmm, deltaMin) {
    const m = String(hhmm || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return '';
    let tot = (Number(m[1]) * 60 + Number(m[2]) + deltaMin) % 1440;
    if (tot < 0) tot += 1440;
    return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0');
  }

  /**
   * Calcula `hora_encuentro` ('YYYY-MM-DD HH:mm') y `hora_salida` ('HH:mm' o texto).
   */
  function resolverHorario(op, fechaHoraManual, fechaGanadora, fechasPlan) {
    const crudo = String(fechaHoraManual || '').trim();
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(crudo)) {
      const he = crudo.slice(0, 16).replace('T', ' ');
      const sal = (op && op.hora_salida) ? String(op.hora_salida).trim() : sumarMinHora(he.slice(11, 16), -60);
      return { hora_encuentro: he, hora_salida: sal };
    }
    const iso = resolverFechaIso(fechaGanadora, fechasPlan);
    if (!iso) return { hora_encuentro: '', hora_salida: String((op && op.hora_salida) || '').trim() };
    let hhmm = aHora24(op && (op.hora_encuentro || op.hora));
    const salRaw = String((op && op.hora_salida) || '').trim();
    if (!hhmm && salRaw) {
      const sal24 = aHora24(salRaw);
      if (sal24) hhmm = sumarMinHora(sal24, 60);   // consola: salida sugerida = encuentro - 1 h
    }
    if (!hhmm) return { hora_encuentro: '', hora_salida: salRaw };
    return { hora_encuentro: iso + ' ' + hhmm, hora_salida: salRaw || sumarMinHora(hhmm, -60) };
  }

  /**
   * Decide qué debe hacer W3 con un plan en votación (o cerrado por formulario).
   *
   * @param {object} x  {
   *   plan_id, grupo_id?, grupo_wa?, respuesta (de view=plan),
   *   encuestas?, entradas?, t_publicado?, fechas?,
   *   modo_entrada? ('reloj' | 'formulario'),
   *   resultado_manual? ('Confirmado' | 'Se cayó' | 'Automático'),
   *   opcion_ganadora_manual? (1..3), fecha_hora_encuentro?, hora_salida_manual?, causa_caida?,
   *   ahora_iso?, plazo_min? (minutos para cerrar por reloj sin todos los votos; default 1440 = 24 h),
   *   plazo_desempate_min? (v0.2: minutos del desempate desde que salió `/empate`; default 120 = 2 h),
   *   max_rondas? (default 2), redactar? (bool), ronda_votacion? (v0.3: e15_planes.ronda_publicada; default 1),
   *   gracia_encuesta_min? (v0.4: minutos que se espera la encuesta de la ronda nueva; default 30)
   * }
   */
  function decidir(x) {
    x = x || {};
    const np = normalizarPlan(x.respuesta);
    const base = {
      accion: 'error', codigo: '', motivo: '',
      plan_id: String(x.plan_id || ''), grupo_wa: String(x.grupo_wa || ''),
      elegida: null, hora_encuentro: '', hora_salida: '', causa_caida: String(x.causa_caida || 'otro'),
      decision: null, req_id: '', mensajes: [], evento: null,
      texto_salida: '', t_aviso_salida: '', n_votos: 0, n_invitados: 0
    };

    if (!np.ok) {
      return Object.assign(base, {
        codigo: np.error,
        motivo: 'Cierre: no se pudo leer el plan (view=plan). No se envió nada al grupo. Usa «Pasar al mago» en la consola'
      });
    }

    const p = np.plan;
    const estado = String(p.estado || '').toLowerCase();
    const ops = p.opciones || [];
    const nInv = Number(p.n_invitados) || 0;
    const ronda = Math.max(1, Number(x.ronda_votacion) || 1);   // v0.3: nunca p.ronda (número del plan en el grupo)
    const maxRondas = Number(x.max_rondas) || 2;

    if (estado === 'caido') return Object.assign(base, { accion: 'omitir', codigo: 'plan_ya_caido', n_invitados: nInv });
    if (estado === 'cerrado') return Object.assign(base, { accion: 'omitir', codigo: 'plan_ya_cerrado', n_invitados: nInv });

    // Caso manual: marcado como «Se cayó» desde el formulario
    const resManual = norm(x.resultado_manual);
    if (resManual.includes('cay')) {
      return Object.assign(base, {
        accion: 'caido',
        n_invitados: nInv,
        req_id: SINTONIA.reqId(x.plan_id, 'cerrar_caido', ronda)
      });
    }

    if (estado !== 'votando') {
      return Object.assign(base, {
        accion: 'omitir',
        codigo: 'estado_' + (estado || 'desconocido'),
        n_invitados: nInv
      });
    }

    // Contar votos desde e15_entrada (nunca desde `votar` del backend)
    const c = contarVotos({
      plan_id: x.plan_id,
      opciones: ops,
      n_invitados: nInv,
      t_publicado: x.t_publicado,
      encuestas: x.encuestas,
      entradas: x.entradas
    });

    const decision = {
      votaron: c.votaron,
      total: c.total || nInv,
      votos: c.votos.slice(0, ops.length || 3),
      cualquiera: c.cualquiera,
      ninguna: c.ninguna,
      nota: 'e15 · ' + c.fuente
    };

    base.decision = decision;
    base.n_votos = c.votaron;
    base.n_invitados = decision.total;

    // Caso manual con opción explícita (1–3) desde el formulario temporal
    const idxManual = x.opcion_ganadora_manual !== undefined && x.opcion_ganadora_manual !== '' ? (Number(x.opcion_ganadora_manual) - 1) : NaN;
    if (x.modo_entrada === 'formulario' && Number.isInteger(idxManual) && idxManual >= 0 && idxManual < ops.length) {
      return armarConfirmacion(base, p, ops, idxManual, x, c, decision, ronda);
    }

    // v0.4 (carrera de la ronda 2): la encuesta de esta ronda todavía no está en e15_encuestas → no contar la de la ronda anterior
    if (c.encuesta_pendiente) {
      const ahoraP = x.ahora_iso ? ts(x.ahora_iso) : Date.now();
      const gracia = (x.gracia_encuesta_min !== undefined && x.gracia_encuesta_min !== '' ? Number(x.gracia_encuesta_min) : 30) * 60000;
      const tPub = ts(x.t_publicado);
      if (!tPub || ahoraP - tPub < gracia) return Object.assign(base, { accion: 'esperar', codigo: 'encuesta_pendiente' });
      return Object.assign(base, {
        accion: 'error',
        codigo: 'encuesta_no_registrada',
        motivo: 'Cierre: la ronda ' + ronda + ' se publicó hace ' + Math.round((ahoraP - tPub) / 60000) + ' min y su encuesta no está en e15_encuestas. No se envió nada al grupo. Revisa W1 o usa «Pasar al mago» en la consola'
      });
    }

    // En modo reloj, verificar si ya votaron todos o venció el plazo
    if (x.modo_entrada !== 'formulario') {
      const todosVotaron = decision.total > 0 && c.votaron >= decision.total;
      const ahoraMs = x.ahora_iso ? ts(x.ahora_iso) : Date.now();
      // v0.2 (pendiente 69): en el desempate el plazo es propio y cuenta desde que salió /empate, no desde la encuesta original
      const desempate = c.es_desempate && c.t_desempate > 0;
      const desdeMs = desempate ? c.t_desempate : ts(x.t_publicado);
      const plazoMin = desempate
        ? (x.plazo_desempate_min !== undefined && x.plazo_desempate_min !== '' ? Number(x.plazo_desempate_min) : 120)   // 2 h por defecto (dec. equipo 3/12)
        : (x.plazo_min !== undefined ? Number(x.plazo_min) : 1440);   // 24 h por defecto
      const vencio = desdeMs > 0 && plazoMin > 0 && (ahoraMs - desdeMs) >= plazoMin * 60000;
      base.plazo = { desde: desdeMs ? new Date(desdeMs).toISOString() : '', minutos: plazoMin, desempate };
      if (!todosVotaron && !vencio) {
        return Object.assign(base, { accion: 'esperar', codigo: desempate ? 'faltan_votos_desempate' : 'faltan_votos' });
      }
    }

    // Sin votos al vencer el plazo o al cerrar
    if (c.votaron === 0) {
      return Object.assign(base, {
        accion: 'error',
        codigo: 'sin_votos',
        motivo: (c.es_desempate ? 'Cierre: venció el plazo del desempate' : 'Cierre: venció el plazo') + ' sin votos registrados en e15_entrada. No se envió nada al grupo. Usa «Pasar al mago» en la consola'
      });
    }

    // Calcular puntajes efectivos (igual que consola 2.16.0: votos[k] + cualquiera)
    const efectivos = c.votos.map((v) => v + c.cualquiera);
    const tope = Math.max.apply(null, efectivos.concat([0]));

    // 1. Ninguna → ronda 2 (reabrir_opciones)
    if (c.ninguna > tope || (c.ninguna > 0 && tope === 0)) {
      if (ronda < maxRondas) {
        return Object.assign(base, {
          accion: 'ronda_2',
          codigo: 'ninguna_ronda_2',
          req_id: SINTONIA.reqId(x.plan_id, 'reabrir', ronda),
          motivo: 'Ninguna opción sirvió en ronda ' + ronda + '; el plan vuelve a borrador para ronda ' + (ronda + 1)
        });
      }
      return Object.assign(base, {
        accion: 'error',
        codigo: 'ninguna_sin_rondas',
        motivo: 'Ninguna opción sirvió y ya se completaron ' + ronda + ' rondas. No se envió nada al grupo. Usa «Pasar al mago» en la consola'
      });
    }

    // 2. Empate → /empate (una sola vez por ronda; si ya hubo desempate, escala al revisor)
    const empatadasIdx = [];
    for (let k = 0; k < efectivos.length; k++) if (efectivos[k] === tope && tope > 0) empatadasIdx.push(k);

    if (empatadasIdx.length > 1) {
      if (c.es_desempate) {
        return Object.assign(base, {
          accion: 'error',
          codigo: 'empate_persistente',
          motivo: 'Volvió a quedar empate tras el desempate. No se envió nada al grupo. Usa «Pasar al mago» en la consola'
        });
      }
      const grupo = { grupo_id: x.grupo_id || p.grupo_id || 'G', disponibilidad: '', miembros: [] };
      const planCtx = { plan_id: x.plan_id, grupo_id: grupo.grupo_id, estado: 'votando', opciones: ops };
      const conteos = { dv0: c.votos[0] || 0, dv1: c.votos[1] || 0, dv2: c.votos[2] || 0, dvc: c.cualquiera, dvp: c.votaron };
      const t = SINTONIA.texto('/empate', { plan: planCtx, grupo, conteos });
      if (!t || SINTONIA.tieneCorchetes(t)) {
        return Object.assign(base, {
          accion: 'error',
          codigo: 'empate_texto_invalido',
          motivo: 'No se pudo armar /empate sin corchetes. Usa «Pasar al mago» en la consola'
        });
      }
      const texto = (t.txts || []).join('\n');
      const encuesta = t.poll ? JSON.stringify(t.poll) : '';
      return Object.assign(base, {
        accion: 'empate',
        codigo: 'empate_ronda_' + ronda,
        mensajes: [{
          paso: '/empate',
          texto,
          encuesta,
          evento_msg: '',
          req_envio: SINTONIA.reqId(x.plan_id, 'envio', ronda, 'empate'),
          redactar: x.redactar && texto ? {
            tipo: '/empate', a_quien: 'grupo', carril: 'datos', momento: 'Empate · encuesta solo con las empatadas',
            describe: 'aviso corto antes de la encuesta de desempate', bloque_json: JSON.stringify(bloque(texto, [])),
            plantilla: texto, plan_id: x.plan_id, flujo: 'W3', req_id: SINTONIA.reqId(x.plan_id, 'redactar', 'empate_' + ronda)
          } : null
        }]
      });
    }

    // 3. Ganadora única → cerrar_plan + /confirmado + /salida
    const elegida = empatadasIdx[0];
    if (elegida === undefined || !ops[elegida]) {
      return Object.assign(base, {
        accion: 'error',
        codigo: 'sin_ganadora',
        motivo: 'Cierre: no se pudo determinar opción ganadora. Usa «Pasar al mago» en la consola'
      });
    }

    return armarConfirmacion(base, p, ops, elegida, x, c, decision, ronda);
  }

  function armarConfirmacion(base, p, ops, elegida, x, c, decision, ronda) {
    let op = ops[elegida];
    // ola.D5 (29/11): /horario cuando el parche no se pone de acuerdo en la hora (horario.js). Solo por reloj y sin hora manual;
    // sin view=motor (x.motor) todo sigue como antes.
    if (x.modo_entrada !== 'formulario' && !x.fecha_hora_encuentro && x.motor) {
      const HR = typeof HORARIO !== 'undefined' ? HORARIO : require('./horario.js');
      const h = HR.decidir({ motor: x.motor, plan_id: x.plan_id, hora_plan: aHora24(op && (op.hora_encuentro || op.hora)) || '', encuestas: x.encuestas,
        entradas: x.entradas, total: decision.total, ahora_iso: x.ahora_iso, plazo_min: x.plazo_horario_min, t_recordatorio: x.t_recordatorio_horario,
        senales: x.senales, senales_desde: x.t_publicado });
      base.horario = { estado: h.estado, motivo: h.motivo || '' };
      if (h.estado === 'enviar' || h.estado === 'recordar')
        return Object.assign(base, { accion: 'horario', codigo: 'horario_' + h.estado, mensajes: [Object.assign({ evento_msg: '', redactar: null }, h.mensaje, { req_envio: SINTONIA.reqId(x.plan_id, 'envio', ronda, String(h.mensaje && h.mensaje.paso || 'horario').slice(1)) })] });
      if (h.estado === 'esperar') return Object.assign(base, { accion: 'esperar', codigo: 'faltan_votos_horario' });
      if (h.estado === 'escalar') return Object.assign(base, { accion: 'error', codigo: 'horario_sin_votos', motivo: h.motivo });
      if ((h.estado === 'cerrar' || h.estado === 'fijo') && h.hora24) op = Object.assign({}, op, { hora_encuentro: h.hora24, hora: h.hora24, hora_salida: '' });
    }
    const horario = resolverHorario(op, x.fecha_hora_encuentro, c.fecha_ganadora, x.fechas);
    if (x.hora_salida_manual) horario.hora_salida = String(x.hora_salida_manual).trim();
    if (!horario.hora_encuentro) {
      return Object.assign(base, {
        accion: 'error',
        codigo: 'falta_hora_encuentro',
        motivo: 'Cierre: falta la fecha/hora de encuentro para cerrar_plan (YYYY-MM-DD HH:mm). No se envió nada al grupo. Usa «Pasar al mago» en la consola'
      });
    }

    const opConSalida = Object.assign({}, op, { hora_salida: horario.hora_salida || op.hora_salida || '' });
    const opsCerradas = ops.map((o, k) => (k === elegida ? opConSalida : o));   // con /horario, la opción lleva la hora elegida
    const grupo = { grupo_id: x.grupo_id || p.grupo_id || 'G', disponibilidad: '', miembros: [] };
    const planCerrado = {
      plan_id: x.plan_id,
      grupo_id: grupo.grupo_id,
      estado: 'cerrado',
      opciones: opsCerradas,
      elegida,
      hora_encuentro: horario.hora_encuentro,
      t_cerrado: x.ahora_iso || new Date().toISOString()
    };

    const tConf = SINTONIA.texto('/confirmado', { plan: planCerrado, grupo });
    if (!tConf || !tConf.txts || !tConf.txts.length || SINTONIA.tieneCorchetes(tConf)) {
      return Object.assign(base, {
        accion: 'error',
        codigo: 'corchetes_confirmado',
        motivo: 'Cierre: /confirmado quedó con datos faltantes ([corchetes]). No se envió nada al grupo. Usa «Pasar al mago» en la consola'
      });
    }

    const tSal = SINTONIA.texto('/salida', { plan: planCerrado, grupo });
    const textoSalida = tSal && tSal.txts && !SINTONIA.tieneCorchetes(tSal) ? tSal.txts.join('\n') : '';
    const tEv = SINTONIA.texto('/evento', { plan: planCerrado, grupo });

    const valores = [op.titulo].concat((op.paradas || []).map((s) => s.nombre));
    const mensajes = tConf.txts.map((txt, idx) => ({
      paso: '/confirmado',
      texto: txt,
      encuesta: '',
      evento_msg: idx === 0 ? 'msg_confirmado' : '',
      req_envio: SINTONIA.reqId(x.plan_id, 'envio', ronda, 'confirmado', idx + 1),
      redactar: x.redactar ? {
        tipo: '/confirmado', a_quien: 'grupo', carril: 'datos',
        momento: 'Plan cerrado · mensaje ' + (idx + 1) + ' de ' + tConf.txts.length,
        describe: 'los datos del plan confirmado, sin los valores',
        bloque_json: JSON.stringify(bloque(txt, valores)),
        plantilla: txt, plan_id: x.plan_id, flujo: 'W3',
        req_id: SINTONIA.reqId(x.plan_id, 'redactar', 'confirmado_' + (idx + 1))
      } : null
    }));

    // Hora del aviso /salida: 2 h antes del encuentro (Cali UTC-5), respetando plazo de confirmación (n8n.N13)
    const encMs = Date.parse(horario.hora_encuentro.replace(' ', 'T') + '-05:00');
    const ahoraMs = x.ahora_iso ? ts(x.ahora_iso) : Date.now();
    let avisoMs = encMs - 2 * 3600e3;
    const plazoObj = SINTONIA.plazo(planCerrado);
    if (plazoObj && plazoObj.iso) {
      const plazoMs = ts(plazoObj.iso);
      if (avisoMs < plazoMs) avisoMs = plazoMs;
    }
    if (!Number.isFinite(avisoMs) || avisoMs < ahoraMs) avisoMs = ahoraMs + 5000;

    return Object.assign(base, {
      accion: 'confirmar',
      elegida,
      hora_encuentro: horario.hora_encuentro,
      hora_salida: horario.hora_salida,
      decision,
      req_id: SINTONIA.reqId(x.plan_id, 'cerrar_plan', ronda),
      mensajes,
      evento: tEv && tEv.evento ? tEv.evento : null,
      texto_salida: textoSalida,
      req_envio_salida: SINTONIA.reqId(x.plan_id, 'envio', ronda, 'salida'),
      t_aviso_salida: new Date(avisoMs).toISOString()
    });
  }

  // ── rec · pendiente 72 (6/12): recorrido acelerado con testers (n8n/PRUEBA-recorrido.md §5) ──
  // Después de /confirmado, para un grupo de `recorrido_grupos` y solo con modo = prueba en el backend: guarda la hora acordada en
  // `hora_encuentro_real`, mueve `hora_encuentro` al salto + recorrido_min, marca `relojes = cortos` y `recorrido = si`, y deja listo
  // el mensaje del salto (plantilla fija, sin texto libre de Gemini). Una sola vez por plan. W3 no espera /salida en ese caso.
  const TEXTO_SALTO = '⏩ Como esto es una prueba, adelantamos el reloj: hoy es el día del plan.';
  function salto(x) {
    x = x || {};
    const codigos = (v) => String(v || '').toLowerCase().split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
    const fila = x.fila || {};
    const no = (motivo, extra) => Object.assign({ accion: 'seguir', motivo }, extra || {});
    const lista = codigos(x.lista);
    if (!lista.length) return no('lista_vacia');   // por defecto: nada cambia
    let m = x.motor;
    if (m && typeof m.data === 'string') { try { m = JSON.parse(m.data); } catch (e) { m = {}; } }
    else if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = {}; } }
    const pm = ((m && m.planes) || []).find((y) => String(y.plan_id) === String(x.plan_id));
    const g = String(x.grupo_id || (pm && pm.grupo_id) || '').toLowerCase();
    if (!g || !lista.includes(g)) return no('no_en_lista');
    if (String(fila.recorrido || '') === 'si' || fila.salto_enviado) return no('ya_salto');
    const gr = ((m && m.grupos) || []).find((y) => String(y.grupo_id || '').toLowerCase() === g);
    const modo = gr ? String(gr.modo || '').toLowerCase() : '';
    if (modo !== 'prueba') return no('modo_no_prueba', { accion: 'avisar', codigo: 'recorrido_no_prueba',
      motivo: 'W3: el grupo está en recorrido_grupos pero el backend no lo tiene en modo prueba (' + (modo || 'sin dato') + '). No se adelantó el reloj: el plan sigue normal' });
    const min = Math.max(1, Number(x.recorrido_min) || 3);
    const ahora = x.ahora_iso ? ts(x.ahora_iso) : Date.now();
    const enc = ahora + min * 60e3;
    const d = new Date(enc - 5 * 3600e3), q = (n) => String(n).padStart(2, '0');
    const txtEnc = d.getUTCFullYear() + '-' + q(d.getUTCMonth() + 1) + '-' + q(d.getUTCDate()) + ' ' + q(d.getUTCHours()) + ':' + q(d.getUTCMinutes());
    const marcas = { plan_id: x.plan_id, hora_encuentro_real: String(x.hora_encuentro || fila.hora_encuentro || ''), hora_encuentro: txtEnc,
      t_encuentro: new Date(enc).toISOString(), relojes: 'cortos', recorrido: 'si', salto_enviado: new Date(ahora).toISOString(), evento_salto: 'msg_salto' };
    // evento_msg vacío a propósito: el backend no conoce `msg_salto` (TIPOS_EVENTO) y el backend no se toca; el evento queda en e15_planes
    const mensaje = { paso: '/salto', texto: TEXTO_SALTO, encuesta: '', evento_msg: '', req_envio: SINTONIA.reqId(x.plan_id, 'envio', 1, 'salto') };
    return { accion: 'saltar', motivo: '', marcas, mensaje };
  }

  return { contarVotos, decidir, normalizarPlan, seleccionarEncuestas, resolverHorario, bloque, salto, TEXTO_SALTO, version: '0.5' };
})();
if (typeof module !== 'undefined') module.exports = CIERRE;
