// Sintonía · E1.5 · parada al 40 % (v0.4, 4/12/2026: cuadre por fila cuando WhatsApp manda el conteo de un solo votante; v0.3, 29/11/2026: d3 aprobada por Néstor, mínimo de acciones y guarda de Config; v0.2, 29/11: cuadre de votos; v0.1, 28/11/2026, noche). Regla del equipo: E1.5 se para si el error supera el 40 %
// frente a lo ejecutado. Definición que se construye (d3 = B, propuesta del equipo del 28/11; la valida Néstor antes del grupo):
//   error = escalamiento forzado (el motor falló) + mensaje que una persona tuvo que corregir o retirar (causa del formulario;
//           sin formulario, el código del aviso, como provisional). HUMANO escrito por su cuenta y los carriles por diseño no cuentan.
//           v0.2 (dec. equipo, 29/11): + votos mal leídos, que se detectan solos y no abren escalamiento (cuadre de votos, abajo).
//   base  = acciones del motor: mensajes enviados + bloqueados + envíos fallidos (e15_acciones) + votos registrados de las
//           encuestas nativas (e15_entrada), incluidos los que no se pudieron descifrar. Lo frenado por una pausa no cuenta.
//           Los votos en una encuesta que no mandó el motor (no está en e15_encuestas) no son trabajo del motor: no entran.
//   cuadre de votos (v0.2) = en cada voto, el conteo que rearma el motor (último voto de cada seudónimo) se compara con el
//           conteo que WhatsApp manda en la misma fila (`conteos`, `n_votantes`). Es voto mal leído si no cuadra o si trae
//           una opción que no está en la encuesta. Los votos con la misma `hora` se comparan juntos. Los dos conteos salen
//           del mismo conector: detecta fallas del motor (filas perdidas, repetidas o en desorden), no un error de descifrado
//           común a los dos. Se apaga con Config `cuadre_votos = false` (antes del grupo, no después de ver datos).
//   v0.4 (4/12, prueba del equipo, n = 1): Evolution 2.3.8 manda en cada fila el conteo de quien votó, no el total
//           (`n_votantes = 1` en 11 de 11 filas con 3 votantes). Comparado contra el total del motor, casi todo voto desde el
//           segundo votante salía «mal leído» (4 de 11) y la parada podía saltar sin falla. Ahora: si la fila trae un solo votante
//           (o ningún conteo mayor que 1 y sin `n_votantes`), se compara con la selección de esa misma fila; si trae más de uno,
//           con el total del motor, como antes. Límite nuevo: con conteos por votante no se detectan filas perdidas o repetidas.
//   cuándo = al cierre de cada etapa (votación, confirmación, día, cierre), con el acumulado desde el inicio.
//   v0.3 (Néstor aprobó d3 = B el 29/11): «supera» = mayor que el umbral (40 % exacto no para), alcance global, cuadre de votos
//           encendido y los dudosos sin formulario no cuentan. `minimo_acciones` vacío = sin mínimo (d3.3 lo propone el equipo
//           después de sus pruebas y antes del grupo real); con un número, la etapa se anota pero no para mientras la base sea menor.
//           Con Config `d3 = nestor_29_11`, si un valor de la Config no es el aprobado, no calcula y avisa (`parada_config`).
// Al superarlo (dec. equipo 28/11, noche): pausa los grupos contados con pausa.js y avisa; solo una persona la quita.
// Solo cuentan los grupos de Config `grupos_contados` (códigos g_…): los grupos en modo prueba no cuentan (vacío = no calcula).
// Puro: no lee tablas ni envía nada. Usa REGISTRO (motor/registro.js). Prueba: node n8n/motor/prueba-parada.js
const PARADA = (() => {
  const CUENTAN = new Set(['enviado', 'bloqueado', 'fallo_envio']);
  const si = (v) => v === true || String(v).trim().toLowerCase() === 'true';
  const lista = (s) => String(s || '').split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^g_[0-9a-f]{10}$/.test(x));
  const lleno = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  const pct = (t) => Math.round(t * 1000) / 10;

  const parse = (v, d) => { if (Array.isArray(v)) return v; try { const j = JSON.parse(String(v || '')); return j == null ? d : j; } catch (e) { return d; } };
  const etq = (v) => String(v == null ? '' : v).trim();

  // Cuadre de votos de una encuesta: filas = voto_encuesta de esa encuesta; opciones = textos de la encuesta (e15_encuestas)
  // Devuelve { base, no_cuadra, no_reconocida, malos } (un voto cuenta una vez como malo)
  function cuadre(filas, opciones) {
    const validas = new Set(opciones.map(etq).filter(Boolean));
    const orden = filas.slice().sort((a, b) => (String(a.hora || '') < String(b.hora || '') ? -1 : String(a.hora || '') > String(b.hora || '') ? 1
      : (Number(a.id) || 0) - (Number(b.id) || 0)));
    const porVotante = new Map(); const r = { base: orden.length, no_cuadra: 0, no_reconocida: 0, malos: 0 };
    let i = 0;
    while (i < orden.length) {
      const h = String(orden[i].hora || ''); let j = i;
      while (j < orden.length && String(orden[j].hora || '') === h && h !== '') j++;
      if (j === i) j = i + 1;   // sin hora: uno por uno, en el orden de la tabla
      const lote = orden.slice(i, j), malo = new Set();
      lote.forEach((f, k) => {
        const sel = parse(f.opciones, null), votante = etq(f.votante);
        if (!votante || !Array.isArray(sel)) return;   // solo agregado: entra a la base, no se compara
        const set = new Set(sel.map(etq).filter(Boolean));
        if (validas.size && [...set].some((x) => !validas.has(x))) { malo.add(k); r.no_reconocida++; }
        if (set.size) porVotante.set(votante, set); else porVotante.delete(votante);
      });
      // El conteo de WhatsApp de cada fila del lote con conteos. v0.4: si es de un solo votante, se compara con la selección de
      // esa fila; si es de varios, el de la última fila del lote contra el del motor después del lote (como en v0.2).
      const conAgg = lote.map((f, k) => ({ f, k, agg: parse(f.conteos, null) })).filter((x) => Array.isArray(x.agg) && x.agg.length
        && etq(x.f.votante) && Array.isArray(parse(x.f.opciones, null)));
      const deWa = (agg) => { const wa = {}; agg.forEach((o) => { const n = etq(o && (o.opcion != null ? o.opcion : o.name)); if (n) wa[n] = (wa[n] || 0) + (Number(o.n != null ? o.n : (o.voters || []).length) || 0); }); return wa; };
      const nvDe = (f) => (f.n_votantes === '' || f.n_votantes == null ? NaN : Number(f.n_votantes));
      const individual = (x) => { const nv = nvDe(x.f); if (isFinite(nv)) return nv <= 1; return Object.values(deWa(x.agg)).every((n) => n <= 1); };
      const marcar = (x) => { if (!malo.has(x.k)) r.no_cuadra++; malo.add(x.k); };
      conAgg.filter(individual).forEach((x) => {
        const wa = deWa(x.agg), sel = new Set(parse(x.f.opciones, []).map(etq).filter(Boolean));
        const conVoto = Object.keys(wa).filter((o) => wa[o] > 0);
        const cuadra = Object.values(wa).every((n) => n <= 1) && conVoto.length === sel.size && conVoto.every((o) => sel.has(o));
        if (!cuadra) marcar(x);
      });
      const totales = conAgg.filter((x) => !individual(x));
      if (totales.length) {
        const u = totales[totales.length - 1], wa = deWa(u.agg);
        const motor = {}; porVotante.forEach((set) => set.forEach((x) => { motor[x] = (motor[x] || 0) + 1; }));
        const todas = new Set(Object.keys(wa).concat(Object.keys(motor)));
        let cuadra = [...todas].every((x) => (wa[x] || 0) === (motor[x] || 0));
        const nv = nvDe(u.f);
        if (isFinite(nv) && nv !== porVotante.size) cuadra = false;
        if (!cuadra) totales.forEach(marcar);
      }
      r.malos += malo.size; i = j;
    }
    return r;
  }

  // Etapas cerradas de un plan según sus marcas en e15_planes
  function etapas(p) {
    const caido = String(p.estado || '').toLowerCase() === 'caido';
    const r = [];
    if (lleno(p.t_confirmado) || caido) r.push('votacion');
    if (lleno(p.salida_enviada)) r.push('confirmacion');
    if (lleno(p.w4_fin)) r.push('dia');
    if (lleno(p.aviso_casa_enviado) || caido) r.push('cierre');
    return r;
  }

  /**
   * x = { planes, grupos, acciones, escalamientos, entradas, encuestas, previas (e15_parada), cfg, ahora }
   * Devuelve { calcula, motivo, filas (para e15_parada), pausar: [{ grupo_wa, grupo_id }], aviso, codigo_aviso, resumen }
   */
  // v0.3 · lo que aprobó Néstor el 29/11 (claude/nestor-d3-d6.md §1). Cambiarlo es cambiar la regla: no se hace después de ver datos.
  const D3 = { umbral: 0.4, supera: 'mayor_que', alcance: 'global', calculo: 'etapa_acumulado', cuadre_votos: 'true', dudosos: 'no_cuentan' };
  function validarD3(cfg) {
    cfg = cfg || {};
    const dif = [];
    const v = (k) => String(cfg[k] == null ? '' : cfg[k]).trim().toLowerCase();
    if (!(isFinite(Number(cfg.umbral)) && v('umbral') !== '' && Math.abs(Number(cfg.umbral) - D3.umbral) < 1e-9)) dif.push('umbral');
    ['supera', 'alcance', 'calculo', 'cuadre_votos', 'dudosos'].forEach((k) => { if (v(k) !== D3[k]) dif.push(k); });
    const m = v('minimo_acciones');
    if (m !== '' && !(/^\d+$/.test(m) && Number(m) > 0)) dif.push('minimo_acciones');
    return { ok: dif.length === 0, diferencias: dif };
  }

  function evaluar(x) {
    x = x || {};
    const cfg = x.cfg || {};
    if (String(cfg.d3 || '').trim() === 'nestor_29_11') {
      const vd = validarD3(cfg);
      if (!vd.ok) return { calcula: false, motivo: 'config_fuera_de_d3', filas: [], pausar: [], resumen: null, codigo_aviso: 'parada_config',
        aviso: 'Parada de E1.5 sin calcular: la Config no coincide con d3, aprobada por Néstor el 29/11 (' + vd.diferencias.join(', ')
          + '). Corrígela en «SW · Parada E1.5»; la regla no se mueve después de ver los datos.' };
    }
    const minimo = /^\d+$/.test(String(cfg.minimo_acciones || '').trim()) ? Number(cfg.minimo_acciones) : 0;
    const umbral = isFinite(Number(cfg.umbral)) && cfg.umbral !== '' ? Number(cfg.umbral) : 0.4;
    const alcance = String(cfg.alcance || 'global') === 'grupo' ? 'grupo' : 'global';
    const contados = new Set(lista(cfg.grupos_contados));
    const t = new Date(x.ahora || Date.now()).toISOString();
    const vacio = { calcula: false, filas: [], pausar: [], aviso: '', codigo_aviso: '', resumen: null };
    if (!contados.size) return Object.assign(vacio, { motivo: 'sin_grupos_contados' });

    const arr = (a) => (Array.isArray(a) ? a : []).filter(Boolean);
    const grupos = arr(x.grupos), planes = arr(x.planes);
    const idDeWa = {}; grupos.forEach((g) => { if (g.grupo_wa) idDeWa[g.grupo_wa] = String(g.grupo_id || '').toLowerCase(); });
    const grupoDePlan = {}; planes.forEach((p) => { if (p.plan_id) grupoDePlan[p.plan_id] = idDeWa[p.grupo_wa] || ''; });
    const grupoDeEnc = {}, opcionesDeEnc = {};
    arr(x.encuestas).forEach((e) => { if (!e.encuesta_id) return; grupoDeEnc[e.encuesta_id] = idDeWa[e.grupo_wa] || grupoDePlan[e.plan_id] || ''; opcionesDeEnc[e.encuesta_id] = parse(e.opciones, []); });
    const grupoDe = (r) => REGISTRO.codigoGrupo(r.grupo_id) || grupoDePlan[r.plan_id] || '';

    // Conteos por grupo contado
    const CERO = () => ({ acciones: 0, registros: 0, errores: 0, provisionales: 0, por_clasificar: 0, sin_cerrar: 0, votos_mal_leidos: 0, votos_no_cuadran: 0, votos_no_reconocidos: 0 });
    const c = {}; contados.forEach((g) => { c[g] = CERO(); });
    arr(x.acciones).forEach((a) => { const g = grupoDe(a); if (c[g] && CUENTAN.has(String(a.resultado))) c[g].acciones++; });
    const votosDeEnc = {};
    arr(x.entradas).forEach((e) => {
      const g = grupoDeEnc[e.encuesta_id]; if (!c[g]) return;
      if (e.accion === 'voto_encuesta') (votosDeEnc[e.encuesta_id] = votosDeEnc[e.encuesta_id] || []).push(e);
      else if (e.accion === 'escalar' && String(e.motivo) === 'voto_sin_descifrar') c[g].registros++;   // su error ya viene por el escalamiento
    });
    const conCuadre = !(cfg.cuadre_votos !== undefined && String(cfg.cuadre_votos).trim() !== '' && !si(cfg.cuadre_votos));
    Object.keys(votosDeEnc).forEach((id) => {
      const g = grupoDeEnc[id], filas = votosDeEnc[id];
      if (!conCuadre) { c[g].registros += filas.length; return; }
      const q = cuadre(filas, opcionesDeEnc[id] || []);
      c[g].registros += q.base; c[g].errores += q.malos;
      c[g].votos_mal_leidos += q.malos; c[g].votos_no_cuadran += q.no_cuadra; c[g].votos_no_reconocidos += q.no_reconocida;
    });
    arr(x.escalamientos).forEach((e) => {
      const g = grupoDe(e); if (!c[g]) return;
      const r = REGISTRO.esError(e, cfg);
      if (!lleno(e.t_cierre)) c[g].sin_cerrar++;
      if (r.error) { c[g].errores++; if (r.provisional) c[g].provisionales++; }
      else if (r.causa === 'por_clasificar') c[g].por_clasificar++;
    });
    const suma = (gs) => gs.reduce((s, g) => { Object.keys(s).forEach((k) => { s[k] += c[g][k]; }); return s; }, CERO());

    // Etapas recién cerradas (una fila por plan y etapa; las que ya están en e15_parada no se repiten)
    const hechas = new Set(arr(x.previas).map((r) => r.plan_id + '|' + r.etapa));
    const nuevas = [];
    planes.forEach((p) => { const g = grupoDePlan[p.plan_id]; if (!c[g]) return; etapas(p).forEach((e) => { if (!hechas.has(p.plan_id + '|' + e)) nuevas.push({ p, g, e }); }); });
    const global = suma([...contados]);
    if (!nuevas.length) return Object.assign(vacio, { calcula: true, motivo: 'sin_etapas_nuevas', resumen: global });

    const filas = [], superan = [];
    nuevas.forEach(({ p, g, e }) => {
      const s = alcance === 'grupo' ? suma([g]) : global;
      const base = s.acciones + s.registros;
      const tasa = base > 0 ? s.errores / base : 0;
      const bajoMinimo = minimo > 0 && base < minimo;   // v0.3: con mínimo (d3.3), la etapa se anota pero no para
      const supera = base > 0 && !bajoMinimo && tasa > umbral;
      const pausa = supera && si(cfg.pausar === undefined ? 'true' : cfg.pausar);
      filas.push({ t, alcance: alcance === 'grupo' ? g : 'global', etapa: e, plan_id: p.plan_id, n_acciones: String(base), n_errores: String(s.errores),
        tasa: String(Math.round(tasa * 1000) / 1000), umbral: String(umbral), supera: String(supera), accion: supera ? (pausa ? 'pausar' : 'avisar') : (bajoMinimo && base > 0 && tasa > umbral ? 'bajo_minimo' : 'seguir') });
      if (supera) superan.push({ g, e, p, s, base, tasa, pausa });
    });
    if (!superan.length) return { calcula: true, motivo: 'bajo_umbral', filas, pausar: [], aviso: '', codigo_aviso: '', resumen: global };

    const u = superan[0];
    const objetivo = alcance === 'grupo' ? [...new Set(superan.map((s) => s.g))] : [...contados];
    const pausar = u.pausa ? grupos.filter((g) => objetivo.includes(String(g.grupo_id || '').toLowerCase()))
      .filter((g) => !(si(g.pausa) && String(g.pausa_motivo) === 'parada')).map((g) => ({ grupo_wa: g.grupo_wa, grupo_id: String(g.grupo_id).toLowerCase() })) : [];
    const aviso = 'Parada de E1.5: el error acumulado va en ' + u.s.errores + ' de ' + u.base + ' acciones (' + pct(u.tasa).toString().replace('.', ',') + ' %), '
      + 'sobre el umbral del ' + pct(umbral).toString().replace('.', ',') + ' %, al cierre de la etapa «' + u.e + '» del plan ' + u.p.plan_id
      + (u.s.provisionales || u.s.votos_mal_leidos ? ' (' + [u.s.provisionales ? u.s.provisionales + ' sin causa del formulario' : '',
        u.s.votos_mal_leidos ? u.s.votos_mal_leidos + (u.s.votos_mal_leidos === 1 ? ' voto mal leído' : ' votos mal leídos') : ''].filter(Boolean).join(', ') + ')' : '') + '. '
      + (u.pausa ? (pausar.length ? 'El motor pausó ' + pausar.length + (pausar.length === 1 ? ' grupo' : ' grupos') + ': nada sale solo hasta que una persona lo reanude en «Pausa del grupo».'
        : 'Los grupos ya estaban en pausa.') : 'El motor sigue enviando: decide con el equipo si se para.')
      + ' La regla no se mueve después de ver los datos (d3).';
    return { calcula: true, motivo: 'supera', filas, pausar, aviso, codigo_aviso: 'parada_supera', resumen: global };
  }

  return { evaluar, etapas, cuadre, validarD3, D3, version: '0.4' };
})();
if (typeof module !== 'undefined') module.exports = PARADA;
