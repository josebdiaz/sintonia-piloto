#!/usr/bin/env node
// Pruebas sin red de n8n/motor/continuidad.js (W2, W4 y W5 v2). Datos ficticios (n = 0, verificación técnica).
// Uso: node n8n/motor/prueba-continuidad.js
const assert = require('assert');
global.SINTONIA = require('../snippets/sintonia-e1.js');
global.CIERRE = require('./cierre.js');
const C = require('./continuidad.js');

let ok = 0;
function caso(nombre, fn) {
  try { fn(); ok++; console.log('  ✓', nombre); }
  catch (e) { console.error('  ✗', nombre, '\n   ', e.message); process.exitCode = 1; }
}
const OPS = [
  { titulo: 'Café y caminata en San Antonio', presupuesto_aprox: '$35.000', paradas: [{ nombre: 'Café Macondo', zona: 'San Antonio', direccion: 'Cra 6 #3-12' }] },
  { titulo: 'Tapas en Granada', presupuesto_aprox: '$50.000', hora_salida: '6:00 p. m.', paradas: [{ nombre: 'La Pérgola', zona: 'Granada', direccion: 'Av 9N #15-20' }] },
  { titulo: 'Helado en el Peñón', presupuesto_aprox: '$25.000', paradas: [{ nombre: 'Crepes Peñón', zona: 'El Peñón' }] },
];
const hora = (s) => new Date(s + '-05:00').toISOString();   // «2026-12-05T19:00» en Cali → ISO
const CORCHETE = /\[[^\]]+\]/;
const GRUPO = 'GRUPO_FICTICIO' + '@' + 'g.us';   // armado por partes para que no parezca un correo

// ── W2 ──
const VOTANDO = { ok: true, plan_id: 'p_001', estado: 'votando', n_invitados: 4, opciones: OPS };
const FILA2 = { plan_id: 'p_001', grupo_wa: GRUPO, estado: 'votando', t_publicado: hora('2026-12-01T10:00') };
const ENC = [{ encuesta_id: 'e1', plan_id: 'p_001', paso: '/encuesta', t_envio: hora('2026-12-01T10:00'),
  opciones: JSON.stringify(['Café y caminata en San Antonio', 'Tapas en Granada', 'Helado en el Peñón', 'Cualquiera me sirve', 'Ninguna me sirve']) }];
const voto = (enc, v, ops, h) => ({ accion: 'voto_encuesta', encuesta_id: enc, votante: v, hora: h, opciones: JSON.stringify(ops) });

console.log('Pruebas de continuidad.js v' + C.version);
caso('W2.1 antes de 2 h no hace nada', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: VOTANDO, encuestas: ENC, entradas: [], ahora_iso: hora('2026-12-01T11:30') });
  assert.strictEqual(r.accion, 'nada'); assert.strictEqual(r.motivo, 'aun_no');
});
caso('W2.2 a las 2 h con 1 de 4 votos: /recordatorio de la consola con conteo', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: VOTANDO, encuestas: ENC, ahora_iso: hora('2026-12-01T12:05'),
    entradas: [voto('e1', 'v1', ['Tapas en Granada'], hora('2026-12-01T10:30'))] });
  assert.strictEqual(r.accion, 'enviar'); assert.strictEqual(r.paso, '/recordatorio');
  assert.strictEqual(r.texto, 'Van 1 de 4 votos. ¿Cuál les suena más? Pueden votar en la encuesta de arriba ⏳');
  assert.strictEqual(r.evento_msg, 'recordatorio'); assert.ok(r.marcas.recordatorio_enviado); assert.strictEqual(r.redactar, null);
});
caso('W2.3 sin votos contados: sin «Van 0 de 4» (2.8.1)', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: VOTANDO, encuestas: ENC, entradas: [], ahora_iso: hora('2026-12-01T12:05') });
  assert.strictEqual(r.texto, '¿Cuál les suena más? Pueden votar en la encuesta de arriba ⏳');
});
caso('W2.4 ya votaron todos: marca sin escribir al grupo', () => {
  const e = ['v1', 'v2', 'v3', 'v4'].map((v) => voto('e1', v, ['Tapas en Granada'], hora('2026-12-01T10:30')));
  const r = C.recordatorio({ fila: FILA2, respuesta: VOTANDO, encuestas: ENC, entradas: e, ahora_iso: hora('2026-12-01T12:05') });
  assert.strictEqual(r.accion, 'marcar'); assert.strictEqual(r.motivo, 'todos_votaron');
});
caso('W2.5 una sola vez por plan', () => {
  const r = C.recordatorio({ fila: Object.assign({}, FILA2, { recordatorio_enviado: hora('2026-12-01T12:00') }), respuesta: VOTANDO, ahora_iso: hora('2026-12-01T13:00') });
  assert.strictEqual(r.accion, 'nada');
});
caso('W2.6 plan caído: marca caído y no escribe', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: Object.assign({}, VOTANDO, { estado: 'caido' }), ahora_iso: hora('2026-12-01T12:05') });
  assert.strictEqual(r.accion, 'marcar'); assert.strictEqual(r.marcas.estado, 'caido');
});
caso('W2.7 backend caído: avisa a una persona, nada al grupo', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: { ok: false, error: 'timeout' }, ahora_iso: hora('2026-12-01T12:05') });
  assert.strictEqual(r.accion, 'error'); assert.strictEqual(r.codigo, 'timeout'); assert.ok(/Pasar al mago/.test(r.motivo));
});
caso('W2.8 plan ya cerrado (N15): no recuerda', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: Object.assign({}, VOTANDO, { estado: 'cerrado' }), ahora_iso: hora('2026-12-01T12:05') });
  assert.strictEqual(r.accion, 'nada'); assert.strictEqual(r.motivo, 'no_votando');
});
caso('W2.9 con Redactor: sobre con el bloque de datos fijo', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: VOTANDO, encuestas: ENC, ahora_iso: hora('2026-12-01T12:05'), cfg: { redactar: 'true' },
    entradas: [voto('e1', 'v1', ['Tapas en Granada'], hora('2026-12-01T10:30'))] });
  assert.strictEqual(r.redactar.tipo, '/recordatorio'); assert.strictEqual(r.redactar.carril, 'datos'); assert.strictEqual(r.redactar.flujo, 'W2');
  assert.deepStrictEqual(JSON.parse(r.redactar.bloque_json), ['Van 1 de 4 votos.']);
  assert.strictEqual(r.redactar.plantilla, r.texto); assert.ok(/^e15_p_001_redactar_recordatorio/.test(r.redactar.req_id));
});
caso('W2.10 relojes cortos: recordatorio_min en Config', () => {
  const r = C.recordatorio({ fila: FILA2, respuesta: VOTANDO, encuestas: ENC, entradas: [], cfg: { recordatorio_min: '5' }, ahora_iso: hora('2026-12-01T10:06') });
  assert.strictEqual(r.accion, 'enviar');
});
caso('W2.11 relojes cortos por plan (n8n.N23): 2 h → 2 min solo con relojes = cortos', () => {
  const corta = Object.assign({}, FILA2, { relojes: 'cortos' });
  assert.strictEqual(C.recordatorio({ fila: corta, respuesta: VOTANDO, encuestas: ENC, entradas: [], ahora_iso: hora('2026-12-01T10:03') }).accion, 'enviar');
  assert.strictEqual(C.recordatorio({ fila: FILA2, respuesta: VOTANDO, encuestas: ENC, entradas: [], ahora_iso: hora('2026-12-01T10:03') }).motivo, 'aun_no');
  assert.strictEqual(C.recordatorio({ fila: corta, respuesta: VOTANDO, encuestas: ENC, entradas: [], cfg: { factor_corto: '12' }, ahora_iso: hora('2026-12-01T10:03') }).motivo, 'aun_no');
});

// ── W4 ──
const CERRADO = { ok: true, plan_id: 'p_001', estado: 'cerrado', elegida: 1, hora_encuentro: '2026-12-05 19:00', n_invitados: 4, n_apuntados: 0, opciones: OPS };
const FILA4 = { plan_id: 'p_001', grupo_wa: GRUPO, estado: 'confirmado', hora_encuentro: '2026-12-05 19:00', t_confirmado: hora('2026-12-03T10:00') };
const ENC_CP = [{ encuesta_id: 'cp1', plan_id: 'p_001', paso: '/checkpoint', t_envio: hora('2026-12-05T19:00'), opciones: JSON.stringify(['Ya llegué', 'Voy en camino', 'No voy a poder']) }];
const w4 = (fila, ahora, entradas, extra) => C.diaDelPlan(Object.assign({ fila, respuesta: CERRADO, encuestas: ENC_CP, entradas: entradas || [], ahora_iso: hora(ahora) }, extra || {}));
const F4cp = Object.assign({}, FILA4, { hoy_enviado: hora('2026-12-05T09:00'), checkpoint_enviado: hora('2026-12-05T19:00') });

caso('W4.1 a las 8:00 del día todavía no', () => { assert.strictEqual(w4(FILA4, '2026-12-05T08:00').motivo, 'aun_no'); });
caso('W4.2 a las 9:00: /hoy de la consola, sin corchetes y sin conteo si no hay apuntados', () => {
  const r = w4(FILA4, '2026-12-05T09:05');
  assert.strictEqual(r.accion, 'enviar'); assert.strictEqual(r.paso, '/hoy');
  assert.ok(r.texto.startsWith('¡Es hoy! Nos vemos a las 7:00'), r.texto); assert.ok(/La Pérgola/.test(r.texto));
  assert.ok(/Salida sugerida: 6:00 p\. m\./.test(r.texto), r.texto); assert.ok(!CORCHETE.test(r.texto)); assert.ok(r.marcas.hoy_enviado);
});
caso('W4.3 /hoy con apuntados del backend: «Van n confirmados»', () => {
  const r = w4(FILA4, '2026-12-05T09:05', [], { respuesta: Object.assign({}, CERRADO, { n_apuntados: 3 }) });
  assert.ok(r.texto.startsWith('¡Es hoy! Van 3 confirmados.'), r.texto);
});
caso('W4.4 después de /hoy, antes del encuentro: espera', () => {
  assert.strictEqual(w4(Object.assign({}, FILA4, { hoy_enviado: hora('2026-12-05T09:00') }), '2026-12-05T18:00').motivo, 'aun_no');
});
caso('W4.5 a la hora del encuentro: /checkpoint como encuesta nativa', () => {
  const r = w4(Object.assign({}, FILA4, { hoy_enviado: hora('2026-12-05T09:00') }), '2026-12-05T19:00');
  assert.strictEqual(r.paso, '/checkpoint'); assert.strictEqual(r.texto, '');
  assert.deepStrictEqual(JSON.parse(r.encuesta), { q: '¿Ya llegaron?', ops: ['Ya llegué', 'Voy en camino', 'No voy a poder'], multi: false });
});
caso('W4.6 llegaron los 4: /todos', () => {
  const e = ['a', 'b', 'c', 'd'].map((v) => voto('cp1', v, ['Ya llegué'], hora('2026-12-05T19:05')));
  const r = w4(F4cp, '2026-12-05T19:15', e);
  assert.strictEqual(r.paso, '/todos'); assert.strictEqual(r.texto, 'Ya estamos todos. ¡Disfruten! 🙌'); assert.ok(r.marcas.llegaron_enviado);
});
caso('W4.7 «No voy a poder» sale de los esperados: 3 llegaron + 1 no va = /todos', () => {
  const e = ['a', 'b', 'c'].map((v) => voto('cp1', v, ['Ya llegué'], hora('2026-12-05T19:05'))).concat([voto('cp1', 'd', ['No voy a poder'], hora('2026-12-05T19:06'))]);
  const r = w4(F4cp, '2026-12-05T19:15', e);
  assert.strictEqual(r.paso, '/todos'); assert.strictEqual(r.conteo.esperados, 3);
});
caso('W4.8 a los 30 min faltan: aviso a una persona con conteos (nunca nombres), una vez', () => {
  const e = [voto('cp1', 'a', ['Ya llegué'], hora('2026-12-05T19:05')), voto('cp1', 'b', ['Ya llegué'], hora('2026-12-05T19:06')),
    voto('cp1', 'c', ['Voy en camino'], hora('2026-12-05T19:07')), voto('cp1', 'd', ['No voy a poder'], hora('2026-12-05T19:08'))];
  const r = w4(F4cp, '2026-12-05T19:31', e);
  assert.strictEqual(r.accion, 'avisar'); assert.strictEqual(r.codigo, 'faltan_por_llegar');
  assert.ok(/2 de 3 marcaron «Ya llegué» \(1 en camino, 1 no van\)/.test(r.motivo), r.motivo); assert.ok(r.marcas.aviso_llegada_enviado);
  const r2 = w4(Object.assign({}, F4cp, { aviso_llegada_enviado: hora('2026-12-05T19:31') }), '2026-12-05T19:46', e);
  assert.strictEqual(r2.accion, 'nada');
});
caso('W4.9 el último voto de cada persona reemplaza al anterior', () => {
  const e = [voto('cp1', 'a', ['Voy en camino'], hora('2026-12-05T19:01')), voto('cp1', 'a', ['Ya llegué'], hora('2026-12-05T19:10'))];
  const c = C.contarEncuesta(ENC_CP, e, 'p_001', '/checkpoint');
  assert.strictEqual(c.por_opcion['Ya llegué'], 1); assert.strictEqual(c.por_opcion['Voy en camino'], 0); assert.strictEqual(c.votaron, 1);
});
caso('W4.10 voto como huella sha: se traduce con las huellas de e15_encuestas', () => {
  const sha = 'A'.repeat(43) + '=';
  const enc = [Object.assign({}, ENC_CP[0], { shas: JSON.stringify({ [sha]: 'Ya llegué' }) })];
  const c = C.contarEncuesta(enc, [voto('cp1', 'a', [sha], hora('2026-12-05T19:05'))], 'p_001', '/checkpoint');
  assert.strictEqual(c.por_opcion['Ya llegué'], 1);
});
caso('W4.11 solo conteos agregados: valen los últimos', () => {
  const e = [{ accion: 'voto_encuesta', encuesta_id: 'cp1', hora: hora('2026-12-05T19:05'), conteos: JSON.stringify([{ opcion: 'Ya llegué', n: 4 }, { opcion: 'Voy en camino', n: 0 }]) }];
  const r = w4(F4cp, '2026-12-05T19:15', e);
  assert.strictEqual(r.paso, '/todos'); assert.strictEqual(r.conteo.fuente, 'encuesta_agregada');
});
caso('W4.12 encuentro a las 10:00 confirmado la víspera: /hoy no cabe antes de /salida y se omite', () => {
  const fila = Object.assign({}, FILA4, { hora_encuentro: '2026-12-05 10:00', t_confirmado: hora('2026-12-04T20:00') });
  const r = w4(fila, '2026-12-05T09:00', [], { respuesta: Object.assign({}, CERRADO, { hora_encuentro: '2026-12-05 10:00' }) });
  assert.strictEqual(r.accion, 'marcar'); assert.strictEqual(r.motivo, 'hoy_omitido_por_salida');
});
caso('W4.13 fuera de la ventana de 3 h: deja de mirar el plan (w4_fin), sin escribir', () => {
  const r = w4(F4cp, '2026-12-05T22:30');
  assert.strictEqual(r.accion, 'marcar'); assert.strictEqual(r.motivo, 'fuera_de_ventana'); assert.ok(r.marcas.w4_fin);
});
caso('W4.13b /todos también cierra W4 para ese plan', () => {
  const e = ['a', 'b', 'c', 'd'].map((v) => voto('cp1', v, ['Ya llegué'], hora('2026-12-05T19:05')));
  assert.ok(w4(F4cp, '2026-12-05T19:15', e).marcas.w4_fin);
});
caso('W5.0 relojes cortos mal puestos: /retro sigue antes del aviso de «en casa»', () => {
  const F = Object.assign({}, FILA4, { hora_encuentro: '2026-12-05 15:00', en_casa_enviado: hora('2026-12-05T18:00') });
  const r = C.enCasa({ fila: F, respuesta: Object.assign({}, CERRADO, { hora_encuentro: '2026-12-05 15:00' }), encuestas: [], entradas: [],
    ahora_iso: hora('2026-12-05T18:06'), cfg: { retro_tras_min: '10', casa_revisar_min: '5' } });
  assert.strictEqual(r.accion, 'nada');
});
caso('W4.14 hora del backend en ISO con zona también sirve', () => {
  const fila = Object.assign({}, FILA4, { hora_encuentro: '' });
  const r = w4(fila, '2026-12-05T09:05', [], { respuesta: Object.assign({}, CERRADO, { hora_encuentro: '2026-12-06T00:00:00.000Z' }) });
  assert.strictEqual(r.paso, '/hoy'); assert.ok(/7:00/.test(r.texto));
});
caso('W4.15 /todos con Redactor (carril social)', () => {
  const e = ['a', 'b', 'c', 'd'].map((v) => voto('cp1', v, ['Ya llegué'], hora('2026-12-05T19:05')));
  const r = w4(F4cp, '2026-12-05T19:15', e, { cfg: { redactar: 'true' } });
  assert.strictEqual(r.redactar.carril, 'social'); assert.deepStrictEqual(JSON.parse(r.redactar.bloque_json), []);
});
caso('W4.16 la encuesta no pasa por el Redactor', () => {
  const r = w4(Object.assign({}, FILA4, { hoy_enviado: hora('2026-12-05T09:00') }), '2026-12-05T19:00', [], { cfg: { redactar: 'true' } });
  assert.strictEqual(r.redactar, null);
});
caso('W4.17 sin grupo de WhatsApp en la fila: error, nada sale', () => {
  const r = w4(Object.assign({}, FILA4, { grupo_wa: '' }), '2026-12-05T09:05');
  assert.strictEqual(r.accion, 'error'); assert.strictEqual(r.codigo, 'sin_grupo_wa');
});

// ── W5 ──
const ENC_CASA = ENC_CP.concat([{ encuesta_id: 'ca1', plan_id: 'p_001', paso: '/en_casa', t_envio: hora('2026-12-05T22:00'), opciones: JSON.stringify(['Ya en casa', 'Todavía no']) }]);
const CERR15 = Object.assign({}, CERRADO, { hora_encuentro: '2026-12-05 15:00' });
const FILA5 = Object.assign({}, FILA4, { hora_encuentro: '2026-12-05 15:00' });
const w5 = (fila, ahora, entradas, extra) => C.enCasa(Object.assign({ fila, respuesta: CERR15, encuestas: ENC_CASA, entradas: entradas || [], ahora_iso: hora(ahora) }, extra || {}));
caso('W5.1 encuentro a las 3:00 p. m.: /en_casa a las 6:00 p. m.', () => {
  assert.strictEqual(w5(FILA5, '2026-12-05T17:59').motivo, 'aun_no');
  const r = w5(FILA5, '2026-12-05T18:00');
  assert.strictEqual(r.paso, '/en_casa'); assert.deepStrictEqual(JSON.parse(r.encuesta), { q: 'Para quienes fueron: ¿ya en casa?', ops: ['Ya en casa', 'Todavía no'], multi: false });
});
caso('W5.2 encuentro desde las 8:00 p. m.: /en_casa al día siguiente a las 10:00 (N5)', () => {
  assert.strictEqual(C.momentoCasa(C.tEnc('2026-12-05 20:30'), C.DEF), Date.parse('2026-12-06T10:00:00-05:00'));
  assert.strictEqual(C.momentoCasa(C.tEnc('2026-12-05 19:59'), C.DEF), Date.parse('2026-12-05T22:59:00-05:00'));
});
caso('W5.2b v0.3: 12 h después de su hora, /en_casa no sale al grupo y pasa a una persona (6/12)', () => {
  assert.strictEqual(w5(FILA5, '2026-12-06T06:00').paso, '/en_casa');   // justo en la ventana: sale
  const r = w5(FILA5, '2026-12-06T12:06');
  assert.strictEqual(r.accion, 'avisar'); assert.strictEqual(r.codigo, 'en_casa_tarde'); assert.ok(!r.paso);
  assert.ok(r.marcas.en_casa_enviado && r.marcas.aviso_casa_enviado);
});
const F5c = Object.assign({}, FILA5, { en_casa_enviado: hora('2026-12-05T18:00') });
caso('W5.3 /retro: por defecto lo hace una persona (sin enlaces personales, n8n.N18)', () => {
  const r = w5(F5c, '2026-12-05T18:15');
  assert.strictEqual(r.accion, 'avisar'); assert.strictEqual(r.codigo, 'retro_por_persona'); assert.ok(r.marcas.retro_enviado);
});
caso('W5.4 /retro al grupo solo con retro_al_grupo = true: texto de la consola y evento msg_retro', () => {
  const r = w5(F5c, '2026-12-05T18:15', [], { cfg: { retro_al_grupo: 'true' } });
  assert.strictEqual(r.paso, '/retro'); assert.strictEqual(r.evento_msg, 'msg_retro');
  assert.strictEqual(r.texto, '¿Cómo les fue? A cada uno le llega por privado su enlace para contarnos. Sus respuestas son privadas.');
});
const F5r = Object.assign({}, F5c, { retro_enviado: hora('2026-12-05T18:15') });
const ENC5 = [{ encuesta_id: 'cp1', plan_id: 'p_001', paso: '/checkpoint', t_envio: hora('2026-12-05T15:00'), opciones: JSON.stringify(['Ya llegué', 'Voy en camino', 'No voy a poder']) },
  { encuesta_id: 'ca1', plan_id: 'p_001', paso: '/en_casa', t_envio: hora('2026-12-05T18:00'), opciones: JSON.stringify(['Ya en casa', 'Todavía no']) }];
const llegaron4 = ['a', 'b', 'c', 'd'].map((v) => voto('cp1', v, ['Ya llegué'], hora('2026-12-05T15:05')));
caso('W5.5 a las 2 h faltan «Ya en casa»: aviso a una persona con conteos', () => {
  const e = llegaron4.concat(['a', 'b', 'c'].map((v) => voto('ca1', v, ['Ya en casa'], hora('2026-12-05T18:30'))), [voto('ca1', 'd', ['Todavía no'], hora('2026-12-05T18:31'))]);
  const r = w5(F5r, '2026-12-05T20:00', e, { encuestas: ENC5 });
  assert.strictEqual(r.accion, 'avisar'); assert.strictEqual(r.codigo, 'faltan_en_casa');
  assert.ok(/3 de 4 marcaron «Ya en casa» \(1 «Todavía no»\)/.test(r.motivo), r.motivo); assert.ok(r.marcas.aviso_casa_enviado);
});
caso('W5.6 todos en casa: marca sin escribir', () => {
  const e = llegaron4.concat(['a', 'b', 'c', 'd'].map((v) => voto('ca1', v, ['Ya en casa'], hora('2026-12-05T18:30'))));
  const r = w5(F5r, '2026-12-05T20:00', e, { encuestas: ENC5 });
  assert.strictEqual(r.accion, 'marcar'); assert.strictEqual(r.motivo, 'todos_en_casa');
});
caso('W5.7 antes de las 2 h: espera', () => { assert.strictEqual(w5(F5r, '2026-12-05T19:00', [], { encuestas: ENC5 }).accion, 'nada'); });
caso('W5.8 plan caído: marca caído', () => {
  const r = w5(FILA5, '2026-12-05T18:00', [], { respuesta: Object.assign({}, CERR15, { estado: 'caido' }) });
  assert.strictEqual(r.marcas.estado, 'caido');
});
caso('W5.9 ningún texto con corchetes ni nombres en todo el recorrido', () => {
  const textos = [w4(FILA4, '2026-12-05T09:05').texto, w5(F5c, '2026-12-05T18:15', [], { cfg: { retro_al_grupo: 'true' } }).texto];
  textos.forEach((t) => assert.ok(t && !CORCHETE.test(t)));
});

caso('B2 /retro personal: un enlace por pid que falta, con @@NOMBRE@@ y sin números', () => {
  const PA = 'p_' + 'a'.repeat(10), PB = 'p_' + 'b'.repeat(10), PC = 'p_' + 'c'.repeat(10);
  const motor = { ok: true, grupos: [{ grupo_id: 'g_0000000001', miembros: [{ pid: PA }, { pid: PB }, { pid: PC }] }],
    planes: [{ plan_id: 'pl_0000000001', grupo_id: 'g_0000000001', ronda: 1, estado: 'cerrado', retro_pids: [PB], opciones: OPS, elegida: 0 }] };
  const r = C.retroPersonal({ plan_id: 'pl_0000000001', motor: { data: JSON.stringify(motor) } });
  assert.ok(r.ok); assert.strictEqual(r.personas.length, 2);
  const a = r.personas[0];
  assert.ok(a.texto.startsWith('@@NOMBRE@@, ¿cómo te fue en el plan? Cuéntanos aquí: '), a.texto);
  assert.ok(a.texto.includes('retro.html') && a.texto.includes(PA) && a.texto.includes('pl_0000000001'));
  assert.ok(!r.personas.some((x) => x.pid === PB)); assert.notStrictEqual(r.personas[0].req_id, r.personas[1].req_id);
  assert.strictEqual(C.retroPersonal({ plan_id: 'otro', motor }).error, 'plan_no_en_view_motor');
});

// ── rec · pendiente 72: recorrido acelerado (n8n/PRUEBA-recorrido.md §5). Datos ficticios, n = 0 ──
// Salto a las 9:30 p. m. con recorrido_min = 3: W3 dejó hora_encuentro = 21:33 (simulada), relojes = cortos y recorrido = si
const FREC = { plan_id: 'p_001', grupo_wa: GRUPO, estado: 'confirmado', hora_encuentro: '2026-12-08 21:33', hora_encuentro_real: '2026-12-12 19:00',
  relojes: 'cortos', recorrido: 'si', salto_enviado: hora('2026-12-08T21:30'), t_confirmado: hora('2026-12-08T21:30') };
const CREAL = Object.assign({}, CERRADO, { hora_encuentro: '2026-12-12 19:00' });   // el backend guarda la hora real (no se toca)
const ENC_REC = [{ encuesta_id: 'cpr', plan_id: 'p_001', paso: '/checkpoint', t_envio: hora('2026-12-08T21:33'), opciones: JSON.stringify(['Ya llegué', 'Voy en camino', 'No voy a poder']) }];
caso('REC.1 W4 usa la hora simulada de e15_planes, no la real del backend: /checkpoint a los 3 min del salto, sin /hoy', () => {
  const w = (f, a) => C.diaDelPlan({ fila: f, respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora(a) });
  const antes = w(FREC, '2026-12-08T21:31');
  assert.notStrictEqual(antes.paso, '/hoy');
  const r = w(Object.assign({}, FREC, antes.marcas || {}), '2026-12-08T21:33');
  assert.strictEqual(r.paso, '/checkpoint');
});
caso('REC.2 W5 con recorrido = si: /en_casa 6 min después del encuentro simulado, aunque sea de noche (sin noche_desde)', () => {
  const w = (f, a, x) => C.enCasa(Object.assign({ fila: f, respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora(a) }, x || {}));
  const FCP = Object.assign({}, FREC, { checkpoint_enviado: hora('2026-12-08T21:33') });   // v0.5: /en_casa espera a /checkpoint
  assert.strictEqual(w(FCP, '2026-12-08T21:38').motivo, 'aun_no');
  const r = w(FCP, '2026-12-08T21:39');
  assert.strictEqual(r.paso, '/en_casa');
  // el mismo plan sin recorrido = si (y también de noche) pasa al día siguiente a las 10:00, como siempre
  const sin = Object.assign({}, FREC, { recorrido: '' });
  assert.strictEqual(w(sin, '2026-12-08T21:39').motivo, 'aun_no');
  assert.strictEqual(C.momentoCasa(C.tEnc('2026-12-08 21:33'), C.DEF), Date.parse('2026-12-09T10:00:00-05:00'));
});
caso('REC.3 /retro personal solo para el plan en recorrido (Config retro_al_grupo = false); los demás siguen por una persona', () => {
  const w = (f, a, x) => C.enCasa(Object.assign({ fila: f, respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora(a) }, x || {}));
  const f = Object.assign({}, FREC, { checkpoint_enviado: hora('2026-12-08T21:33'), en_casa_enviado: hora('2026-12-08T21:39') });
  assert.strictEqual(w(f, '2026-12-08T21:42', { cfg: { retro_al_grupo: 'false' } }).motivo, 'esperando');   // v0.5: 4 min, no 1
  const r = w(f, '2026-12-08T21:43', { cfg: { retro_al_grupo: 'false' } });
  assert.strictEqual(r.paso, '/retro'); assert.strictEqual(r.retro_personal, true); assert.strictEqual(r.evento_msg, 'msg_retro');
  const otro = Object.assign({}, F5c, { relojes: 'cortos' });   // plan normal en modo prueba con relojes cortos
  const o = w5(otro, '2026-12-05T18:15', [], { cfg: { retro_al_grupo: 'false' } });
  assert.strictEqual(o.codigo, 'retro_por_persona'); assert.ok(!o.retro_personal);
});
caso('REC.4 con retro_al_grupo = true en Config, /retro también marca retro_personal (lo que hoy lee «¿Retro personal?»)', () => {
  const r = w5(F5c, '2026-12-05T18:15', [], { cfg: { retro_al_grupo: 'true' } });
  assert.strictEqual(r.retro_personal, true);
});
// ── v0.5 · vuelta 72 (8/12, grupo del equipo, n = 1): el reloj llegó 10 min tarde y salieron /en_casa → /checkpoint → /retro (6 s) ──
caso('REC.5 W4 en el recorrido no gasta una vuelta en /hoy: la primera llamada vencida ya manda /checkpoint', () => {
  const r = C.diaDelPlan({ fila: FREC, respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora('2026-12-08T21:43') });
  assert.strictEqual(r.paso, '/checkpoint'); assert.ok(!r.marcas.hoy_enviado);
});
caso('REC.6 el aviso del salto va como texto de /checkpoint, solo en el recorrido (opción a, dec. José 8/12)', () => {
  const r = C.diaDelPlan({ fila: FREC, respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora('2026-12-08T21:33') });
  assert.strictEqual(r.texto.split('\n')[0], CIERRE.TEXTO_SALTO); assert.ok(r.encuesta.includes('¿Ya llegaron?'));
  const sin = Object.assign({}, FREC, { recorrido: '', hora_encuentro: '2026-12-08 21:33' });
  const n = C.diaDelPlan({ fila: Object.assign({}, sin, { hoy_enviado: hora('2026-12-08T09:00') }), respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora('2026-12-08T21:33') });
  assert.ok(!String(n.texto || '').includes(CIERRE.TEXTO_SALTO));
});
caso('REC.7 reloj atrasado: con /checkpoint y /en_casa vencidos a la vez, W5 espera a /checkpoint y luego deja 3 min', () => {
  const w5r = (f, a) => C.enCasa({ fila: f, respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora(a) });
  assert.strictEqual(w5r(FREC, '2026-12-08T21:43').motivo, 'esperando_checkpoint');
  const f = Object.assign({}, FREC, { checkpoint_enviado: hora('2026-12-08T21:43') });
  assert.strictEqual(w5r(f, '2026-12-08T21:45').motivo, 'aun_no');
  assert.strictEqual(w5r(f, '2026-12-08T21:46').paso, '/en_casa');
});
caso('REC.8 el orden del día simulado con el reloj cada minuto desde un salto tardío: /checkpoint → /en_casa → /retro', () => {
  let f = Object.assign({}, FREC); const orden = [];
  for (let m = 43; m <= 59; m++) {
    const a = '2026-12-08T21:' + String(m).padStart(2, '0');
    for (const fn of [C.diaDelPlan, C.enCasa]) {
      const r = fn({ fila: f, respuesta: CREAL, encuestas: ENC_REC, entradas: [], ahora_iso: hora(a), cfg: { retro_al_grupo: 'false' } });
      if (r.paso) orden.push(r.paso + '@' + m);
      f = Object.assign({}, f, r.marcas || {});
    }
  }
  assert.deepStrictEqual(orden, ['/checkpoint@43', '/en_casa@46', '/retro@50']);
});
console.log(process.exitCode ? '✗ falló algún caso' : '✓ ' + ok + ' casos');
