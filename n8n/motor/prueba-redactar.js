// Prueba de n8n/motor/redactar.js (v0.6) sin red: las respuestas de Gemini son simuladas. Casos P2.1–P2.6 de n8n/PLAN-pruebas.md y más.
// Datos ficticios. n = 0: verificación técnica, no resultado. Uso: node n8n/motor/prueba-redactar.js → tiene que terminar en ✓
const R = require('./redactar.js');
const CFG = { activo: 'true', modelo_redactor: 'modelo-a', modelo_revisor: 'modelo-b', max_ms: 10000 };
const CONF = ['Dónde: Café Ficticio (Barrio Prueba)', 'Cuándo: sábado 6 de diciembre, 7:00 p. m.', 'Salida sugerida: 6:15 p. m.'];
const PL_CONF = '¡Hay plan! Plan de prueba 🙌\n' + CONF.join('\n') + '\nEn el evento del grupo marquen si van.';
const gem = (o) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: typeof o === 'string' ? o : JSON.stringify(o) }] } }] });
const msg = (tipo, extra) => Object.assign({ tipo, a_quien: 'grupo', bloque: { lineas: CONF, describe: 'lugar, día y hora y salida' },
  plantilla: PL_CONF, plan_id: 'P-PRUEBA', flujo: 'W3', req_id: 'e15_prueba', momento: 'confirmar el plan elegido' }, extra || {});

function correr(x, redactor, revisor, cfg) {
  const e = R.preparar(x, Object.assign({}, CFG, cfg));
  if (!e.redactar) return Object.assign(R.cerrar(e, null, CFG), { e });
  R.trasRedactor(e, redactor);
  return Object.assign(R.cerrar(e, e.revisar ? revisor : null, CFG), { e });
}
const BUENO = gem({ texto: '¡Hay plan, parche! 🙌\n@@BLOQUE@@\nEn el evento del grupo marquen si van.' });
const OK = gem({ veredicto: 'ok', motivo: 'ninguno' });
const PARTES = [
  { momento: 'mensaje 1 de 3', plantilla: '¡Hay plan! Café 🙌\nDónde: Café Ficticio', bloque: { lineas: ['Dónde: Café Ficticio'] } },
  { plantilla: 'Cuándo: sábado 7:00 p. m.\nSalida sugerida: 6:15 p. m.', bloque: { lineas: ['Cuándo: sábado 7:00 p. m.', 'Salida sugerida: 6:15 p. m.'] } },
  { plantilla: 'En el evento marquen si van.', bloque: { lineas: [] } },
];
const lote = () => R.prepararLote(msg('/recordatorio', { partes: PARTES }), CFG);
const TRES = gem({ textos: ['¡Hay plan, parche! 🙌\n@@BLOQUE@@', '@@BLOQUE@@', 'Marquen en el evento si van.'] });
const OK3 = gem({ veredicto: 'ok', motivo: 'ninguno', parte: 0 });
function correrLote(redactor, revisor, atraso) {
  const [e] = lote(); if (atraso) e.t0 -= atraso;
  R.trasRedactor(e, redactor);
  return R.cerrar(e, e.revisar ? revisor : null, Object.assign({}, CFG, { max_ms: 30000 }));
}

const casos = [
  ['P2.1 carril seguridad', () => correr(msg('/humano', { bloque: { lineas: [] }, plantilla: 'Ya le aviso a alguien del equipo.' }), BUENO, OK),
    (r) => r.origen === 'plantilla' && r.fila.revisor === 'no_corrio' && r.fila.guardas === 'no_corrio' && r.fila.motivo_plantilla === 'seguridad'],
  ['P2.2a Redactor con error HTTP', () => correr(msg('/recordatorio'), { error: { message: 'timeout' } }, OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_error' && r.fila.revisor === 'no_corrio'],
  ['P2.2b Redactor con otra forma', () => correr(msg('/recordatorio'), gem({ texto: 'x', nota: 'y' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_formato'],
  ['P2.2c Redactor con texto suelto', () => correr(msg('/recordatorio'), gem('Hola parche'), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_formato'],
  ['P2.2d Redactor bloqueado por seguridad del proveedor', () => correr(msg('/recordatorio'), { candidates: [{ finishReason: 'SAFETY' }] }, OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_bloqueado'],
  ['P2.3 dos emojis', () => correr(msg('/recordatorio'), gem({ texto: '@@BLOQUE@@ Lleguen temprano 🎉🙌' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas.includes('emoji') && r.fila.revisor === 'no_corrio'],
  ['P2.3b hora cambiada', () => correr(msg('/recordatorio'), gem({ texto: '@@BLOQUE@@\nLleguen a las 8:00 p. m.' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas.includes('dato_ajeno_hora')],
  ['P2.3c sin marcador', () => correr(msg('/recordatorio'), gem({ texto: '¡Hay plan! Nos vemos.' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas.includes('bloque_falta')],
  ['P2.4 Revisor falla · dos_ideas', () => correr(msg('/recordatorio'), BUENO, gem({ veredicto: 'falla', motivo: 'dos_ideas' })),
    (r) => r.origen === 'plantilla' && r.fila.revisor === 'falla' && r.fila.motivo_revisor === 'dos_ideas' && r.fila.motivo_plantilla === 'revisor'],
  ['P2.5 todo ok', () => correr(msg('/recordatorio'), BUENO, OK),
    (r) => r.origen === 'redactor' && r.texto === '¡Hay plan, parche! 🙌\n' + CONF.join('\n') + '\nEn el evento del grupo marquen si van.'
      && r.fila.revisor === 'ok' && r.fila.modelo_redactor === 'modelo-a' && r.fila.modelo_revisor === 'modelo-b' && r.fila.sha_texto.length === 64],
  ['P2.6a Revisor con otra forma', () => correr(msg('/recordatorio'), BUENO, gem({ veredicto: 'ok', motivo: '', texto: 'mejor así' })),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'formato'],
  ['P2.6b Revisor ok con motivo', () => correr(msg('/recordatorio'), BUENO, gem({ veredicto: 'ok', motivo: 'presion' })),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'formato'],
  ['P2.6c Revisor con motivo fuera de lista', () => correr(msg('/recordatorio'), BUENO, gem({ veredicto: 'falla', motivo: 'me_gusta' })),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'formato'],
  ['P2.6d Revisor caído', () => correr(msg('/recordatorio'), BUENO, { error: { message: '500' } }),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'error'],
  // ── Carriles y reglas del 27/11 ──
  ['reprogramar no redacta (cambia día u hora)', () => correr(msg('/reprogramar'), BUENO, OK),
    (r) => r.origen === 'plantilla' && r.fila.motivo_plantilla === 'cambio' && r.e.entrada_redactor === undefined],
  ['encuesta no redacta', () => correr(msg('/encuesta'), BUENO, OK), (r) => r.origen === 'plantilla' && r.fila.motivo_plantilla === 'encuesta'],
  ['tipo desconocido no redacta', () => correr(msg('/inventado'), BUENO, OK), (r) => r.origen === 'plantilla' && r.fila.carril === 'plantilla'],
  ['pedir carril seguridad gana', () => correr(msg('/todos', { carril: 'seguridad', bloque: { lineas: [] }, plantilla: 'Ya estamos todos. ¡Disfruten! 🙌' }), BUENO, OK),
    (r) => r.origen === 'plantilla' && r.fila.carril === 'seguridad'],
  ['apagado', () => correr(msg('/recordatorio'), BUENO, OK, { activo: 'false' }), (r) => r.origen === 'plantilla' && r.fila.motivo_plantilla === 'apagado'],
  ['sin plantilla escala', () => correr(msg('/recordatorio', { plantilla: '' }), BUENO, OK), (r) => r.escalar && r.motivo_escalar === 'sin_texto'],
  ['plantilla con corchete escala', () => correr(msg('/encuesta', { plantilla: '¿Cuál? [opciones]' }), BUENO, OK), (r) => r.escalar && r.motivo_escalar === 'corchete' && r.texto === ''],
  ['a tiempo → redactor', () => correr(msg('/recordatorio'), BUENO, OK, {}), (r) => r.origen === 'redactor'],
  // ── Lo que ve el modelo ──
  ['el Redactor no ve los valores', () => R.preparar(msg('/recordatorio'), CFG),
    (e) => { const s = JSON.stringify(R.cuerpoRedactor(e, 'reglas')); return !CONF.some((l) => s.includes(l)) && !s.includes('P-PRUEBA') && s.includes('@@BLOQUE@@'); }],
  ['el Redactor no recibe llaves', () => R.preparar(msg('/recordatorio', { momento: 'confirmar {{plan}}' }), CFG),
    (e) => !/[{}]/.test(e.entrada_redactor.momento + e.entrada_redactor.referencia + e.entrada_redactor.bloque.describe)
      && !JSON.stringify(R.cuerpoRedactor(e, 'usa {{bloque}}').systemInstruction).includes('{{')],
  ['referencia sin valores', () => R.referenciaDe(PL_CONF, CONF), (t) => t === '¡Hay plan! Plan de prueba 🙌\n@@BLOQUE@@\nEn el evento del grupo marquen si van.'],
  ['referencia vacía si una línea no está', () => R.referenciaDe(PL_CONF, ['Dónde: Otro sitio']), (t) => t === ''],
  ['el Revisor sí ve el bloque y la plantilla de E1, no la entrada del Redactor', () => { const e = R.preparar(msg('/recordatorio'), CFG); R.trasRedactor(e, BUENO); return e; },
    (e) => { const c = R.cuerpoRevisor(e, 'reglas'); const u = JSON.parse(c.contents[0].parts[0].text); const s = JSON.stringify(c);
      return s.includes(CONF[0]) && u.referencia_e1 === e.plantilla && !('referencia' in u) && !s.includes(R.MARCADOR) && !s.includes('P-PRUEBA'); }],
  ['la fila no guarda texto', () => correr(msg('/recordatorio'), BUENO, OK),
    (r) => !JSON.stringify(r.fila).includes('Café Ficticio') && !JSON.stringify(r.fila).includes('Hay plan')],
  ['persona: marca tu', () => correr(msg('/retro', { a_quien: 'persona', bloque: { lineas: [] }, plantilla: '¿Cómo les fue? Una palabra basta.' }),
    gem({ texto: 'Soy Sintonía, su +1 de confianza. ¿Cómo les fue?' }), OK), (r) => r.origen === 'plantilla' && r.fila.guardas.includes('marca')],
  // ── v0.5: /en_casa solo plantilla (dec. equipo, 28/11, noche) ──
  ['v0.5 /en_casa nunca pasa por el Redactor', () => R.preparar(msg('/en_casa', { a_quien: 'persona', bloque: { lineas: [] }, plantilla: '¿Ya en casa? Con un «ya en casa» basta.' }), CFG),
    (e) => R.carrilDe('/en_casa') === 'plantilla' && e.motivo_plantilla === 'piso_seguridad' && e.entrada_redactor === undefined],
  // ── v0.6 · d4.4 (dec. equipo 29/11): el carril 2 sale siempre con la plantilla de E1, sin llamar a Gemini ──
  ...['/confirmado', '/hoy', '/salida', '/opcion_1', '/opcion_2', '/opcion_3', '/opcion_n'].map((t) => [`v0.6 d4.4 ${t} con el Redactor encendido → plantilla`,
    () => correr(msg(t, { redactar: true }), BUENO, OK),
    (r) => r.origen === 'plantilla' && r.fila.carril === 'plantilla' && r.fila.motivo_plantilla === 'carril_2' && r.e.redactar === false && r.e.entrada_redactor === undefined
      && r.texto === PL_CONF && r.fila.revisor === 'no_corrio' && r.fila.guardas === 'no_corrio']),
  ['v0.6 d4.4 pedir carril datos o social no lo saca del carril 2', () => [R.carrilDe('/hoy', 'datos'), R.carrilDe('/salida', 'social'), R.carrilDe('/confirmado', '')],
    (c) => c.every((x) => x === 'plantilla')],
  ['v0.6 d4.4 /confirmado en 3 mensajes → los 3 de plantilla sin llamar', () => { const [e] = R.prepararLote(msg('/confirmado', { partes: PARTES }), CFG);
      return Object.assign(R.cerrar(e, null, CFG), { e }); },
    (r) => !r.e.redactar && r.e.entrada_redactor === undefined && r.origen === 'plantilla' && !r.escalar && r.textos.length === 3
      && r.textos[1] === PARTES[1].plantilla && r.filas.every((f) => f.motivo_plantilla === 'carril_2')],
  ['v0.6 d4.4 los tipos con Redactor (carril 1 y social) siguen igual', () => [R.carrilDe('/recordatorio'), R.carrilDe('/todos'), R.carrilDe('/opciones'), R.carrilDe('/empate')],
    (c) => c[0] === 'datos' && c[1] === 'social' && c[2] === 'datos' && c[3] === 'datos'],
  // ── ag.F1-c: tipo_parche (puesto por código, vacío si no hay señal) ──
  ['ag.F1-c tipo_parche válido pasa al Redactor', () => R.preparar(msg('/recordatorio', { tipo_parche: 'pareja' }), CFG),
    (e) => e.entrada_redactor.tipo_parche === 'pareja'],
  ['ag.F1-c tipo_parche vacío o desconocido queda sin señal', () => R.preparar(msg('/recordatorio', { tipo_parche: 'trabajo' }), CFG),
    (e) => e.entrada_redactor.tipo_parche === ''],
  // ── ag.F1-b v0.4: /confirmado en tres mensajes, UNA llamada al Redactor y UN Revisor (todo o nada) ──
  ['v0.4 un solo estado para los 3 mensajes', () => lote(), (ests) => ests.length === 1 && ests[0].lote && ests[0].partes.length === 3 && ests[0].redactar],
  ['v0.4 todo ok → 3 textos del Redactor', () => correrLote(TRES, OK3), (r) => r.origen === 'redactor' && r.textos.length === 3
    && r.textos[0] === '¡Hay plan, parche! 🙌\nDónde: Café Ficticio' && r.textos[1] === 'Cuándo: sábado 7:00 p. m.\nSalida sugerida: 6:15 p. m.'
    && r.textos[2] === 'Marquen en el evento si van.' && r.filas.length === 3 && r.filas.every((f) => f.origen === 'redactor' && f.revisor === 'ok')],
  ['v0.4 los ms van solo en la primera fila', () => correrLote(TRES, OK3, 5000),
    (r) => r.filas[0].ms_redactor >= 5000 && r.filas[1].ms_redactor === 0 && r.filas[2].ms_revisor === 0],
  ['v0.4 Revisor falla en la parte 2 → los 3 de plantilla', () => correrLote(TRES, gem({ veredicto: 'falla', motivo: 'dos_ideas', parte: 2 })),
    (r) => r.origen === 'plantilla' && r.parte_revisor === 2 && r.textos[0] === PARTES[0].plantilla && r.textos[2] === PARTES[2].plantilla
      && r.filas.every((f) => f.origen === 'plantilla' && f.motivo_revisor === 'dos_ideas' && f.motivo_plantilla === 'revisor')],
  ['v0.4 Revisor con parte fuera de rango sigue fallando', () => correrLote(TRES, gem({ veredicto: 'falla', motivo: 'presion', parte: 9 })),
    (r) => r.origen === 'plantilla' && r.parte_revisor === 0 && r.filas[0].motivo_revisor === 'presion'],
  ['v0.4 Revisor sin parte → formato', () => correrLote(TRES, OK),
    (r) => r.origen === 'plantilla' && r.filas[0].motivo_revisor === 'formato'],
  ['v0.4 Redactor con 2 textos → formato, sin Revisor', () => correrLote(gem({ textos: ['@@BLOQUE@@', '@@BLOQUE@@'] }), OK3),
    (r) => r.origen === 'plantilla' && r.filas[0].guardas === 'redactor_formato' && r.filas[0].revisor === 'no_corrio'],
  ['v0.4 Redactor con el campo viejo (texto) → formato', () => correrLote(gem({ texto: '@@BLOQUE@@' }), OK3),
    (r) => r.origen === 'plantilla' && r.filas[0].guardas === 'redactor_formato'],
  ['v0.4 guarda falla en el mensaje 2 → no se llama al Revisor', () => correrLote(gem({ textos: ['¡Hay plan, parche! 🙌\n@@BLOQUE@@', '@@BLOQUE@@ 🎉🙌', 'Marquen en el evento si van.'] }), OK3),
    (r) => r.origen === 'plantilla' && r.filas[0].guardas.startsWith('p2:') && r.filas[0].guardas.includes('emoji') && r.filas[0].revisor === 'no_corrio'],
  ['v0.4 marcador donde no hay bloque (mensaje 3) → guarda', () => correrLote(gem({ textos: ['@@BLOQUE@@', '@@BLOQUE@@', 'Marquen. @@BLOQUE@@'] }), OK3),
    (r) => r.origen === 'plantilla' && r.filas[0].guardas.includes('p3:')],
  ['v0.4 más de 30 s → los 3 de plantilla por tiempo', () => correrLote(TRES, OK3, 31000),
    (r) => r.origen === 'plantilla' && r.filas.every((f) => f.revisor === 'tiempo')],
  ['v0.4 una parte sin plantilla → no redacta y escala', () => { const p = PARTES.map((x) => Object.assign({}, x)); p[1].plantilla = '';
      const [e] = R.prepararLote(msg('/recordatorio', { partes: p }), CFG); return Object.assign(R.cerrar(e, null, CFG), { e }); },
    (r) => !r.e.redactar && r.escalar && r.motivo_escalar === 'sin_texto' && r.texto === '' && r.textos[0] === PARTES[0].plantilla],
  ['v0.4 apagado → los 3 de plantilla sin llamar', () => { const [e] = R.prepararLote(msg('/recordatorio', { partes: PARTES }), Object.assign({}, CFG, { activo: 'false' }));
      return R.cerrar(e, null, CFG); }, (r) => r.origen === 'plantilla' && !r.escalar && r.textos.length === 3 && r.filas[0].motivo_plantilla === 'apagado'],
  ['v0.4 el Redactor ve 3 partes sin valores y el esquema pide 3 textos', () => { const [e] = lote(); return R.cuerpoRedactor(e, 'reglas'); },
    (c) => { const u = JSON.parse(c.contents[0].parts[0].text); const s = JSON.stringify(c); const esq = c.generationConfig.responseSchema.properties.textos;
      return u.partes.length === 3 && esq.minItems === 3 && esq.maxItems === 3 && !s.includes('Café Ficticio') && !s.includes('6:15')
        && u.partes[0].momento.includes('1 de 3') && u.partes[2].bloque.presente === false && c.systemInstruction.parts[0].text.includes('3 mensajes'); }],
  ['v0.4 el Revisor ve los 3 con valores y E1, no la entrada del Redactor', () => { const [e] = lote(); R.trasRedactor(e, TRES); return R.cuerpoRevisor(e, 'reglas'); },
    (c) => { const u = JSON.parse(c.contents[0].parts[0].text); const s = JSON.stringify(c);
      return u.mensajes.length === 3 && s.includes('Café Ficticio') && u.mensajes[1].referencia_e1 === PARTES[1].plantilla && !('partes' in u)
        && !s.includes(R.MARCADOR) && c.generationConfig.responseSchema.required.includes('parte'); }],
  ['v0.4 la fila del lote no guarda texto', () => correrLote(TRES, OK3), (r) => !JSON.stringify(r.filas).includes('Café Ficticio') && !JSON.stringify(r.filas).includes('Hay plan')],
];

let malos = 0;
for (const [n, f, ok] of casos) {
  let r, bien;
  try { r = f(); bien = !!ok(r); } catch (e) { bien = false; r = e.stack; }
  if (!bien) { malos++; console.log('✗', n, '\n ', JSON.stringify(r && r.fila ? r.fila : r)); }
}
// Tiempo: ag.F1-a = 30 s (15 s pasa, 31 s cae a plantilla)
{ const cfg30 = Object.assign({}, CFG, { max_ms: 30000 });
  const eOk = R.preparar(msg('/recordatorio'), cfg30); eOk.t0 -= 15000; R.trasRedactor(eOk, BUENO); const rOk = R.cerrar(eOk, OK, cfg30);
  if (rOk.origen !== 'redactor') { malos++; console.log('✗ tiempo 15s <= 30s', JSON.stringify(rOk.fila)); }
  const e = R.preparar(msg('/recordatorio'), cfg30); e.t0 -= 31000; R.trasRedactor(e, BUENO); const r = R.cerrar(e, OK, cfg30);
  if (!(r.origen === 'plantilla' && r.fila.revisor === 'tiempo')) { malos++; console.log('✗ tiempo > 30s', JSON.stringify(r.fila)); } }
console.log(malos ? `✗ ${malos} de ${casos.length + 2} fallaron` : `✓ ${casos.length + 2} casos (n = 0, respuestas simuladas)`);
process.exit(malos ? 1 : 0);
