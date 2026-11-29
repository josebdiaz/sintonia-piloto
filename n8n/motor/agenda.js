// Sintonía · E1.5 · cruce de agendas (v0.2, 28/11/2026: umbrales d7 del equipo; v0.1: siete puertas)
// Puertas de decisión cuando las agendas del parche no coinciden. Código fijo, sin Gemini: proponer fechas es
// «cambiar hora» y por la regla del 27/11 solo sale solo si viene de plantilla sin texto libre.
// Los textos son los del protocolo del mago en E1 (docs/protocolo-cruce-agendas.md); si cambian allá, cambian aquí.
// Se pega en el nodo Code «Puertas» de `SW · Cruce de agendas` (lo hace n8n/motor/construir-agenda.py).
// Prueba: node n8n/motor/prueba-agenda.js → ✓
//
// Entrada: { total, conteos, franjas, ronda, ahora }
//   total    personas del parche
//   conteos  la línea de la consola («Vie 4 dic 2 de 2 · Sáb 5 dic 2 de 2») o [{ fecha: 'AAAA-MM-DD', n, con_organiza }]
//            Las fechas de la consola ya son días que marcó quien organiza; con_organiza = false las saca del nivel 1.
//   franjas  'mañana, tarde, noche' o lista; ronda 1 (primera) o 2 (después de pedir más días)
// Salida: { ok, nivel, motivo, fechas, seguir_w1, dia_w1, a_persona, mensajes: [{ paso, texto, encuesta }], marcas }
//   Las fechas se ofrecen SIEMPRE en encuesta nativa ({ q, ops }, como /dia de la consola). Nivel 0 usa el /dia de W1 tal cual
//   (dia_w1 = true: E1 y E1.5 iguales); nivel 1 manda su propia encuesta con conteos y W1 se salta /dia (dia_w1 = false).
//   nivel 0 todos pueden · 1 todos menos uno · 2 pedir más días · 3 a una persona · 'escalar' datos que no sirven
const AGENDA = (() => {
  // d7 (equipo, José, 28/11, antes de los datos): 24 h de anticipación, piso de 2 en el nivel 1 y plazo de 24 h en el nivel 2
  const DEF = { piso: 2, max_fechas: 4, anticipacion_h: 24, plazo_h: 24 };
  // Hora más temprana de cada franja: la primera hora que la consola 2.16.0 ofrece en /hora (mago.html, horasFranja)
  const INICIO = { 'mañana': 9, tarde: 15, noche: 19 };
  const DSL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MSL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MES = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, sept: 8, oct: 9, nov: 10, dic: 11 };
  const FR = { manana: 'mañana', mañana: 'mañana', tarde: 'tarde', noche: 'noche' };
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  // Todo en hora de Bogotá (UTC−5, sin horario de verano), sin depender de la zona del servidor de n8n:
  // las fechas son «relojes de pared» guardados en UTC y se leen con getUTC*.
  const BOG = 5 * 36e5;
  const pared = (t) => new Date(new Date(t).getTime() - BOG);
  const iso = (d) => d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  const deIso = (s) => { const q = String(s).split('-').map(Number); return q.length === 3 && q.every(isFinite) ? new Date(Date.UTC(q[0], q[1] - 1, q[2], 12)) : null; };

  // «Vie 4 dic 2 de 2 · Sáb 5 dic 2 de 2» → [{ fecha, n, total }]. El año sale de «ahora» (diciembre en enero = año anterior no aplica: siempre hacia adelante).
  function leerLinea(t, ahora) {
    const out = [], rx = /(\d{1,2})\s+([a-záéíóú]{3,5})\.?\s+(\d+)\s+de\s+(\d+)/gi;
    let m;
    while ((m = rx.exec(norm(t)))) {
      const mes = MES[m[2]]; if (mes === undefined) continue;
      let y = ahora.getUTCFullYear();
      if (mes < ahora.getUTCMonth() - 1) y++;   // la consola solo mira hacia adelante
      out.push({ fecha: iso(new Date(Date.UTC(y, mes, +m[1], 12))), n: +m[3], total: +m[4] });
    }
    return out;
  }
  function leerConteos(c, ahora) {
    if (Array.isArray(c)) return c;
    const s = String(c || '').trim();
    if (s.startsWith('[')) { try { return JSON.parse(s); } catch (e) { return []; } }
    return leerLinea(s, ahora);
  }
  function leerFranjas(f) {
    const l = (Array.isArray(f) ? f : String(f || '').split(/,|\by\b|\bo\b/)).map(norm).map((x) => FR[x]).filter(Boolean);
    return Array.from(new Set(l));
  }
  // Fechas: «el vie 4, el sáb 5 y el vie 11 de diciembre» (mes una vez si todas son del mismo mes)
  function corta(d) { return DSL[d.getUTCDay()].slice(0, 3) + ' ' + d.getUTCDate(); }
  function yLista(a, conj) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' ' + (conj || 'y') + ' ' + a[a.length - 1]; }
  function horaTxt(h) { const p = h >= 12 ? 'p. m.' : 'a. m.'; return ((h % 12) || 12) + ':00 ' + p; }

  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const opFecha = (x, total) => cap(corta(x.d)) + ' ' + MSL[x.d.getUTCMonth()].slice(0, 3) + ' · ' + x.n + ' de ' + total;   // «Sáb 5 dic · 4 de 5»
  const OTRO = 'Buscar otro día';
  const TXT = {
    // Encuestas (WhatsApp: de 2 a 12 opciones, sin corchetes; lo valida SW · Enviar)
    franja: (fr) => ({ q: '¿Qué momento del día les queda mejor?', ops: fr.map(cap) }),
    cercaTexto: () => 'Ninguna fecha les sirve a todos.',
    cerca: (ds, total) => ({ q: ds.length === 1 ? 'La que más se acerca es esta. ¿Les sirve?' : '¿Cuál de las que más se acercan eligen?',
      ops: ds.map((x) => opFecha(x, total)).concat(ds.length === 1 ? [OTRO] : []) }),
    ronda: (p) => 'Con los días que marcaron no logramos juntarlos. ¿Pueden marcar otros días de las próximas dos semanas antes del ' +
      DSL[p.getUTCDay()] + ' ' + p.getUTCDate() + ' de ' + MSL[p.getUTCMonth()] + ' a las ' + horaTxt(p.getUTCHours()) + '? 🗓️',
    recordatorio: (n, total, p) => 'Faltan ' + n + ' de ' + total + ' por marcar días. El plazo vence hoy a las ' + horaTxt(p.getUTCHours()) + '.',
    organiza: (x, total) => x
      ? 'No encontramos una fecha en la que pueda la mayoría. ¿Prefieres hacer el plan con quienes pueden el ' + corta(x.d) + ' de ' + MSL[x.d.getUTCMonth()] + ' (' + x.n + ' de ' + total + ') o buscar otra semana?'
      : 'No encontramos una fecha en la que pueda la mayoría. ¿Buscamos otra semana?',
  };

  // Plazo del nivel 2: 24 h desde el mensaje, redondeado hacia arriba a la hora en punto (el texto dice «a las 6:00 p. m.»)
  function plazoDe(ahora, c) {
    const p = new Date(ahora.getTime() + c.plazo_h * 36e5);
    if (p.getUTCMinutes() || p.getUTCSeconds() || p.getUTCMilliseconds()) { p.setUTCMinutes(0, 0, 0); p.setUTCHours(p.getUTCHours() + 1); }
    return p;   // reloj de pared
  }

  function decidir(e, cfg) {
    const c = Object.assign({}, DEF, cfg || {});
    Object.keys(DEF).forEach((k) => { c[k] = Number(c[k]); if (!isFinite(c[k])) c[k] = DEF[k]; });
    const ahora = pared(e && e.ahora ? e.ahora : Date.now());
    const total = Number(e && e.total), ronda = Number(e && e.ronda) || 1, marcas = [];
    const R = (o) => Object.assign({ ok: true, fechas: [], seguir_w1: false, dia_w1: false, a_persona: false, mensajes: [], marcas, motivo: '' }, o);
    const escalar = (motivo) => R({ ok: false, nivel: 'escalar', motivo, a_persona: true });

    // Puerta 1 · datos que sirven
    if (!isFinite(total) || total < 1) return escalar('sin_total');
    const crudos = leerConteos(e.conteos, ahora);
    if (!crudos.length) return escalar('sin_conteos');
    if (crudos.some((x) => x.total && Number(x.total) !== total)) return escalar('total_distinto');
    let ds = crudos.map((x) => ({ d: deIso(x.fecha), n: Number(x.n), org: x.con_organiza !== false }))
      .filter((x) => x.d && isFinite(x.n) && x.n >= 0);
    if (ds.some((x) => x.n > total)) return escalar('conteo_mayor_que_total');
    // Puerta 2 · tamaño del parche (se marca, no frena: foco 3 a 6)
    if (total < 3) marcas.push('parche_menor_de_3');
    if (total > 6) marcas.push('parche_mayor_de_6');
    // Puerta 3 · anticipación (d7: 24 h). Se mide hasta la primera hora posible del día: la más temprana de las franjas marcadas
    // (sin franjas, la tarde, como la consola). Las fechas pasadas quedan fuera siempre
    const fr = leerFranjas(e.franjas), abierta = fr.length >= 2;
    const h0 = fr.length ? Math.min.apply(null, fr.map((f) => INICIO[f])) : INICIO.tarde;
    const antes = ds.length;
    ds = ds.filter((x) => (x.d.getTime() - 12 * 36e5 + h0 * 36e5 - ahora.getTime()) / 36e5 >= c.anticipacion_h);   // d es mediodía
    if (ds.length < antes) marcas.push('fechas_fuera_por_anticipacion');
    ds.sort((a, b) => a.d - b.d);

    // Puerta 4 · nivel 0: hay fechas en las que pueden todos
    const todos = ds.filter((x) => x.n === total).slice(0, c.max_fechas);
    // Las fechas van en la encuesta /dia de W1 (la misma de la consola); aquí solo la franja, si quedó abierta
    if (todos.length) return R({ nivel: 0, motivo: 'todos_pueden', fechas: todos.map((x) => iso(x.d)), seguir_w1: true, dia_w1: true,
      mensajes: abierta ? [{ paso: '/agenda_franja', texto: '', encuesta: TXT.franja(fr) }] : [] });
    // Puerta 5 · nivel 1: todos menos uno, con quien organiza y con el piso de personas
    const cerca = ds.filter((x) => x.org && x.n >= total - 1 && x.n >= c.piso)
      .sort((a, b) => b.n - a.n || a.d - b.d).slice(0, c.max_fechas).sort((a, b) => a.d - b.d);
    if (cerca.length) {
      const m = [{ paso: '/agenda_cerca', texto: TXT.cercaTexto(), encuesta: TXT.cerca(cerca, total) }];   // texto y luego encuesta
      if (abierta) m.push({ paso: '/agenda_franja', texto: '', encuesta: TXT.franja(fr) });
      return R({ nivel: 1, motivo: 'todos_menos_uno', fechas: cerca.map((x) => iso(x.d)), seguir_w1: true, dia_w1: false, mensajes: m });
    }
    // Puerta 6 · nivel 2: una sola ronda extra
    if (ronda < 2) {
      const p = plazoDe(ahora, c);
      return R({ nivel: 2, motivo: 'sin_quorum_ronda_1', plazo: new Date(p.getTime() + BOG).toISOString(), mensajes: [{ paso: '/agenda_ronda', texto: TXT.ronda(p) }],
        recordatorio_hora: horaTxt(p.getUTCHours()) });
    }
    // Puerta 7 · nivel 3: a una persona, con el texto listo para quien organiza (no al grupo)
    const mejor = ds.filter((x) => x.org && x.n > 0).sort((a, b) => b.n - a.n || a.d - b.d)[0];
    return R({ nivel: 3, motivo: 'sin_quorum_ronda_2', a_persona: true, fechas: mejor ? [iso(mejor.d)] : [],
      mensajes: [{ paso: '/agenda_organiza', texto: TXT.organiza(mejor, total), a_quien: 'organiza' }] });
  }
  return { decidir, leerLinea, leerFranjas, plazoDe, TXT, DEF, INICIO };
})();
if (typeof module !== 'undefined') module.exports = AGENDA;
