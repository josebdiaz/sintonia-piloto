// Prueba de n8n/motor/agenda.js con datos ficticios. n = 0: verificación técnica, no es resultado.
// Uso: node n8n/motor/prueba-agenda.js → tiene que terminar en ✓
const A = require('./agenda.js');
const AHORA = '2026-11-28T17:30:00-05:00';
let fallas = 0;
const ok = (nombre, cond, extra) => { if (!cond) { fallas++; console.log('✗', nombre, extra === undefined ? '' : JSON.stringify(extra)); } };
const corchete = /[\[\]]|\{\{|\}\}/;
const emojis = (t) => (String(t).match(/\p{Extended_Pictographic}/gu) || []).length;
const voz = (r, nombre) => r.mensajes.forEach((m) => {
  const todo = [m.texto || ''].concat(m.encuesta ? [m.encuesta.q].concat(m.encuesta.ops) : []).join(' ');
  ok(nombre + ' · sin corchetes', !corchete.test(todo), todo);
  ok(nombre + ' · máximo un emoji', emojis(todo) <= 1, todo);
  if (m.encuesta) {
    ok(nombre + ' · encuesta de 2 a 12', m.encuesta.ops.length >= 2 && m.encuesta.ops.length <= 12, m.encuesta);
    ok(nombre + ' · opciones ≤ 100', m.encuesta.ops.every((o) => o.length <= 100) && m.encuesta.q.length <= 255);
  }
});
const d = (e, c) => A.decidir(Object.assign({ ahora: AHORA, ronda: 1 }, e), c);

// 1 · El caso de la consola de hoy: 4 fechas con 2 de 2, franjas abiertas
let r = d({ total: 2, conteos: 'Vie 4 dic 2 de 2 · Sáb 5 dic 2 de 2 · Vie 11 dic 2 de 2 · Sáb 12 dic 2 de 2', franjas: 'mañana, tarde o noche' });
ok('consola · nivel 0', r.nivel === 0, r);
ok('consola · 4 fechas', r.fechas.join() === '2026-12-04,2026-12-05,2026-12-11,2026-12-12', r.fechas);
ok('consola · /dia de W1', r.dia_w1 === true && r.seguir_w1 === true);
ok('consola · encuesta de franja', r.mensajes.length === 1 && r.mensajes[0].encuesta.ops.join() === 'Mañana,Tarde,Noche', r.mensajes);
ok('consola · marca parche chico', r.marcas.includes('parche_menor_de_3'));
voz(r, 'consola');

// 2 · Nivel 0 con una sola franja: no manda nada (W1 sigue con /dia)
r = d({ total: 4, conteos: 'Sáb 5 dic 4 de 4 · Dom 6 dic 3 de 4', franjas: 'noche' });
ok('una franja · nivel 0 sin mensajes', r.nivel === 0 && r.mensajes.length === 0 && r.fechas.join() === '2026-12-05', r);

// 3 · Nivel 1: nadie tiene 5 de 5; dos fechas con 4 de 5
r = d({ total: 5, conteos: 'Vie 4 dic 3 de 5 · Sáb 5 dic 4 de 5 · Vie 11 dic 4 de 5 · Sáb 12 dic 2 de 5', franjas: 'tarde' });
ok('cerca · nivel 1', r.nivel === 1 && r.dia_w1 === false, r);
ok('cerca · solo las de 4 de 5', r.fechas.join() === '2026-12-05,2026-12-11', r.fechas);
ok('cerca · texto y encuesta', r.mensajes[0].texto === 'Ninguna fecha les sirve a todos.' && r.mensajes[0].encuesta.ops.join('|') === 'Sáb 5 dic · 4 de 5|Vie 11 dic · 4 de 5', r.mensajes[0]);
voz(r, 'cerca');

// 4 · Nivel 1 con una sola fecha: la encuesta agrega «Buscar otro día»
r = d({ total: 4, conteos: [{ fecha: '2026-12-05', n: 3 }, { fecha: '2026-12-06', n: 2 }] });
ok('cerca una · 2 opciones', r.nivel === 1 && r.mensajes[0].encuesta.ops.join('|') === 'Sáb 5 dic · 3 de 4|Buscar otro día', r);
voz(r, 'cerca una');

// 5 · Sin quien organiza no hay nivel 1
r = d({ total: 4, conteos: [{ fecha: '2026-12-05', n: 3, con_organiza: false }, { fecha: '2026-12-06', n: 2 }] });
ok('sin organiza · pasa a nivel 2', r.nivel === 2, r);

// 6 · Piso de 3: con 3 personas, «todos menos uno» son 2 y no alcanza
r = d({ total: 3, conteos: 'Sáb 5 dic 2 de 3 · Dom 6 dic 2 de 3' });
ok('piso · nivel 2', r.nivel === 2 && /domingo 29 de noviembre a las 6:00 p\. m\./.test(r.mensajes[0].texto) && r.plazo === '2026-11-29T23:00:00.000Z', r);
voz(r, 'ronda');

// 7 · Ronda 2 sin cruce: a una persona, nada al grupo
r = d({ total: 5, ronda: 2, conteos: 'Sáb 5 dic 3 de 5 · Dom 6 dic 3 de 5' });
ok('ronda 2 · nivel 3 a persona', r.nivel === 3 && r.a_persona === true && r.mensajes[0].a_quien === 'organiza', r);
ok('ronda 2 · mejor fecha la más cercana', r.fechas.join() === '2026-12-05' && /sáb 5 de diciembre \(3 de 5\)/.test(r.mensajes[0].texto), r);
voz(r, 'organiza');

// 8 · Datos que no sirven → escalar
ok('sin total', d({ conteos: 'Sáb 5 dic 2 de 2' }).nivel === 'escalar');
ok('sin conteos', d({ total: 3, conteos: '' }).motivo === 'sin_conteos');
ok('total distinto', d({ total: 3, conteos: 'Sáb 5 dic 2 de 2' }).motivo === 'total_distinto');
ok('conteo mayor', d({ total: 3, conteos: [{ fecha: '2026-12-05', n: 4 }] }).motivo === 'conteo_mayor_que_total');

// 9 · Anticipación (decisión del equipo; apagada por defecto). Con 72 h, el 30/11 queda fuera
r = d({ total: 3, conteos: [{ fecha: '2026-11-30', n: 3 }, { fecha: '2026-12-05', n: 3 }] }, { anticipacion_h: 72 });
ok('anticipación · saca la cercana', r.fechas.join() === '2026-12-05' && r.marcas.includes('fechas_fuera_por_anticipacion'), r);
r = d({ total: 3, conteos: [{ fecha: '2026-11-20', n: 3 }, { fecha: '2026-12-05', n: 3 }] });
ok('fechas pasadas fuera', r.fechas.join() === '2026-12-05', r);

// 10 · Nunca nombres: los textos solo llevan conteos (el módulo no recibe nombres)
r = d({ total: 6, conteos: 'Sáb 5 dic 5 de 6' });
ok('6 personas · nivel 1', r.nivel === 1);

console.log(fallas ? '✗ ' + fallas + ' fallas' : '✓ agenda.js: todo bien');
process.exit(fallas ? 1 : 0);
