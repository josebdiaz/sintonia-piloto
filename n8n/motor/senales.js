// Sintonía · E1.5 · señales del grupo: contexto temporal sin texto (v0.1, 29/11/2026). n = 0. Diseño: n8n/agentes/contexto-temporal.md v0.2.
// Decidido (equipo, 29/11, tarde, con las recomendaciones del §8): temas de v1 = día, franja, hora, opción y plan (zona y precio
// después de Cali); vence al cerrar la etapa o a las 24 h; seudónimo con sal, borrado con la fila; el resumen va en los avisos a quien
// atiende; una señal mal leída que cambió algo visible cuenta como error de d3.
// Una señal es un hecho del plan («el sábado no puedo» → { no_puede · dia · sab }). El texto nunca sale de esta función.
// Solo se mira lo que entrada.js no entendió (`no_entendido`); lo sensible y HUMANO ya escalaron antes y no llegan aquí.
// Puro. Prueba: node n8n/motor/prueba-senales.js
const SENALES = (() => {
  const V = 1, MAX = 3, VIDA_MS = 24 * 3600e3, ECO_MS = 15 * 60e3;
  const TIPOS = ['puede', 'no_puede', 'prefiere', 'flexible', 'acuerdo', 'duda', 'pregunta'];
  const TEMAS = ['dia', 'franja', 'hora', 'opcion', 'plan'];
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¡!]/g, ' ').replace(/\s+/g, ' ').trim();
  const ts = (v) => { const t = Date.parse(String(v || '')); return isFinite(t) ? t : 0; };
  // Defensa: si algo sensible llegara hasta aquí, no deja señal (entrada.js ya lo escala)
  const SENSIBLE = /\b(emergencia|urgente|accidente|hospital|ambulancia|policia|peligro|ayuda|auxilio|enferm[oa]|dolor|me siento|salud|donde estoy|me perdi|me estan siguiendo|me robaron|humano)\b/;

  const DIAS = [[/\blunes\b/, 'lun'], [/\bmartes\b/, 'mar'], [/\bmiercoles\b/, 'mie'], [/\bjueves\b/, 'jue'], [/\bviernes\b/, 'vie'],
    [/\bsabado\b|\bsabo\b/, 'sab'], [/\bdomingo\b/, 'dom'], [/\bentre semana\b/, 'entre_semana'], [/\bfin de semana\b|\bfinde\b/, 'finde']];
  // «mañana» suelta es ambigua (el día siguiente o la franja): solo cuenta como franja con preposición o «temprano»
  const FRANJAS = [[/\b(en|por|de|a) la manana\b|\bde manana\b|\btemprano\b|\bmananita\b/, 'manana'],
    [/\b(en|por|de|a) la tarde\b|\bde tarde\b|\btardecita\b|\bpor la tardecita\b/, 'tarde'],
    [/\b(en|por|de|a) la noche\b|\bde noche\b|\bnochecita\b/, 'noche']];
  const OPCION = /\b(?:la|opcion|opción|plan|el)\s*(1|2|3|uno|dos|tres|primera|segunda|tercera|primero|segundo|tercero)\b/;
  const NUM = { '1': '1', uno: '1', primera: '1', primero: '1', '2': '2', dos: '2', segunda: '2', segundo: '2', '3': '3', tres: '3', tercera: '3', tercero: '3' };
  const NEG = /\b(no (puedo|me sirve|me queda|me cuadra|alcanzo|voy|puedo ir|me late|me gusta|me suena)|imposible|paila|ocupad[oa]|tengo (un |una )?(compromiso|cosa|vuelta|turno|clase)|no hay forma|ni modo)\b/;
  const POS = /\b(si puedo|puedo|me sirve|me queda (bien|perfecto)|me cuadra|me late|me suena|de una|yo si|si voy|voy|perfecto|me gusta)\b/;
  const PREF = /\b(mejor|prefiero|preferiria|ojala|me suena mas|voto por|me inclino)\b/;
  const FLEX = /\b(me da igual|cualquiera|como sea|lo que (digan|diga la mayoria|decidan)|me acomodo|yo me acomodo|donde sea|cuando sea|me adapto|lo que sea)\b/;
  const ACUERDO = /^(listo|de una|dale|perfecto|me parece|hagamosle|hagamole|va|vamos|confirmo|super|bacano|chevere|parce si|claro)\b/;
  const DUDA = /\b(no se|no estoy segur[oa]|depende|tal vez|de pronto|quien sabe|lo pienso|toca ver|no prometo)\b/;
  const TAMPOCO = /^(yo )?tampoco\b|^(ni )?yo tampoco\b|^igual (yo|aca)\b/;
  const TAMBIEN = /^(yo )?tambien\b|^igual\b|^lo mismo\b|^same\b|^x2\b|^\+1\b/;

  function hora(c) {   // devuelve 'HH:MM' entre 08:00 y 22:00, o ''
    const m = c.match(/\b(?:a las |las |tipo |como a las )?(\d{1,2})(?::(\d{2}))?\s*(am|a\.? ?m\.?|pm|p\.? ?m\.?|de la manana|de la tarde|de la noche)?\b/);
    if (!m || !/\b(a las|las|tipo|como a las)\b|am|pm|a\.? ?m|p\.? ?m|de la (manana|tarde|noche)/.test(m[0])) return '';
    let h = Number(m[1]); const mi = m[2] ? Number(m[2]) : 0, suf = String(m[3] || '');
    if (mi && mi !== 30) return '';
    if (/p|tarde|noche/.test(suf) && h < 12) h += 12;
    else if (!suf) { if (h >= 1 && h <= 7) h += 12; else if (h >= 8 && h <= 11) return ''; }   // «a las 8» es ambiguo: no se adivina
    if (h < 8 || h > 22) return '';
    return String(h).padStart(2, '0') + ':' + (mi ? '30' : '00');
  }
  function temasDe(c) {
    const t = [];
    DIAS.forEach(([r, v]) => { if (r.test(c)) t.push({ tema: 'dia', valor: v }); });
    FRANJAS.forEach(([r, v]) => { if (r.test(c)) t.push({ tema: 'franja', valor: v }); });
    const h = hora(c); if (h) t.push({ tema: 'hora', valor: h });
    const o = c.match(OPCION); if (o) t.push({ tema: 'opcion', valor: NUM[o[1]] });
    return t;
  }

  /**
   * texto (en memoria) + ctx { previas: [filas recientes del grupo], votante, ahora } → [{ tipo, tema, valor }] (máx. 3)
   */
  function extraer(texto, ctx) {
    ctx = ctx || {};
    const t = norm(texto);
    if (!t || t.length > 400 || SENSIBLE.test(t)) return [];
    const out = [];
    const add = (tipo, tema, valor) => { if (out.length < MAX && !out.some((s) => s.tipo === tipo && s.tema === tema && s.valor === valor)) out.push({ tipo, tema, valor }); };
    // «yo tampoco» / «yo también»: copia lo último que dijo OTRA persona del grupo en los últimos 15 min (para eso sirve el contexto)
    const ahora = ts(ctx.ahora) || Date.now();
    const otras = (ctx.previas || []).filter((f) => f && f.votante !== ctx.votante && ahora - ts(f.t) <= ECO_MS && TIPOS.includes(f.tipo))
      .sort((a, b) => ts(b.t) - ts(a.t));
    if (TAMPOCO.test(t) || TAMBIEN.test(t)) {
      const ult = otras[0];
      if (!ult) return [];
      const mismas = otras.filter((f) => f.votante === ult.votante && ts(f.t) === ts(ult.t));
      for (const f of mismas) {
        if (TAMPOCO.test(t) && f.tipo !== 'no_puede') continue;   // «tampoco» solo repite un no
        if (f.tipo === 'pregunta') continue;
        add(f.tipo, f.tema, f.valor);
      }
      return out;
    }
    const pregunta = /\?/.test(t) || (!FLEX.test(t) && /^(a que hora|que hora|cuando|donde|cuanto|que dia|a que|y si|como)\b/.test(t));
    if (pregunta) {
      const tema = /\bhora\b/.test(t) ? 'hora' : /\b(dia|fecha|cuando)\b/.test(t) ? 'dia' : 'plan';
      add('pregunta', tema, tema === 'plan' ? 'si' : '?');
      return out;
    }
    if (FLEX.test(t)) add('flexible', 'plan', 'si');
    // Cláusulas: «el sábado no puedo pero el domingo sí». Las partes separadas por coma sin polaridad propia heredan la de su frase
    // («lunes, martes y miércoles no puedo»), salvo que la frase tenga las dos («en la tarde no, de noche sí»).
    const polaridad = (c) => { const n = NEG.test(c) || /\bno\b\s*$/.test(c); return n ? 'neg' : (POS.test(c) || /\bsi\b\s*$/.test(c) || /^si\b/.test(c)) ? 'pos' : ''; };
    const clausulas = [];
    for (const mayor of t.split(/\s*(?:;|\.|\bpero\b|\baunque\b|\bmas bien\b)\s*/).filter(Boolean)) {
      const partes = mayor.split(/\s*,\s*/).filter(Boolean), pols = new Set(partes.map(polaridad).filter(Boolean));
      const hereda = pols.size === 1 ? [...pols][0] : '';
      partes.forEach((c) => clausulas.push({ c, pol: polaridad(c) || (temasDe(c).length ? hereda : '') }));
    }
    for (const { c, pol } of clausulas) {
      const temas = temasDe(c);
      const neg = pol === 'neg', pos = pol === 'pos';
      const pref = PREF.test(c);
      if (temas.length) {
        const tipo = neg ? 'no_puede' : pref ? 'prefiere' : pos ? 'puede' : 'prefiere';
        temas.forEach((x) => add(tipo, x.tema, x.valor));
      } else if (!FLEX.test(c)) {
        if (DUDA.test(c)) add('duda', 'plan', 'si');
        else if (ACUERDO.test(c) || (pos && /^(si|yo si|si voy|voy|puedo|si puedo)\b/.test(c))) add('acuerdo', 'plan', 'si');
        else if (neg && /^(no (voy|puedo)|paila|imposible)/.test(c)) add('no_puede', 'plan', 'si');
      }
    }
    return out;
  }

  /** Fila de e15_senales (sin texto, sin nombre, sin número). meta = { grupo_wa, grupo_id, votante, t } */
  function fila(s, meta) {
    const t = ts(meta && meta.t) || Date.now();
    return { v: String(V), grupo_wa: String(meta.grupo_wa || ''), grupo_id: String(meta.grupo_id || ''), votante: String(meta.votante || ''),
      tipo: s.tipo, tema: s.tema, valor: s.valor, origen: String(meta.origen || 'codigo'),
      t: new Date(t).toISOString(), vence: new Date(t + VIDA_MS).toISOString() };
  }
  const valida = (f) => f && TIPOS.includes(f.tipo) && TEMAS.includes(f.tema);

  /** La última manda: por persona, tema y valor (postura sobre el plan: acuerdo/duda/no_puede/flexible es una sola). Preguntas: todas. */
  function reducir(filas, op) {
    op = op || {};
    const ahora = ts(op.ahora) || Date.now(), desde = ts(op.desde) || 0;
    const vivas = (filas || []).filter((f) => valida(f) && ts(f.vence) > ahora && ts(f.t) >= desde).sort((a, b) => ts(a.t) - ts(b.t));
    const ultima = new Map(), preguntas = [];
    vivas.forEach((f, i) => {
      if (f.tipo === 'pregunta') { preguntas.push(f); return; }
      const quien = f.votante || ('#' + i);
      const k = f.tema === 'plan' ? quien + '|plan' : quien + '|' + f.tema + '|' + f.valor;
      ultima.set(k, f);
    });
    return { vigentes: [...ultima.values()], preguntas };
  }

  /** Resumen en conteos (nunca seudónimos): lo que leen horario.js, el cruce de agendas y los avisos a quien atiende */
  function resumen(filas, op) {
    const r = reducir(filas, op), out = { dia: {}, franja: {}, hora: {}, opcion: {}, flexibles: 0, acuerdos: 0, dudas: 0, no_van: 0, preguntas: {}, personas_con_senal: 0 };
    const personas = new Set();
    r.vigentes.forEach((f) => {
      if (f.votante) personas.add(f.votante);
      if (f.tema === 'plan') { if (f.tipo === 'flexible') out.flexibles++; else if (f.tipo === 'acuerdo') out.acuerdos++; else if (f.tipo === 'duda') out.dudas++; else if (f.tipo === 'no_puede') out.no_van++; return; }
      const b = out[f.tema][f.valor] || (out[f.tema][f.valor] = {});
      b[f.tipo] = (b[f.tipo] || 0) + 1;
    });
    r.preguntas.forEach((f) => { out.preguntas[f.tema] = (out.preguntas[f.tema] || 0) + 1; });
    out.personas_con_senal = personas.size;
    return out;
  }

  /** Una línea para el aviso a quien atiende: solo conteos */
  function texto(res) {
    if (!res) return '';
    const NOM = { lun: 'lunes', mar: 'martes', mie: 'miércoles', jue: 'jueves', vie: 'viernes', sab: 'sábado', dom: 'domingo', entre_semana: 'entre semana', finde: 'fin de semana',
      manana: 'en la mañana', tarde: 'en la tarde', noche: 'en la noche' };
    const p = [];
    ['dia', 'franja', 'hora', 'opcion'].forEach((tema) => Object.entries(res[tema] || {}).forEach(([v, c]) => {
      const n = tema === 'opcion' ? 'la opción ' + v : tema === 'hora' ? 'a las ' + v : (tema === 'dia' ? 'el ' : '') + (NOM[v] || v);
      if (c.no_puede) p.push(c.no_puede + ' no pueden ' + n);
      if (c.puede) p.push(c.puede + ' pueden ' + n);
      if (c.prefiere) p.push(c.prefiere + ' prefieren ' + n);
    }));
    if (res.flexibles) p.push(res.flexibles + ' flexibles');
    if (res.acuerdos) p.push(res.acuerdos + ' de acuerdo');
    if (res.dudas) p.push(res.dudas + ' con dudas');
    if (res.no_van) p.push(res.no_van + ' dicen que no van');
    const q = Object.values(res.preguntas || {}).reduce((a, b) => a + b, 0); if (q) p.push(q + ' preguntas');
    return p.length ? 'Lo que va diciendo el parche: ' + p.join('; ') + '.' : '';
  }
  return { extraer, fila, reducir, resumen, texto, hora, VIDA_MS, version: '0.1' };
})();
if (typeof module !== 'undefined') module.exports = SENALES;
