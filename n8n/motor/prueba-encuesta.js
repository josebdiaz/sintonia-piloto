// Prueba de n8n/motor/encuesta-enviar.js con datos ficticios. n = 0: verificación técnica.
// Uso: node n8n/motor/prueba-encuesta.js   → tiene que terminar en ✓
const E = require('./encuesta-enviar.js');
const c = require('crypto'); const sha = (t) => c.createHash('sha256').update(t).digest('base64');
const S = require('../snippets/sintonia-e1.js');
let fallas = 0; const ok = (cond, nombre, extra) => { if (!cond) { fallas++; console.log('✗', nombre, extra === undefined ? '' : JSON.stringify(extra)); } };
const v = (enc) => E.validarEncuesta(enc, sha);
ok(v('').es_encuesta === false && v('').encuesta_valida === true, 'sin encuesta pasa como texto');
const a = v(JSON.stringify({ q: '¿Cuál les suena más?', ops: ['Opción A', 'Opción B'], multi: true }));
ok(a.es_encuesta && a.poll.selectableCount === 2 && a.poll.values.length === 2 && a.poll.name.startsWith('¿Cuál'), 'varias respuestas', a);
ok(JSON.parse(a.shas)[sha('Opción A')] === 'Opción A', 'huella de cada opción', a.shas);
ok(v({ q: '¿Van?', ops: ['Me apunto', 'No puedo'] }).poll.selectableCount === 1, 'una respuesta');
ok(v('{no es json').motivo_encuesta === 'encuesta_mal_formada', 'mal formada');
ok(v({ q: '', ops: ['A', 'B'] }).motivo_encuesta === 'encuesta_sin_pregunta', 'sin pregunta');
ok(v({ q: 'P', ops: ['A'] }).motivo_encuesta === 'encuesta_1_opciones', 'una sola opción');
ok(v({ q: 'P', ops: Array.from({ length: 13 }, (_, i) => 'O' + i) }).motivo_encuesta === 'encuesta_13_opciones', '13 opciones');
ok(v({ q: 'P', ops: ['A', 'a'] }).motivo_encuesta === 'encuesta_opciones_repetidas', 'repetidas');
ok(v({ q: 'P', ops: ['A', 'x'.repeat(101)] }).motivo_encuesta === 'encuesta_muy_larga', 'opción larga');
ok(v({ q: '¿Qué día [fecha]?', ops: ['A', 'B'] }).motivo_encuesta === 'encuesta_con_corchetes', 'corchetes');
ok(v({ q: 'P', ops: ['A', '{{ x }}'] }).encuesta_valida === false, 'llaves de n8n');
ok(E.validarEncuesta({ q: 'P', ops: ['A', 'B'] }, null).es_encuesta === true, 'sin crypto igual envía');
// Las encuestas que arman los snippets de la consola 2.16.0 pasan la validación tal cual
const dia = (k) => new Date(Date.now() + k * 864e5).toISOString().slice(0, 10).replace(/-/g, '/');
const ops = [{ titulo: 'Tarde de juegos de mesa y café', presupuesto_aprox: '$35.000 – $60.000', paradas: [{ id: 'X1', nombre: 'Café Ficticio', zona: 'San Antonio' }] },
  { titulo: 'Picnic', presupuesto_aprox: '20 mil', paradas: [{ id: 'X2', nombre: 'Parque de Prueba', zona: 'Oeste' }] },
  { titulo: 'Karaoke', presupuesto_aprox: '$80.000', paradas: [{ id: 'X3', nombre: 'Lugar Ficticio', zona: 'Granada' }] }];
const grupo = { grupo_id: 'g_0000000000', disponibilidad: '', miembros: [
  { pid: 'P1', nombre: 'Ana', disponibilidad: 'dias: sabado · franjas: tarde · fechas: ' + [3, 6].map(dia).join(', ') },
  { pid: 'P2', nombre: 'Beto', disponibilidad: 'dias: sabado · franjas: tarde · fechas: ' + [3, 6].map(dia).join(', ') }] };
const plan = { plan_id: 'PLAN-FICTICIO', grupo_id: 'g_0000000000', estado: 'votando', opciones: ops, elegida: '' };
let vistas = 0;
for (const cmd of ['/encuesta', '/dia', '/horario', '/asistencia', '/checkpoint']) {
  let r = null; try { r = S.texto(cmd, { plan, grupo }); } catch (e) { r = null; }
  if (r && r.poll) { vistas++; const x = v(r.poll); ok(x.es_encuesta, 'snippet ' + cmd, [r.poll, x.motivo_encuesta]); }
}
ok(vistas >= 3, 'encuestas de la consola encontradas', vistas);
// El código del nodo corre como en n8n
const fn = new Function('$', '$json', 'require', E.CODIGO_NODO);
const r = fn(() => ({ first: () => ({ json: { encuesta: JSON.stringify({ q: '¿Ya llegaron?', ops: ['Ya llegué', 'Voy en camino', 'No voy a poder'] }) } }) }), { grupo: 'G', tiene_texto: false }, require)[0].json;
ok(r.es_encuesta && r.grupo === 'G' && Object.keys(JSON.parse(r.shas)).length === 3, 'nodo Validar encuesta', r);
// La transformación deja el flujo conectado
// La copia del repo ya trae la rama (se aplicó el 28/11); si no la trae, se aplica aquí
const copia = JSON.parse(require('fs').readFileSync(__dirname + '/../flujos/sw-enviar-mensaje.json', 'utf8'));
const f = copia.nodes.some(n => n.name === 'Validar encuesta') ? copia : E.transformar(copia, { tablaEncuestasId: '' });
ok(f.nodes.find(n => n.name === 'Validar encuesta').parameters.jsCode === E.CODIGO_NODO, 'el nodo de la copia es el código actual');
const nombres = new Set(f.nodes.map(n => n.name));
for (const [o, k] of Object.entries(f.connections)) { ok(nombres.has(o), 'origen ' + o); for (const s of k.main) for (const d of s) ok(nombres.has(d.node), 'destino ' + d.node); }
// Desde el 28/11 (noche) el texto enviado pasa por «Anotar en e15_enviados» (pausa.P2, construir-pausa.py) antes de la encuesta
const trasTexto = f.connections['Enviar al grupo (Evolution)'].main[0][0].node;
const luego = trasTexto === 'Anotar en e15_enviados' ? f.connections['Anotar en e15_enviados'].main[0][0].node : trasTexto;
ok(f.connections['¿Hay texto?'].main[1][0].node === '¿Es encuesta?' && luego === '¿Es encuesta?', 'texto y luego encuesta');
ok(f.nodes.find(n => n.name === 'Enviar encuesta (Evolution)').parameters.url.includes('/message/sendPoll/'), 'sendPoll');
let doble = false; try { E.transformar(f); } catch (e) { doble = true; } ok(doble, 'no se aplica dos veces');
console.log(fallas ? '✗ ' + fallas + ' fallas' : '✓ encuesta en SW · Enviar (ficticio, n = 0)');
process.exit(fallas ? 1 : 0);
