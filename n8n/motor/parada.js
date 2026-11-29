// Sintonía · E1.5 · parada al 40 % (v0.1, 28/11/2026, noche). Regla del equipo: E1.5 se para si el error supera el 40 %
// frente a lo ejecutado. Definición que se construye (d3 = B, propuesta del equipo del 28/11; la valida Néstor antes del grupo):
//   error = escalamiento forzado (el motor falló) + mensaje que una persona tuvo que corregir o retirar (causa del formulario;
//           sin formulario, el código del aviso, como provisional). HUMANO escrito por su cuenta y los carriles por diseño no cuentan.
//   base  = acciones del motor: mensajes enviados + bloqueados + envíos fallidos (e15_acciones) + votos registrados de las
//           encuestas nativas (e15_entrada). Lo frenado por una pausa no cuenta.
//   cuándo = al cierre de cada etapa (votación, confirmación, día, cierre), con el acumulado desde el inicio; sin mínimo de acciones.
// Al superarlo (dec. equipo 28/11, noche): pausa los grupos contados con pausa.js y avisa; solo una persona la quita.
// Solo cuentan los grupos de Config `grupos_contados` (códigos g_…): los grupos en modo prueba no cuentan (vacío = no calcula).
// Puro: no lee tablas ni envía nada. Usa REGISTRO (motor/registro.js). Prueba: node n8n/motor/prueba-parada.js
const PARADA = (() => {
  const CUENTAN = new Set(['enviado', 'bloqueado', 'fallo_envio']);
  const si = (v) => v === true || String(v).trim().toLowerCase() === 'true';
  const lista = (s) => String(s || '').split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^g_[0-9a-f]{10}$/.test(x));
  const lleno = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  const pct = (t) => Math.round(t * 1000) / 10;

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
  function evaluar(x) {
    x = x || {};
    const cfg = x.cfg || {};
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
    const grupoDeEnc = {}; arr(x.encuestas).forEach((e) => { if (e.encuesta_id) grupoDeEnc[e.encuesta_id] = idDeWa[e.grupo_wa] || grupoDePlan[e.plan_id] || ''; });
    const grupoDe = (r) => REGISTRO.codigoGrupo(r.grupo_id) || grupoDePlan[r.plan_id] || '';

    // Conteos por grupo contado
    const c = {}; contados.forEach((g) => { c[g] = { acciones: 0, registros: 0, errores: 0, provisionales: 0, por_clasificar: 0, sin_cerrar: 0 }; });
    arr(x.acciones).forEach((a) => { const g = grupoDe(a); if (c[g] && CUENTAN.has(String(a.resultado))) c[g].acciones++; });
    arr(x.entradas).forEach((e) => { if (e.accion !== 'voto_encuesta') return; const g = grupoDeEnc[e.encuesta_id]; if (c[g]) c[g].registros++; });
    arr(x.escalamientos).forEach((e) => {
      const g = grupoDe(e); if (!c[g]) return;
      const r = REGISTRO.esError(e, cfg);
      if (!lleno(e.t_cierre)) c[g].sin_cerrar++;
      if (r.error) { c[g].errores++; if (r.provisional) c[g].provisionales++; }
      else if (r.causa === 'por_clasificar') c[g].por_clasificar++;
    });
    const suma = (gs) => gs.reduce((s, g) => { Object.keys(s).forEach((k) => { s[k] += c[g][k]; }); return s; },
      { acciones: 0, registros: 0, errores: 0, provisionales: 0, por_clasificar: 0, sin_cerrar: 0 });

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
      const supera = base > 0 && tasa > umbral;
      const pausa = supera && si(cfg.pausar === undefined ? 'true' : cfg.pausar);
      filas.push({ t, alcance: alcance === 'grupo' ? g : 'global', etapa: e, plan_id: p.plan_id, n_acciones: String(base), n_errores: String(s.errores),
        tasa: String(Math.round(tasa * 1000) / 1000), umbral: String(umbral), supera: String(supera), accion: supera ? (pausa ? 'pausar' : 'avisar') : 'seguir' });
      if (supera) superan.push({ g, e, p, s, base, tasa, pausa });
    });
    if (!superan.length) return { calcula: true, motivo: 'bajo_umbral', filas, pausar: [], aviso: '', codigo_aviso: '', resumen: global };

    const u = superan[0];
    const objetivo = alcance === 'grupo' ? [...new Set(superan.map((s) => s.g))] : [...contados];
    const pausar = u.pausa ? grupos.filter((g) => objetivo.includes(String(g.grupo_id || '').toLowerCase()))
      .filter((g) => !(si(g.pausa) && String(g.pausa_motivo) === 'parada')).map((g) => ({ grupo_wa: g.grupo_wa, grupo_id: String(g.grupo_id).toLowerCase() })) : [];
    const aviso = 'Parada de E1.5: el error acumulado va en ' + u.s.errores + ' de ' + u.base + ' acciones (' + pct(u.tasa).toString().replace('.', ',') + ' %), '
      + 'sobre el umbral del ' + pct(umbral).toString().replace('.', ',') + ' %, al cierre de la etapa «' + u.e + '» del plan ' + u.p.plan_id
      + (u.s.provisionales ? ' (' + u.s.provisionales + ' sin causa del formulario)' : '') + '. '
      + (u.pausa ? (pausar.length ? 'El motor pausó ' + pausar.length + (pausar.length === 1 ? ' grupo' : ' grupos') + ': nada sale solo hasta que una persona lo reanude en «Pausa del grupo».'
        : 'Los grupos ya estaban en pausa.') : 'El motor sigue enviando: decide con el equipo si se para.')
      + ' La regla no se mueve después de ver los datos (d3).';
    return { calcula: true, motivo: 'supera', filas, pausar, aviso, codigo_aviso: 'parada_supera', resumen: global };
  }

  return { evaluar, etapas, version: '0.1' };
})();
if (typeof module !== 'undefined') module.exports = PARADA;
