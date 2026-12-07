#!/usr/bin/env node
// Pruebas sin red de n8n/motor/cierre.js (W3 v2 · cierre automático de ronda y salida).
// Uso: node n8n/motor/prueba-cierre.js
const assert = require('assert');
const SINTONIA = require('../snippets/sintonia-e1.js');
global.SINTONIA = SINTONIA;
const CIERRE = require('./cierre.js');

let ok = 0;
function caso(nombre, fn) {
  try { fn(); ok++; console.log('  ✓', nombre); }
  catch (e) { console.error('  ✗', nombre, '\n   ', e.message); process.exitCode = 1; }
}

const OPS = [
  { titulo: 'Café y caminata en San Antonio', por_que: 'Tranquilo', presupuesto_aprox: '$35.000', hora_salida: '4:00 p. m.',
    paradas: [{ nombre: 'Café Macondo', zona: 'San Antonio', direccion: 'Cra 6 #3-12' }] },
  { titulo: 'Tapas en Granada', por_que: 'Cerca de todos', presupuesto_aprox: '$50.000', hora_salida: '6:00 p. m.',
    paradas: [{ nombre: 'La Pérgola', zona: 'Granada', direccion: 'Av 9N #15-20' }] },
  { titulo: 'Helado en el Peñón', por_que: 'Corto y económico', presupuesto_aprox: '$25.000', hora_salida: '3:30 p. m.',
    paradas: [{ nombre: 'Crepes Peñón', zona: 'El Peñón', direccion: 'Cra 2 Oeste #2-10' }] }
];

const PLAN_VOTANDO = { ok: true, plan_id: 'p_001', grupo_id: 'g_0a1b2c3d4e', estado: 'votando', ronda: 1, n_invitados: 4, opciones: OPS };
const ENC_PLAN = [{ encuesta_id: 'enc_1', plan_id: 'p_001', paso: '/encuesta', t_envio: '2026-12-01T15:00:00.000Z',
  opciones: JSON.stringify(['Café y caminata en San Antonio', 'Tapas en Granada', 'Helado en el Peñón', 'Cualquiera me sirve', 'Ninguna me sirve']) }];
const ENC_DIA = [{ encuesta_id: 'enc_dia_1', plan_id: 'p_001', paso: '/dia', t_envio: '2026-12-01T14:59:50.000Z',
  opciones: JSON.stringify(['Sáb 5 dic', 'Dom 6 dic']) }];

console.log('Pruebas de cierre.js v' + CIERRE.version);

// ola.D5 · /horario cuando el parche no se pone de acuerdo (horario.js)
const VOTOS_TODOS = ['v1', 'v2', 'v3', 'v4'].map((v, i) => ({ accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: v, hora: '2026-12-01T15:0' + i + ':00Z', opciones: JSON.stringify(['Café y caminata en San Antonio']) }));
const MOTOR_DESACUERDO = { grupos: [{ grupo_id: 'g_0a1b2c3d4e', miembros: ['tarde', 'noche', 'tarde', 'noche'].map((f, i) => ({ pid: 'p_00000000' + i + i, rol: 'miembro', disponibilidad: 'dias: sabado · franjas: ' + f })) }],
  planes: [{ plan_id: 'p_001', grupo_id: 'g_0a1b2c3d4e' }] };
caso('H1. Ganadora sin acuerdo de hora: sale /horario (texto + encuesta) en vez de cerrar', () => {
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas: VOTOS_TODOS, motor: MOTOR_DESACUERDO,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'horario');
  assert.strictEqual(r.mensajes[0].paso, '/horario');
  assert.deepStrictEqual(JSON.parse(r.mensajes[0].encuesta).ops, ['4:00 p. m.', '5:00 p. m.']);
});
caso('H2. Con los votos de /horario: cierra con la hora elegida y la salida 1 h antes', () => {
  const encH = { encuesta_id: 'enc_h', plan_id: 'p_001', paso: '/horario', t_envio: '2026-12-01T15:20:00.000Z', opciones: JSON.stringify(['4:00 p. m.', '5:00 p. m.']) };
  const vh = ['v1', 'v2', 'v3', 'v4'].map((v, i) => ({ accion: 'voto_encuesta', encuesta_id: 'enc_h', votante: v, opciones: JSON.stringify([i < 3 ? '5:00 p. m.' : '4:00 p. m.']) }));
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN.concat([encH]), entradas: VOTOS_TODOS.concat(vh), motor: MOTOR_DESACUERDO,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:40:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'confirmar');
  assert.strictEqual(r.hora_encuentro, '2026-12-05 17:00');
  assert.strictEqual(r.hora_salida, '16:00');
  assert.deepStrictEqual(r.decision.votos, [4, 0, 0]);   // los votos de /horario no se mezclan con los de las opciones
});
caso('H3. Sin view=motor, todo igual que antes', () => {
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas: VOTOS_TODOS,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'confirmar');
});

caso('1. Reloj espera si faltan votos y no venció el plazo', () => {
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T17:00:00.000Z', fechas: '2026-12-05',
    entradas: [{ accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:10:00Z', opciones: JSON.stringify(['Tapas en Granada']) }]
  });
  assert.strictEqual(r.accion, 'esperar');
  assert.strictEqual(r.decision.votaron, 1);
  assert.deepStrictEqual(r.decision.votos, [0, 1, 0]);
});

caso('2. Ganadora única cuando votaron todos: arma cerrar_plan con decision completa, /confirmado (3 msgs) y /salida sin corchetes', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Tapas en Granada']) },
    // v1 cambia su voto de Tapas a Café
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:06:00Z', opciones: JSON.stringify(['Café y caminata en San Antonio']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v2', hora: '2026-12-01T15:07:00Z', opciones: JSON.stringify(['Café y caminata en San Antonio']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v3', hora: '2026-12-01T15:08:00Z', opciones: JSON.stringify(['Cualquiera me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v4', hora: '2026-12-01T15:09:00Z', opciones: JSON.stringify(['Tapas en Granada']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'confirmar');
  assert.strictEqual(r.elegida, 0);
  assert.deepStrictEqual(r.decision, { votaron: 4, total: 4, votos: [2, 1, 0], cualquiera: 1, ninguna: 0, nota: 'e15 · encuesta_nativa' });
  assert.strictEqual(r.hora_encuentro, '2026-12-05 17:00');   // salida 4:00 p. m. + 1 h
  assert.strictEqual(r.mensajes.length, 3);
  assert.strictEqual(r.mensajes[0].evento_msg, 'msg_confirmado');
  assert.strictEqual(r.mensajes[1].evento_msg, '');
  assert.ok(!/\[[^\]]+\]/.test(r.mensajes.map((m) => m.texto).join('\n')));
  assert.ok(r.texto_salida.includes('Café Macondo'));
  assert.ok(r.req_id.startsWith('e15_'));
});

caso('3. Empate en ronda 1 → /empate con encuesta nativa solo con las empatadas', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Café y caminata en San Antonio']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v2', hora: '2026-12-01T15:06:00Z', opciones: JSON.stringify(['Tapas en Granada']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v3', hora: '2026-12-01T15:07:00Z', opciones: JSON.stringify(['Cualquiera me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v4', hora: '2026-12-01T15:08:00Z', opciones: JSON.stringify(['Cualquiera me sirve']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'empate');
  assert.strictEqual(r.mensajes.length, 1);
  assert.strictEqual(r.mensajes[0].paso, '/empate');
  const poll = JSON.parse(r.mensajes[0].encuesta);
  assert.strictEqual(poll.multi, false);
  assert.strictEqual(poll.ops.length, 2);
});

caso('4. Desempate resuelve usando solo la encuesta /empate más reciente', () => {
  const encs = ENC_PLAN.concat([{ encuesta_id: 'enc_emp_1', plan_id: 'p_001', paso: '/empate', t_envio: '2026-12-01T16:00:00.000Z',
    opciones: JSON.stringify(['Café y caminata en San Antonio', 'Tapas en Granada']) }]);
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Café y caminata en San Antonio']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_emp_1', votante: 'v1', hora: '2026-12-01T16:05:00Z', opciones: JSON.stringify(['Tapas en Granada']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_emp_1', votante: 'v2', hora: '2026-12-01T16:06:00Z', opciones: JSON.stringify(['Tapas en Granada']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_emp_1', votante: 'v3', hora: '2026-12-01T16:07:00Z', opciones: JSON.stringify(['Café y caminata en San Antonio']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_emp_1', votante: 'v4', hora: '2026-12-01T16:08:00Z', opciones: JSON.stringify(['Tapas en Granada']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: encs,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T16:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'confirmar');
  assert.strictEqual(r.elegida, 1);
  assert.deepStrictEqual(r.decision.votos, [1, 3, 0]);
  assert.strictEqual(r.decision.nota, 'e15 · desempate');
});

caso('5. Empate persistente tras /empate escala al revisor (no entra en bucle)', () => {
  const encs = ENC_PLAN.concat([{ encuesta_id: 'enc_emp_1', plan_id: 'p_001', paso: '/empate', t_envio: '2026-12-01T16:00:00.000Z' }]);
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_emp_1', votante: 'v1', hora: '2026-12-01T16:05:00Z', opciones: JSON.stringify(['Tapas en Granada']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_emp_1', votante: 'v2', hora: '2026-12-01T16:06:00Z', opciones: JSON.stringify(['Café y caminata en San Antonio']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: encs, plazo_min: 60,
    // v0.2: el desempate (salió 16:00) tiene plazo propio de 2 h; a las 18:05 ya venció
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T18:05:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'error');
  assert.strictEqual(r.codigo, 'empate_persistente');
});

// v0.2 (pendiente 69): el escenario del verificador. Plazo original vencido → /empate; un voto a los 40 min no cierra el plan
const ENC_EMP = () => ENC_PLAN.concat([{ encuesta_id: 'enc_emp_1', plan_id: 'p_001', paso: '/empate', t_envio: '2026-12-02T16:00:00.000Z',
  opciones: JSON.stringify(['Café y caminata en San Antonio', 'Tapas en Granada']) }]);
const VOTO_EMP = [{ accion: 'voto_encuesta', encuesta_id: 'enc_emp_1', votante: 'v1', hora: '2026-12-02T16:40:00Z', opciones: JSON.stringify(['Tapas en Granada']) }];
caso('5b. Desempate con plazo propio: 1 voto de 4 a los 40 min → esperar (antes cerraba con ese único voto)', () => {
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_EMP(), entradas: VOTO_EMP,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-02T16:41:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'esperar');
  assert.strictEqual(r.codigo, 'faltan_votos_desempate');
  assert.strictEqual(r.plazo.minutos, 120);
  assert.strictEqual(r.plazo.desempate, true);
});
caso('5c. Desempate sin votos: a los 40 min espera (antes escalaba sin_votos cada 30 min); a las 2 h escala', () => {
  const base = { plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_EMP(), entradas: [], t_publicado: '2026-12-01T15:00:00.000Z', fechas: '2026-12-05' };
  assert.strictEqual(CIERRE.decidir(Object.assign({ ahora_iso: '2026-12-02T16:40:00.000Z' }, base)).accion, 'esperar');
  const r = CIERRE.decidir(Object.assign({ ahora_iso: '2026-12-02T18:00:00.000Z' }, base));
  assert.strictEqual(r.codigo, 'sin_votos');
  assert.ok(r.motivo.includes('del desempate'));
});
caso('5d. Al vencer las 2 h del desempate cierra con los votos que hay; plazo_desempate_min lo ajusta (relojes cortos)', () => {
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_EMP(), entradas: VOTO_EMP,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-02T18:01:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'confirmar');
  assert.strictEqual(r.elegida, 1);
  const corto = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_EMP(), entradas: VOTO_EMP, plazo_desempate_min: 2,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-02T16:41:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(corto.accion, 'confirmar');
});
caso('5e. req_envio fijo por mensaje: igual al repetir, distinto entre mensajes y rondas (n8n.N20)', () => {
  const x = { plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_EMP(), entradas: VOTO_EMP,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-02T18:01:00.000Z', fechas: '2026-12-05' };
  const a = CIERRE.decidir(x), b = CIERRE.decidir(x);
  const ids = a.mensajes.map((m) => m.req_envio);
  assert.deepStrictEqual(ids, b.mensajes.map((m) => m.req_envio));
  assert.strictEqual(new Set(ids.concat([a.req_envio_salida])).size, ids.length + 1);
  assert.ok(ids.every((i) => /^e15_p_001_envio_1_confirmado_\d$/.test(i)));
});

caso('6. Mayoría «Ninguna me sirve» en ronda 1 → ronda_2 (reabrir_opciones)', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Ninguna me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v2', hora: '2026-12-01T15:06:00Z', opciones: JSON.stringify(['Ninguna me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v3', hora: '2026-12-01T15:07:00Z', opciones: JSON.stringify(['Ninguna me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v4', hora: '2026-12-01T15:08:00Z', opciones: JSON.stringify(['Tapas en Granada']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'ronda_2');
  assert.strictEqual(r.decision.ninguna, 3);
  assert.deepStrictEqual(r.decision.votos, [0, 1, 0]);
});

caso('7. «Ninguna» en ronda 2 (ya sin rondas) → escala al revisor', () => {
  // v0.3: la ronda de votación llega en ronda_votacion (e15_planes.ronda_publicada); plan.ronda es el número del plan en el grupo
  const planR2 = PLAN_VOTANDO;
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Ninguna me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v2', hora: '2026-12-01T15:06:00Z', opciones: JSON.stringify(['Ninguna me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v3', hora: '2026-12-01T15:07:00Z', opciones: JSON.stringify(['Ninguna me sirve']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v4', hora: '2026-12-01T15:08:00Z', opciones: JSON.stringify(['Ninguna me sirve']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: planR2, encuestas: ENC_PLAN, ronda_votacion: '2',
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'error');
  assert.strictEqual(r.codigo, 'ninguna_sin_rondas');
});

caso('7b. PdC-2 (6/12): plan 4 del grupo (plan.ronda = 4) en su primera votación con «Ninguna» → ronda_2, no escala', () => {
  const plan4 = Object.assign({}, PLAN_VOTANDO, { ronda: 4 });
  const entradas = ['v1', 'v2', 'v3', 'v4'].map((v, k) => ({ accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: v, hora: '2026-12-01T15:0' + (5 + k) + ':00Z', opciones: JSON.stringify(['Ninguna me sirve']) }));
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: plan4, encuestas: ENC_PLAN, ronda_votacion: '1',
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'ronda_2');
  const sinDato = CIERRE.decidir({
    plan_id: 'p_001', respuesta: plan4, encuestas: ENC_PLAN,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(sinDato.accion, 'ronda_2');   // sin ronda_votacion = ronda 1
});

// v0.4 · carrera de la ronda 2 (hallazgo de la PdC-2, 6/12, 13:41:29): W1 guarda t_publicado y ronda_publicada = 2 antes de mandar la encuesta
const NING_R1 = ['v1', 'v2', 'v3', 'v4'].map((v, k) => ({ accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: v, hora: '2026-12-01T15:0' + (5 + k) + ':00Z', opciones: JSON.stringify(['Ninguna me sirve']) }));
const T_R2 = '2026-12-01T16:00:00.000Z';
caso('7c. Ronda 2 publicada sin su encuesta en e15_encuestas: espera (antes escalaba ninguna_sin_rondas con la encuesta de la ronda 1)', () => {
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas: NING_R1, ronda_votacion: '2',
    t_publicado: T_R2, ahora_iso: '2026-12-01T16:00:40.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'esperar');
  assert.strictEqual(r.codigo, 'encuesta_pendiente');
  assert.strictEqual(r.mensajes.length, 0);
});
caso('7d. Si la encuesta de la ronda 2 no aparece en la gracia (30 min; ajustable), escala una vez con encuesta_no_registrada', () => {
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas: NING_R1, ronda_votacion: '2',
    t_publicado: T_R2, ahora_iso: '2026-12-01T16:31:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'error');
  assert.strictEqual(r.codigo, 'encuesta_no_registrada');
  const corto = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas: NING_R1, ronda_votacion: '2',
    t_publicado: T_R2, ahora_iso: '2026-12-01T16:03:00.000Z', fechas: '2026-12-05', gracia_encuesta_min: 2 });
  assert.strictEqual(corto.codigo, 'encuesta_no_registrada');
});
caso('7e. Con la encuesta de la ronda 2 ya registrada: cuenta solo sus votos; «Ninguna» real en la ronda 2 sí escala', () => {
  const enc2 = { encuesta_id: 'enc_2', plan_id: 'p_001', paso: '/encuesta', t_envio: '2026-12-01T16:00:20.000Z', opciones: ENC_PLAN[0].opciones };
  const v2 = ['v1', 'v2', 'v3', 'v4'].map((v, k) => ({ accion: 'voto_encuesta', encuesta_id: 'enc_2', votante: v, hora: '2026-12-01T16:0' + (2 + k) + ':00Z', opciones: JSON.stringify([k < 3 ? 'Tapas en Granada' : 'Ninguna me sirve']) }));
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN.concat([enc2]), entradas: NING_R1.concat(v2), ronda_votacion: '2',
    t_publicado: T_R2, ahora_iso: '2026-12-01T16:10:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'confirmar');
  assert.deepStrictEqual(r.decision.votos, [0, 3, 0]);
  assert.strictEqual(r.decision.ninguna, 1);   // los 4 «Ninguna» de la ronda 1 no se arrastran
  const ning2 = v2.map((f) => Object.assign({}, f, { opciones: JSON.stringify(['Ninguna me sirve']) }));
  const e = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN.concat([enc2]), entradas: ning2, ronda_votacion: '2',
    t_publicado: T_R2, ahora_iso: '2026-12-01T16:10:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(e.codigo, 'ninguna_sin_rondas');
});
caso('7f. Un /empate de la ronda 1 no se arrastra a la ronda 2 (antes la ronda 2 seguía leyendo el desempate viejo)', () => {
  const emp1 = { encuesta_id: 'enc_emp_1', plan_id: 'p_001', paso: '/empate', t_envio: '2026-12-01T15:30:00.000Z', opciones: JSON.stringify(['Café y caminata en San Antonio', 'Tapas en Granada']) };
  const enc2 = { encuesta_id: 'enc_2', plan_id: 'p_001', paso: '/encuesta', t_envio: '2026-12-01T16:00:20.000Z', opciones: ENC_PLAN[0].opciones };
  const v2 = ['v1', 'v2'].map((v) => ({ accion: 'voto_encuesta', encuesta_id: 'enc_2', votante: v, hora: '2026-12-01T16:05:00Z', opciones: JSON.stringify(['Helado en el Peñón']) }));
  const r = CIERRE.decidir({ plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN.concat([emp1, enc2]), entradas: v2, ronda_votacion: '2',
    t_publicado: T_R2, ahora_iso: '2026-12-01T16:10:00.000Z', fechas: '2026-12-05' });
  assert.strictEqual(r.accion, 'esperar');
  assert.strictEqual(r.codigo, 'faltan_votos');   // encuesta principal de la ronda 2, no el desempate de la ronda 1
  assert.strictEqual(r.n_votos, 2);
});

caso('8. Quitar voto (selección vacía) descuenta al votante', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Tapas en Granada']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:06:00Z', opciones: JSON.stringify([]) }
  ];
  const c = CIERRE.contarVotos({ plan_id: 'p_001', opciones: OPS, n_invitados: 4, encuestas: ENC_PLAN, entradas });
  assert.strictEqual(c.votaron, 0);
  assert.deepStrictEqual(c.votos, [0, 0, 0]);
});

caso('9. Encuesta /dia elige la fecha ganadora para hora_encuentro', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Helado en el Peñón']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v2', hora: '2026-12-01T15:06:00Z', opciones: JSON.stringify(['Helado en el Peñón']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_dia_1', votante: 'v1', hora: '2026-12-01T15:05:30Z', opciones: JSON.stringify(['Dom 6 dic']) },
    { accion: 'voto_encuesta', encuesta_id: 'enc_dia_1', votante: 'v2', hora: '2026-12-01T15:06:30Z', opciones: JSON.stringify(['Dom 6 dic']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN.concat(ENC_DIA), plazo_min: 10,
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:20:00.000Z', fechas: '2026-12-05, 2026-12-06', entradas
  });
  assert.strictEqual(r.accion, 'confirmar');
  assert.strictEqual(r.elegida, 2);
  assert.strictEqual(r.hora_encuentro, '2026-12-06 16:30');
});

caso('10. Votos por texto (1/2/3/TODAS/NINGUNA) se suman igual que encuesta', () => {
  const entradas = [
    { accion: 'voto', opcion: 1, veto: '', hora: '2026-12-01T15:05:00Z' },
    { accion: 'voto', opcion: 1, veto: '', hora: '2026-12-01T15:06:00Z' },
    { accion: 'voto', opcion: -1, veto: '', hora: '2026-12-01T15:07:00Z' },
    { accion: 'voto', opcion: -1, veto: 'si', hora: '2026-12-01T15:08:00Z' }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: [],
    t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:15:00.000Z', fechas: '2026-12-05', entradas
  });
  assert.strictEqual(r.accion, 'confirmar');
  assert.strictEqual(r.elegida, 1);
  assert.deepStrictEqual(r.decision, { votaron: 4, total: 4, votos: [0, 2, 0], cualquiera: 1, ninguna: 1, nota: 'e15 · texto' });
});

caso('11. Formulario temporal «Se cayó» devuelve accion caido con causa y req_id', () => {
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, modo_entrada: 'formulario',
    resultado_manual: 'Se cayó', causa_caida: 'lluvia'
  });
  assert.strictEqual(r.accion, 'caido');
  assert.strictEqual(r.causa_caida, 'lluvia');
  assert.ok(r.req_id.includes('cerrar_caido'));
});

caso('12. Formulario temporal «Confirmado» con opción explícita adjunta conteos de e15_entrada en decision', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Tapas en Granada']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas, modo_entrada: 'formulario',
    resultado_manual: 'Confirmado', opcion_ganadora_manual: '2', fecha_hora_encuentro: '2026-12-05 19:00', hora_salida_manual: '6:00 p. m.'
  });
  assert.strictEqual(r.accion, 'confirmar');
  assert.strictEqual(r.elegida, 1);
  assert.strictEqual(r.hora_encuentro, '2026-12-05 19:00');
  assert.deepStrictEqual(r.decision.votos, [0, 1, 0]);
});

caso('13. Falta fecha/hora válida → error limpio sin enviar nada al grupo', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Tapas en Granada']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas,
    plazo_min: 1, t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:10:00.000Z'
  });
  assert.strictEqual(r.accion, 'error');
  assert.strictEqual(r.codigo, 'falta_hora_encuentro');
});

caso('14. Modo Ruta B (redactar = true) incluye payload de SW · Redactar en /confirmado', () => {
  const entradas = [
    { accion: 'voto_encuesta', encuesta_id: 'enc_1', votante: 'v1', hora: '2026-12-01T15:05:00Z', opciones: JSON.stringify(['Tapas en Granada']) }
  ];
  const r = CIERRE.decidir({
    plan_id: 'p_001', respuesta: PLAN_VOTANDO, encuestas: ENC_PLAN, entradas, fechas: '2026-12-05',
    plazo_min: 1, t_publicado: '2026-12-01T15:00:00.000Z', ahora_iso: '2026-12-01T15:10:00.000Z', redactar: true
  });
  assert.strictEqual(r.accion, 'confirmar');
  assert.ok(r.mensajes[0].redactar && r.mensajes[0].redactar.tipo === '/confirmado');
  assert.strictEqual(r.mensajes[0].redactar.flujo, 'W3');
});


// ── rec · pendiente 72: salto del recorrido acelerado (n8n/PRUEBA-recorrido.md §5). Datos ficticios, n = 0 ──
const MOTOR_REC = (modo) => ({ grupos: [{ grupo_id: 'g_0a1b2c3d4e', modo }], planes: [{ plan_id: 'p_001', grupo_id: 'g_0a1b2c3d4e' }] });
const SALTO = (x) => CIERRE.salto(Object.assign({ plan_id: 'p_001', grupo_id: 'g_0a1b2c3d4e', lista: 'g_0a1b2c3d4e', recorrido_min: '3',
  motor: MOTOR_REC('prueba'), fila: { plan_id: 'p_001', hora_encuentro: '2026-12-12 19:00' }, hora_encuentro: '2026-12-12 19:00',
  ahora_iso: '2026-12-09T02:30:00.000Z' }, x || {}));   // 9:30 p. m. del 8/12 en Cali
caso('REC.1 Grupo en la lista y modo prueba: salta con la hora simulada, guarda la real y deja el mensaje fijo', () => {
  const r = SALTO();
  assert.strictEqual(r.accion, 'saltar');
  assert.strictEqual(r.marcas.hora_encuentro_real, '2026-12-12 19:00');
  assert.strictEqual(r.marcas.hora_encuentro, '2026-12-08 21:33');
  assert.strictEqual(r.marcas.t_encuentro, '2026-12-09T02:33:00.000Z');
  assert.strictEqual(r.marcas.relojes, 'cortos'); assert.strictEqual(r.marcas.recorrido, 'si'); assert.strictEqual(r.marcas.evento_salto, 'msg_salto');
  assert.strictEqual(r.mensaje.texto, '⏩ Como esto es una prueba, adelantamos el reloj: hoy es el día del plan.');
  assert.strictEqual(r.mensaje.paso, '/salto'); assert.strictEqual(r.mensaje.evento_msg, '');   // el backend no conoce msg_salto
  assert.ok(!/\[[^\]]+\]/.test(r.mensaje.texto)); assert.ok(r.mensaje.req_envio);
  assert.strictEqual((r.mensaje.texto.match(/\p{Extended_Pictographic}/gu) || []).length, 1);   // máximo un emoji
});
caso('REC.2 Una sola vez: con recorrido = si o salto_enviado en e15_planes no vuelve a saltar', () => {
  assert.strictEqual(SALTO({ fila: { recorrido: 'si' } }).motivo, 'ya_salto');
  assert.strictEqual(SALTO({ fila: { salto_enviado: '2026-12-09T02:30:00.000Z' } }).motivo, 'ya_salto');
  const r = SALTO(); assert.strictEqual(SALTO({ fila: r.marcas }).accion, 'seguir');
});
caso('REC.3 Nada fuera de la lista: lista vacía (por defecto) u otro grupo siguen normal, sin aviso', () => {
  assert.strictEqual(SALTO({ lista: '' }).motivo, 'lista_vacia');
  assert.strictEqual(SALTO({ lista: 'g_9999999999' }).motivo, 'no_en_lista');
  assert.strictEqual(SALTO({ lista: 'g_9999999999' }).accion, 'seguir');
  assert.strictEqual(SALTO({ lista: 'g_9999999999, g_0A1B2C3D4E' }).accion, 'saltar');   // varios códigos, sin importar mayúsculas
  assert.strictEqual(SALTO({ grupo_id: '' }).accion, 'saltar');   // sin grupo_id en view=plan, lo toma de view=motor por plan_id
});
caso('REC.4 Modo piloto (o sin dato del backend): no salta y avisa a una persona; el plan sigue con /salida', () => {
  const r = SALTO({ motor: MOTOR_REC('piloto') });
  assert.strictEqual(r.accion, 'avisar'); assert.strictEqual(r.codigo, 'recorrido_no_prueba'); assert.ok(!r.marcas);
  assert.strictEqual(SALTO({ motor: { data: 'no es json' } }).accion, 'avisar');
  assert.strictEqual(SALTO({ motor: { data: JSON.stringify(MOTOR_REC('prueba')) } }).accion, 'saltar');
});
console.log(process.exitCode ? '✗ Fallaron pruebas' : '✓ ' + ok + ' casos pasaron');
