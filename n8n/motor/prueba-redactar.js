// Prueba de n8n/motor/redactar.js sin red: las respuestas de Gemini son simuladas. Casos P2.1–P2.6 de n8n/PLAN-pruebas.md y más.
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

const casos = [
  ['P2.1 carril seguridad', () => correr(msg('/humano', { bloque: { lineas: [] }, plantilla: 'Ya le aviso a alguien del equipo.' }), BUENO, OK),
    (r) => r.origen === 'plantilla' && r.fila.revisor === 'no_corrio' && r.fila.guardas === 'no_corrio' && r.fila.motivo_plantilla === 'seguridad'],
  ['P2.2a Redactor con error HTTP', () => correr(msg('/confirmado'), { error: { message: 'timeout' } }, OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_error' && r.fila.revisor === 'no_corrio'],
  ['P2.2b Redactor con otra forma', () => correr(msg('/confirmado'), gem({ texto: 'x', nota: 'y' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_formato'],
  ['P2.2c Redactor con texto suelto', () => correr(msg('/confirmado'), gem('Hola parche'), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_formato'],
  ['P2.2d Redactor bloqueado por seguridad del proveedor', () => correr(msg('/confirmado'), { candidates: [{ finishReason: 'SAFETY' }] }, OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas === 'redactor_bloqueado'],
  ['P2.3 dos emojis', () => correr(msg('/confirmado'), gem({ texto: '@@BLOQUE@@ Lleguen temprano 🎉🙌' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas.includes('emoji') && r.fila.revisor === 'no_corrio'],
  ['P2.3b hora cambiada', () => correr(msg('/confirmado'), gem({ texto: '@@BLOQUE@@\nLleguen a las 8:00 p. m.' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas.includes('dato_ajeno_hora')],
  ['P2.3c sin marcador', () => correr(msg('/confirmado'), gem({ texto: '¡Hay plan! Nos vemos.' }), OK),
    (r) => r.origen === 'plantilla' && r.fila.guardas.includes('bloque_falta')],
  ['P2.4 Revisor falla · dos_ideas', () => correr(msg('/confirmado'), BUENO, gem({ veredicto: 'falla', motivo: 'dos_ideas' })),
    (r) => r.origen === 'plantilla' && r.fila.revisor === 'falla' && r.fila.motivo_revisor === 'dos_ideas' && r.fila.motivo_plantilla === 'revisor'],
  ['P2.5 todo ok', () => correr(msg('/confirmado'), BUENO, OK),
    (r) => r.origen === 'redactor' && r.texto === '¡Hay plan, parche! 🙌\n' + CONF.join('\n') + '\nEn el evento del grupo marquen si van.'
      && r.fila.revisor === 'ok' && r.fila.modelo_redactor === 'modelo-a' && r.fila.modelo_revisor === 'modelo-b' && r.fila.sha_texto.length === 64],
  ['P2.6a Revisor con otra forma', () => correr(msg('/confirmado'), BUENO, gem({ veredicto: 'ok', motivo: '', texto: 'mejor así' })),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'formato'],
  ['P2.6b Revisor ok con motivo', () => correr(msg('/confirmado'), BUENO, gem({ veredicto: 'ok', motivo: 'presion' })),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'formato'],
  ['P2.6c Revisor con motivo fuera de lista', () => correr(msg('/confirmado'), BUENO, gem({ veredicto: 'falla', motivo: 'me_gusta' })),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'formato'],
  ['P2.6d Revisor caído', () => correr(msg('/confirmado'), BUENO, { error: { message: '500' } }),
    (r) => r.origen === 'plantilla' && r.fila.motivo_revisor === 'error'],
  // ── Carriles y reglas del 27/11 ──
  ['reprogramar no redacta (cambia día u hora)', () => correr(msg('/reprogramar'), BUENO, OK),
    (r) => r.origen === 'plantilla' && r.fila.motivo_plantilla === 'cambio' && r.e.entrada_redactor === undefined],
  ['encuesta no redacta', () => correr(msg('/encuesta'), BUENO, OK), (r) => r.origen === 'plantilla' && r.fila.motivo_plantilla === 'encuesta'],
  ['tipo desconocido no redacta', () => correr(msg('/inventado'), BUENO, OK), (r) => r.origen === 'plantilla' && r.fila.carril === 'plantilla'],
  ['pedir carril seguridad gana', () => correr(msg('/todos', { carril: 'seguridad', bloque: { lineas: [] }, plantilla: 'Ya estamos todos. ¡Disfruten! 🙌' }), BUENO, OK),
    (r) => r.origen === 'plantilla' && r.fila.carril === 'seguridad'],
  ['apagado', () => correr(msg('/confirmado'), BUENO, OK, { activo: 'false' }), (r) => r.origen === 'plantilla' && r.fila.motivo_plantilla === 'apagado'],
  ['sin plantilla escala', () => correr(msg('/confirmado', { plantilla: '' }), BUENO, OK), (r) => r.escalar && r.motivo_escalar === 'sin_texto'],
  ['plantilla con corchete escala', () => correr(msg('/encuesta', { plantilla: '¿Cuál? [opciones]' }), BUENO, OK), (r) => r.escalar && r.motivo_escalar === 'corchete' && r.texto === ''],
  ['a tiempo → redactor', () => correr(msg('/confirmado'), BUENO, OK, {}), (r) => r.origen === 'redactor'],
  // ── Lo que ve el modelo ──
  ['el Redactor no ve los valores', () => R.preparar(msg('/confirmado'), CFG),
    (e) => { const s = JSON.stringify(R.cuerpoRedactor(e, 'reglas')); return !CONF.some((l) => s.includes(l)) && !s.includes('P-PRUEBA') && s.includes('@@BLOQUE@@'); }],
  ['el Redactor no recibe llaves', () => R.preparar(msg('/confirmado', { momento: 'confirmar {{plan}}' }), CFG),
    (e) => !/[{}]/.test(e.entrada_redactor.momento + e.entrada_redactor.referencia + e.entrada_redactor.bloque.describe)
      && !JSON.stringify(R.cuerpoRedactor(e, 'usa {{bloque}}').systemInstruction).includes('{{')],
  ['referencia sin valores', () => R.referenciaDe(PL_CONF, CONF), (t) => t === '¡Hay plan! Plan de prueba 🙌\n@@BLOQUE@@\nEn el evento del grupo marquen si van.'],
  ['referencia vacía si una línea no está', () => R.referenciaDe(PL_CONF, ['Dónde: Otro sitio']), (t) => t === ''],
  ['el Revisor sí ve el bloque y la plantilla de E1, no la entrada del Redactor', () => { const e = R.preparar(msg('/confirmado'), CFG); R.trasRedactor(e, BUENO); return e; },
    (e) => { const c = R.cuerpoRevisor(e, 'reglas'); const u = JSON.parse(c.contents[0].parts[0].text); const s = JSON.stringify(c);
      return s.includes(CONF[0]) && u.referencia_e1 === e.plantilla && !('referencia' in u) && !s.includes(R.MARCADOR) && !s.includes('P-PRUEBA'); }],
  ['la fila no guarda texto', () => correr(msg('/confirmado'), BUENO, OK),
    (r) => !JSON.stringify(r.fila).includes('Café Ficticio') && !JSON.stringify(r.fila).includes('Hay plan')],
  ['persona: marca tu', () => correr(msg('/en_casa', { a_quien: 'persona', bloque: { lineas: [] }, plantilla: '¿Ya en casa? Con un «ya en casa» basta.' }),
    gem({ texto: 'Soy Sintonía, su +1 de confianza. ¿Ya en casa?' }), OK), (r) => r.origen === 'plantilla' && r.fila.guardas.includes('marca')],
];

let malos = 0;
for (const [n, f, ok] of casos) {
  let r, bien;
  try { r = f(); bien = !!ok(r); } catch (e) { bien = false; r = e.stack; }
  if (!bien) { malos++; console.log('✗', n, '\n ', JSON.stringify(r && r.fila ? r.fila : r)); }
}
// Tiempo: un Redactor lento manda la plantilla
{ const e = R.preparar(msg('/confirmado'), CFG); e.t0 -= 11000; R.trasRedactor(e, BUENO); const r = R.cerrar(e, OK, CFG);
  if (!(r.origen === 'plantilla' && r.fila.revisor === 'tiempo')) { malos++; console.log('✗ tiempo', JSON.stringify(r.fila)); } }
console.log(malos ? `✗ ${malos} de ${casos.length + 1} fallaron` : `✓ ${casos.length + 1} casos (n = 0, respuestas simuladas)`);
process.exit(malos ? 1 : 0);
