// node prueba.js · utilidades del servicio de eventos, sin red
import { horaCali, armarEvento, tipoRespuesta, contar, seudonimo, grupos, gruposDeArchivo, aviso } from './evento.js';

const AHORA = new Date('2026-11-28T19:00:00Z');   // 2:00 p. m. en Cali
const G = '120363000000000000@g.us';              // ficticio (JID_EJEMPLO de tools/revisar-datos.py)
const S = '@' + 's.whatsapp.net';                // así no parece un correo
let ok = 0, mal = 0;
const caso = (n, f) => { let r; try { r = f(); } catch (e) { r = e.message; } if (r === true) ok++; else { mal++; console.log('✗', n, '→', r); } };

caso('hora de Cali es UTC-5', () => horaCali('2026-11-30 19:30').toISOString() === '2026-12-01T00:30:00.000Z');
caso('hora con T', () => horaCali('2026-11-30T07:05').toISOString() === '2026-11-30T12:05:00.000Z');
caso('hora inválida', () => horaCali('30/11/2026 7pm') === null && horaCali('') === null);
caso('evento mínimo', () => { const a = armarEvento({ titulo: 'Plan de prueba', inicio: '2026-11-30 19:30' }, AHORA);
  return a.ok && a.contenido.event.name === 'Plan de prueba' && a.contenido.event.startDate instanceof Date && a.contenido.event.extraGuestsAllowed === false; });
caso('evento completo', () => { const a = armarEvento({ titulo: 'Plan', descripcion: 'Salida sugerida 6:45 p. m.', inicio: '2026-11-30 19:30', fin: '2026-11-30 22:00',
  lugar: { nombre: 'Parque de prueba', direccion: 'Calle 1 # 2-3, Cali', lat: 3.45, lng: -76.53 } }, AHORA);
  const e = a.ok && a.contenido.event; return !!e && e.location.degreesLatitude === 3.45 && e.location.name === 'Parque de prueba' && e.endDate > e.startDate; });
caso('sin título', () => armarEvento({ inicio: '2026-11-30 19:30' }, AHORA).error === 'falta_titulo');
caso('inicio pasado', () => armarEvento({ titulo: 'x', inicio: '2026-11-28 13:00' }, AHORA).error === 'inicio_pasado');
caso('fin antes del inicio', () => armarEvento({ titulo: 'x', inicio: '2026-11-30 19:30', fin: '2026-11-30 19:00' }, AHORA).error === 'fin_invalido');
caso('corchetes en el título (n8n.N3)', () => armarEvento({ titulo: '[plan]', inicio: '2026-11-30 19:30' }, AHORA).error === 'texto_con_corchetes');
caso('plantilla sin llenar en el lugar', () => armarEvento({ titulo: 'x', inicio: '2026-11-30 19:30', lugar: { nombre: '{lugar}' } }, AHORA).error === 'texto_con_corchetes');
caso('coordenadas malas', () => armarEvento({ titulo: 'x', inicio: '2026-11-30 19:30', lugar: { nombre: 'a', lat: 200, lng: 0 } }, AHORA).error === 'coordenadas_invalidas');
caso('lugar vacío se omite', () => armarEvento({ titulo: 'x', inicio: '2026-11-30 19:30', lugar: {} }, AHORA).contenido.event.location === undefined);
caso('tipos de respuesta', () => tipoRespuesta(1) === 'voy' && tipoRespuesta(2) === 'no_voy' && tipoRespuesta(3) === 'tal_vez' && tipoRespuesta(0) === null);
caso('conteo solo con conteos', () => JSON.stringify(contar({ a: 'voy', b: 'voy', c: 'no_voy', d: 'tal_vez' })) === '{"voy":2,"no_voy":1,"tal_vez":1,"respondieron":4}');
caso('cambiar respuesta no duplica', () => { const r = {}; r.a = 'voy'; r.a = 'no_voy'; return contar(r).respondieron === 1 && contar(r).no_voy === 1; });
caso('seudónimo estable y sin número', () => { const s = seudonimo('573000000000:12' + S, 'sal');
  return s === seudonimo('573000000000' + S, 'sal') && s.length === 12 && !s.includes('573'); });
caso('grupos válidos', () => { const g = grupos(G + ', malo, 123' + S); return g.size === 1 && g.has(G); });

// v0.2
const ARCH = JSON.stringify({ v: 1, grupos: { g_0a1b2c3d4e: { jid: G, estado: 'confirmado' }, g_0000000001: { jid: G.replace('000@', '001@'), estado: 'creado' }, malo: { jid: G, estado: 'confirmado' } } });
caso('archivo: solo grupos confirmados', () => { const g = gruposDeArchivo(ARCH); return g.size === 1 && g.has(G); });
caso('archivo dañado no rompe', () => gruposDeArchivo('{no es json').size === 0 && gruposDeArchivo('').size === 0);
caso('aviso a n8n sin seudónimo', () => { const a = aviso('EV1', { plan_id: 'pl_0000000000', respuestas: { abc: 'voy' } }, contar({ abc: 'voy' }));
  return a.tipo === 'respuesta_evento' && a.plan_id === 'pl_0000000000' && a.conteos.voy === 1 && !JSON.stringify(a).includes('abc'); });

console.log(`${ok} de ${ok + mal} ${mal ? '✗' : '✓'}`);
process.exit(mal ? 1 : 0);
