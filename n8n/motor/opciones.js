// Sintonía · E1.5 · W1: de la respuesta de `proponer_ia` a la secuencia de mensajes del grupo (v0.2, 28/11/2026, noche).
// v0.2 · d4 (dec. equipo 28/11, noche, opción B): `/opcion_n` sale sola, armada solo con campos del inventario: sin el «por qué»
//   de Gemini y con el precio desde `costo_aprox` de las paradas (un solo valor por persona; si falta uno, no va precio).
//   El título se queda: es la misma etiqueta de la encuesta para votar. `/opcion_n` nunca pasa por el Redactor.
//   Diferencia de texto frente a E1: se declara en la comparación (como `/ingreso`). Con `opcion_n: 'consola'` sale como en E1.
// Misma secuencia y mismos textos que la consola 2.16.0 (piloto/mago.html, paso «Enviar las opciones y la encuesta»):
//   /opciones → /opcion_1 → /opcion_2 → /opcion_3 → /dia (solo con 2 o más fechas) → /encuesta (nativa de WhatsApp).
// El evento `msg_opciones` va con la encuesta del plan, como `MARCA['/encuesta']` en la consola.
// Se pega en el nodo Code «Armar mensajes» de W1 DESPUÉS de snippets/sintonia-e1.js (usa SINTONIA) y se prueba con
// `node n8n/motor/prueba-opciones.js`. Sin claves, nombres ni números: los datos entran por los argumentos.
const OPCIONES = (() => {
  // Extrae del texto de la plantilla las líneas con datos (el bloque que el Redactor no ve). Igual que motor/ensayo-voz.js.
  const DATO = /\d|https?:\/\/|\b(Dónde|Cuándo|Salida|Aprox|Mapa|Cómo llegar|Privacidad)\b/;
  const EMOJI_FIN = /\s*\p{Extended_Pictographic}[\p{Extended_Pictographic}\u200d\ufe0f\u{1F3FB}-\u{1F3FF}]*\s*$/u;
  function bloque(t, valores) {
    valores = valores || [];
    return String(t || '').split('\n').flatMap((l) => l.split(/(?<=[.!?])\s+(?=[¡¿\p{Lu}])/u))
      .map((x) => x.replace(EMOJI_FIN, '').trim()).filter((x) => x && (DATO.test(x) || valores.some((v) => v && x.includes(v))));
  }

  // La respuesta del backend puede llegar como objeto o como texto (HTTP Request de n8n con `neverError`).
  function normalizar(r) {
    let d = r || {};
    if (typeof d.data === 'string') { try { d = JSON.parse(d.data); } catch (e) { return { ok: false, error: 'respuesta_no_json', opciones: [] }; } }
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return { ok: false, error: 'respuesta_no_json', opciones: [] }; } }
    const ops = Array.isArray(d.opciones) ? d.opciones : [];
    return { ok: d.ok === true, error: d.ok === true ? '' : String(d.error || 'error_desconocido'), opciones: ops.slice(0, 3) };
  }

  // 'AAAA-MM-DD' o 'AAAA/MM/DD', separadas por coma o espacio → 'AAAA/MM/DD, …' (forma de la disponibilidad en la consola)
  function fechasTxt(f) {
    const l = (Array.isArray(f) ? f : String(f || '').split(/[,\s]+/)).map((s) => String(s).trim()).filter((s) => /^\d{4}[-/]\d{2}[-/]\d{2}$/.test(s));
    return l.map((s) => s.replace(/-/g, '/')).join(', ');
  }

  /**
   * @param {object} x  { plan_id, grupo_id?, respuesta (de proponer_ia), fechas? ('AAAA-MM-DD, …'), redactar? (bool) }
   * @returns {{ ok, motivo, n_opciones, fechas, mensajes: [{ paso, texto, encuesta, evento_msg, redactar }] }}
   *   `encuesta` va como texto JSON { q, ops, multi } (entrada de SW · Enviar). `redactar` = entrada de SW · Redactar o null.
   */
  // d4 = B: precio con un solo valor desde el inventario (suma de las paradas; si una no tiene costo, no hay precio)
  function precioInventario(paradas) {
    const ps = Array.isArray(paradas) ? paradas : [];
    if (!ps.length) return '';
    let total = 0;
    for (const q of ps) {
      const v = SINTONIA.precioUno ? SINTONIA.precioUno(q && q.costo_aprox) : '';
      const n = Number(String(v || '').replace(/[^\d]/g, ''));
      if (!/^\$/.test(String(v || '')) || !isFinite(n) || n < 1000) return '';
      total += n;
    }
    return '$' + total.toLocaleString('es-CO');
  }
  const soloInventario = (ops) => ops.map((o) => Object.assign({}, o, { por_que: '', presupuesto_aprox: precioInventario(o.paradas) }));

  function armar(x) {
    x = x || {};
    const r = normalizar(x.respuesta);
    const inventario = String(x.opcion_n || 'inventario') !== 'consola';
    const opsTexto = inventario ? soloInventario(r.opciones) : r.opciones;
    const base = { ok: false, motivo: '', n_opciones: r.opciones.length, fechas: '', mensajes: [] };
    if (!r.ok) return Object.assign(base, { motivo: 'proponer_ia_fallo:' + r.error });
    if (!r.opciones.length) return Object.assign(base, { motivo: 'sin_opciones' });
    const f = fechasTxt(x.fechas);
    const grupo = { grupo_id: x.grupo_id || 'G', disponibilidad: f ? 'fechas: ' + f : '', miembros: [] };
    const plan = { plan_id: x.plan_id, grupo_id: grupo.grupo_id, estado: 'votando', opciones: r.opciones };
    const ctx = { plan, grupo };
    const ctxOpcion = { plan: Object.assign({}, plan, { opciones: opsTexto }), grupo };
    const variasF = (x.incluir_dia !== false) && SINTONIA.fechasPlan(grupo).length > 1;
    const pasos = ['/opciones', '/opcion_1', '/opcion_2', '/opcion_3'].concat(variasF ? ['/dia'] : []).concat(['/encuesta']);
    const titulos = Object.fromEntries(SINTONIA.comandos.map((c) => [c.cmd, c.titulo]));
    const valores = r.opciones.flatMap((o) => [o.titulo].concat((o.paradas || []).map((p) => p.nombre)));
    const mensajes = [];
    for (const cmd of pasos) {
      const esOpcion = /^\/opcion_\d$/.test(cmd);
      const t = SINTONIA.texto(cmd, esOpcion ? ctxOpcion : ctx);
      if (!t) continue;   // /opcion_3 con 2 opciones: la consola tampoco lo manda
      if (SINTONIA.tieneCorchetes(t)) return Object.assign(base, { motivo: 'corchetes:' + cmd, mensajes: [] });   // n8n.N3
      const texto = (t.txts || []).join('\n');
      const encuesta = t.poll ? JSON.stringify(t.poll) : '';
      if (!texto && !encuesta) continue;
      // Solo los textos pasan por el Redactor; las encuestas salen del snippet tal cual (agentes/contrato.md §1)
      const red = x.redactar && texto && !(inventario && esOpcion) ? { tipo: cmd, a_quien: 'grupo', carril: 'datos', momento: titulos[cmd] || cmd,
        describe: 'los datos del mensaje, sin los valores', bloque_json: JSON.stringify(bloque(texto, valores)), plantilla: texto,
        plan_id: x.plan_id, flujo: 'W1', req_id: SINTONIA.reqId(x.plan_id, 'redactar', cmd.slice(1)) } : null;
      mensajes.push({ paso: cmd, texto, encuesta, evento_msg: cmd === '/encuesta' ? 'msg_opciones' : '', redactar: red });
    }
    if (!mensajes.some((m) => m.paso === '/encuesta')) return Object.assign(base, { motivo: 'sin_encuesta', mensajes: [] });
    return Object.assign(base, { ok: true, fechas: f, opcion_n: inventario ? 'inventario' : 'consola', mensajes });
  }

  return { armar, normalizar, bloque, fechasTxt, precioInventario, version: '0.2' };
})();
if (typeof module !== 'undefined') module.exports = OPCIONES;
