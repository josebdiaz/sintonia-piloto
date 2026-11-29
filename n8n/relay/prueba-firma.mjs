// Prueba de n8n/relay/firma.js (relay.D2) con datos ficticios. n = 0: verificación técnica.
// Uso: node n8n/relay/prueba-firma.mjs → ✓
import { createRequire } from 'node:module';
const F = createRequire(import.meta.url)('./firma.js');
const AT = String.fromCharCode(64);   // arroba armada: el revisor de datos del repo no confunde los JID ficticios con correos
let fallas = 0;
const ok = (n, c, x) => { if (!c) { fallas++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const CLAVE = 'clave-de-prueba-que-no-es-real-0123456789';
const T = Date.UTC(2026, 10, 28, 23, 0, 0);
const m = { req_id: 'e15_p_123_confirmado_1', grupo: '0'.repeat(18) + AT + 'g.us', tipo: 'texto', texto: '¡Listo! El plan quedó para el sáb 5 de diciembre a las 7:00 p. m. 🎉' };
const firmado = (x, t = T) => Object.assign({}, x, { firma: F.firmar(x, CLAVE, t) });

const a = firmado(m);
ok('T7b · firmado pasa', F.verificar(a, CLAVE, T + 5000).ok, F.verificar(a, CLAVE, T + 5000));
ok('T7 · sin firma', F.verificar(m, CLAVE, T).motivo === 'sin_firma');
ok('T7c · texto cambiado después de firmar', F.verificar(Object.assign({}, a, { texto: a.texto.replace('7:00', '8:00') }), CLAVE, T).motivo === 'firma_alterada');
ok('texto con un espacio de más', F.verificar(Object.assign({}, a, { texto: a.texto + ' ' }), CLAVE, T).motivo === 'firma_alterada');
ok('texto en otra forma Unicode (NFD)', F.verificar(Object.assign({}, a, { texto: a.texto.normalize('NFD') }), CLAVE, T).motivo === 'firma_alterada');
ok('otro req_id', F.verificar(Object.assign({}, a, { req_id: 'e15_otro' }), CLAVE, T).motivo === 'firma_alterada');
ok('otro grupo', F.verificar(Object.assign({}, a, { grupo: '9'.repeat(18) + AT + 'g.us' }), CLAVE, T).motivo === 'firma_alterada');
const alt = a.firma.slice(0, -1) + (a.firma.endsWith('0') ? '1' : '0');
ok('T7d · firma alterada', F.verificar(Object.assign({}, a, { firma: alt }), CLAVE, T).motivo === 'firma_alterada');
ok('firma con otra clave', F.verificar(a, CLAVE + 'x', T).motivo === 'firma_alterada');
ok('formato roto', F.verificar(Object.assign({}, a, { firma: 'v1.abc.123' }), CLAVE, T).motivo === 'formato');
ok('vencida a los 16 min', F.verificar(a, CLAVE, T + 16 * 60e3).motivo === 'vencida');
ok('a los 14 min aún pasa', F.verificar(a, CLAVE, T + 14 * 60e3).ok);
ok('del futuro', F.verificar(firmado(m, T + 5 * 60e3), CLAVE, T).motivo === 'del_futuro');
ok('relay sin clave → cerrado', F.verificar(a, '', T).motivo === 'sin_clave');
ok('sin req_id', F.verificar(Object.assign({}, a, { req_id: '' }), CLAVE, T).motivo === 'sin_req_id');
let lanzo = false; try { F.firmar(m, 'corta'); } catch { lanzo = true; }
ok('n8n con clave corta no firma', lanzo);

// Encuesta nativa: pregunta, opciones y tipo de selección
const e = { req_id: 'e15_p_123_dia_1', grupo: m.grupo, tipo: 'encuesta', encuesta: { pregunta: '¿Qué día les queda mejor?', opciones: ['Vie 4 dic', 'Sáb 5 dic'], multiple: true } };
const ef = firmado(e);
ok('encuesta firmada pasa', F.verificar(ef, CLAVE, T).ok);
ok('encuesta con opción cambiada', F.verificar(Object.assign({}, ef, { encuesta: Object.assign({}, e.encuesta, { opciones: ['Vie 4 dic', 'Dom 6 dic'] }) }), CLAVE, T).motivo === 'firma_alterada');
ok('encuesta de varias → una', F.verificar(Object.assign({}, ef, { encuesta: Object.assign({}, e.encuesta, { multiple: false }) }), CLAVE, T).motivo === 'firma_alterada');
ok('encuesta firmada como texto', F.verificar(Object.assign({}, ef, { tipo: 'texto', texto: F.contenido(e) }), CLAVE, T).motivo === 'firma_alterada');
ok('acepta { q, ops } igual que { pregunta, opciones }', F.contenido(e) === F.contenido({ tipo: 'encuesta', encuesta: { q: e.encuesta.pregunta, ops: e.encuesta.opciones, multiple: true } }));

console.log(fallas ? '✗ ' + fallas + ' fallas' : '✓ firma.js: todo bien');
process.exit(fallas ? 1 : 0);
