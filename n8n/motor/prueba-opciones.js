#!/usr/bin/env node
// Prueba sin red de motor/opciones.js (W1 de E1.5). Datos ficticios, n = 0: verificación técnica, nunca personas reales.
// Uso: node n8n/motor/prueba-opciones.js — tiene que terminar en ✓.
'use strict';
global.SINTONIA = require('../snippets/sintonia-e1.js');
const O = require('./opciones.js');
let ok = 0, mal = 0;
const caso = (nombre, cond, extra) => { if (cond) ok++; else { mal++; console.log('✗', nombre, extra === undefined ? '' : JSON.stringify(extra)); } };

const ops = [
  { tipo: 'exacta', titulo: 'Tarde de juegos de mesa y café', por_que: 'Para conversar sin afán.', presupuesto_aprox: '$35.000 – $60.000', hora_salida: '3:00 p. m.', paradas: [{ id: 'X1', nombre: 'Café Ficticio Uno', zona: 'San Antonio' }] },
  { tipo: 'intermedia', titulo: 'Picnic al atardecer', por_que: 'Para los que quieren aire libre.', presupuesto_aprox: '20 mil', paradas: [{ id: 'X2', nombre: 'Parque de Prueba', zona: 'Oeste' }] },
  { tipo: 'diferente', titulo: 'Karaoke', por_que: 'Para cantar en grupo.', presupuesto_aprox: '$45.000 por persona', paradas: [{ id: 'X3', nombre: 'Lugar Ficticio Tres', zona: 'Granada' }, { id: 'X4', nombre: 'Heladería Ficticia', zona: 'Granada' }] },
];
const resp = { ok: true, opciones: ops };
const futuro = (d) => { const t = new Date(Date.now() + d * 864e5 - 5 * 36e5); return t.toISOString().slice(0, 10); };
const cmd = (r) => r.mensajes.map((m) => m.paso).join(' ');

// 1 · Una fecha o ninguna: sin /dia; orden de la consola 2.16.0
for (const fechas of ['', futuro(5)]) {
  const r = O.armar({ plan_id: 'PRUEBA-W1', respuesta: resp, fechas });
  caso('ok sin varias fechas ' + fechas, r.ok, r.motivo);
  caso('orden sin /dia ' + fechas, cmd(r) === '/opciones /opcion_1 /opcion_2 /opcion_3 /encuesta', cmd(r));
}
// 2 · Dos o más fechas: /dia antes de /encuesta, y la intro dice «el plan y el día»
{
  const r = O.armar({ plan_id: 'PRUEBA-W1', respuesta: resp, fechas: futuro(5) + ', ' + futuro(6) });
  caso('orden con /dia', cmd(r) === '/opciones /opcion_1 /opcion_2 /opcion_3 /dia /encuesta', cmd(r));
  caso('intro con el día', /votan el plan y el día/.test(r.mensajes[0].texto), r.mensajes[0].texto);
  const dia = JSON.parse(r.mensajes.find((m) => m.paso === '/dia').encuesta);
  caso('/dia con 2 fechas', dia.ops.length === 2 && dia.multi === true, dia);
  caso('fechas normalizadas', /^\d{4}\/\d{2}\/\d{2}, \d{4}\/\d{2}\/\d{2}$/.test(r.fechas), r.fechas);
}
// 3 · Con opcion_n = 'consola': textos idénticos a la consola (snippet) y encuesta nativa
{
  const r = O.armar({ plan_id: 'PRUEBA-W1', respuesta: resp, opcion_n: 'consola' });
  const ctx = { plan: { plan_id: 'PRUEBA-W1', grupo_id: 'G', estado: 'votando', opciones: ops }, grupo: { grupo_id: 'G', disponibilidad: '', miembros: [] } };
  for (const m of r.mensajes) {
    const t = SINTONIA.texto(m.paso, ctx);
    caso('texto igual a la consola ' + m.paso, m.texto === (t.txts || []).join('\n'), m.texto);
  }
  const enc = r.mensajes[r.mensajes.length - 1];
  const p = JSON.parse(enc.encuesta);
  caso('encuesta al final', enc.paso === '/encuesta' && enc.texto === '', enc);
  caso('encuesta con 3 + 2 opciones', p.ops.length === 5 && p.ops[3] === 'Cualquiera me sirve' && p.ops[4] === 'Ninguna me sirve', p.ops);
  caso('encuesta de varias respuestas', p.multi === true && p.q === '¿Cuál les suena más?', p);
  caso('títulos ≤ 30 en la encuesta', p.ops.every((o) => o.length <= 30), p.ops);
  caso('msg_opciones solo en la encuesta', r.mensajes.filter((m) => m.evento_msg).map((m) => m.paso + ':' + m.evento_msg).join() === '/encuesta:msg_opciones');
  caso('sin corchetes', r.mensajes.every((m) => !SINTONIA.tieneCorchetes({ txts: [m.texto], poll: m.encuesta ? JSON.parse(m.encuesta) : null })));
  caso('opción con precio único', /aprox\. \$48\.000 por persona/.test(r.mensajes[1].texto), r.mensajes[1].texto);
  caso('opción con 2 paradas', /Lugar Ficticio Tres → Heladería Ficticia \(Granada\)/.test(r.mensajes[3].texto), r.mensajes[3].texto);
  caso('sin redactar por defecto (Ruta A)', r.mensajes.every((m) => m.redactar === null));
}
// 4 · Con Redactor (Ruta B) y opcion_n = 'consola': solo los textos, con bloque y sin los valores fuera del bloque
{
  const r = O.armar({ plan_id: 'PRUEBA-W1', respuesta: resp, redactar: true, opcion_n: 'consola' });
  const conRed = r.mensajes.filter((m) => m.redactar);
  caso('redacta los 4 textos', conRed.map((m) => m.paso).join(' ') === '/opciones /opcion_1 /opcion_2 /opcion_3', conRed.map((m) => m.paso));
  caso('la encuesta no se redacta', r.mensajes.find((m) => m.paso === '/encuesta').redactar === null);
  const o1 = conRed[1].redactar, b = JSON.parse(o1.bloque_json);
  caso('bloque con Dónde y Mapa', b.some((l) => l.startsWith('Dónde:')) && b.some((l) => l.startsWith('Mapa:')), b);
  caso('bloque con el título', b.some((l) => l.includes('Tarde de juegos de mesa')), b);
  caso('plantilla = texto de E1', o1.plantilla === conRed[1].texto);
  caso('req_id válido para el backend', /^[\w-]{8,80}$/.test(o1.req_id) && o1.flujo === 'W1', o1.req_id);
  caso('describe sin valores', !/Café|Parque|\$/.test(o1.describe), o1.describe);
}
// 5 · Fallos: no sale nada
{
  caso('backend falló', O.armar({ plan_id: 'P', respuesta: { ok: false, error: 'no_autorizado' } }).motivo === 'proponer_ia_fallo:no_autorizado');
  caso('sin opciones', O.armar({ plan_id: 'P', respuesta: { ok: true, opciones: [] } }).motivo === 'sin_opciones');
  caso('respuesta no JSON', O.armar({ plan_id: 'P', respuesta: { data: '<html>' } }).motivo === 'proponer_ia_fallo:respuesta_no_json');
  caso('respuesta como texto JSON', O.armar({ plan_id: 'P', respuesta: { data: JSON.stringify(resp) } }).ok === true);
  const sinParadas = O.armar({ plan_id: 'P', respuesta: { ok: true, opciones: [{ titulo: 'X', paradas: [] }, ops[1]] } });
  caso('2 opciones: sin /opcion_3', cmd(sinParadas).indexOf('/opcion_3') < 0 && sinParadas.ok, cmd(sinParadas));
  const r2 = O.armar({ plan_id: 'P', respuesta: { ok: true, opciones: [ops[0], ops[1]] } });
  caso('encuesta con 2 + 2', JSON.parse(r2.mensajes[r2.mensajes.length - 1].encuesta).ops.length === 4);
  caso('fallo sin mensajes', O.armar({ plan_id: 'P', respuesta: null }).mensajes.length === 0);
}
// 7 · d4 = B (por defecto): /opcion_n solo con el inventario, sin el «por qué» y sin Redactor
{
  const conCosto = ops.map((o, i) => Object.assign({}, o, { paradas: o.paradas.map((q, k) => Object.assign({}, q, { costo_aprox: i === 0 ? '$20.000 - $30.000' : i === 2 ? (k === 0 ? '35000' : '') : '15 mil' })) }));
  const r = O.armar({ plan_id: 'PRUEBA-W1', respuesta: { ok: true, opciones: conCosto }, redactar: true });
  const op = (n) => r.mensajes.find((m) => m.paso === '/opcion_' + n);
  caso('d4 B: modo inventario por defecto', r.opcion_n === 'inventario');
  caso('d4 B: sin el por qué', !/Para conversar|aire libre|cantar/.test(r.mensajes.map((m) => m.texto).join('\n')), op(1).texto);
  caso('d4 B: título de la encuesta se queda', /^Opción 1 · Tarde de juegos de mesa y café\nDónde:/.test(op(1).texto), op(1).texto);
  caso('d4 B: precio del inventario, un valor', /aprox\. \$25\.000 por persona/.test(op(1).texto) && /aprox\. \$15\.000 por persona/.test(op(2).texto), [op(1).texto, op(2).texto]);
  caso('d4 B: una parada sin costo = sin precio', !/aprox\./.test(op(3).texto), op(3).texto);
  caso('d4 B: no usa presupuesto_aprox de Gemini', !/48\.000|45\.000/.test(r.mensajes.map((m) => m.texto).join('\n')));
  caso('d4 B: /opcion_n nunca pasa por el Redactor', [1, 2, 3].every((n) => op(n).redactar === null));
  caso('d4 B: /opciones sí puede redactarse', r.mensajes.find((m) => m.paso === '/opciones').redactar !== null);
  const enc = JSON.parse(r.mensajes.find((m) => m.paso === '/encuesta').encuesta);
  caso('d4 B: encuesta igual a la consola', enc.ops[0] === SINTONIA.corto(ops[0].titulo) && enc.ops.length === 5, enc.ops);
  caso('d4 B: sin corchetes', r.mensajes.every((m) => !SINTONIA.tieneCorchetes({ txts: [m.texto] })));
  caso('precioInventario suma dos paradas', O.precioInventario([{ costo_aprox: '$10.000' }, { costo_aprox: '$8.000' }]) === '$18.000');
  caso('precioInventario sin paradas', O.precioInventario([]) === '');
  caso('precioInventario «Gratis» = sin precio', O.precioInventario([{ costo_aprox: 'Gratis' }]) === '');
}
// 6 · Fechas
caso('fechas pasadas no cuentan', O.armar({ plan_id: 'P', respuesta: resp, fechas: '2020-01-04, 2020-01-05' }).mensajes.every((m) => m.paso !== '/dia'));
caso('fechas basura', O.fechasTxt('mañana, 12/06') === '');
caso('fechas en lista', O.fechasTxt(['2026-12-06', '2026/12/07']) === '2026/12/06, 2026/12/07');

console.log(mal ? `✗ ${mal} de ${ok + mal} casos fallaron` : `✓ ${ok} casos`);
process.exit(mal ? 1 : 0);
