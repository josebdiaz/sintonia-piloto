// node n8n/motor/prueba-evento-grupo.js · sin red ni WhatsApp (verificación técnica, n = 0)
const EG = require('./evento-grupo.js');
const SINTONIA = require('../snippets/sintonia-e1.js');
const CIERRE = (() => { try { return require('./cierre.js'); } catch (e) { return null; } })();
const G = '120363000000000000@g.us';   // ficticio (JID_EJEMPLO de tools/revisar-datos.py)
const AHORA = '2026-12-03T15:00:00Z';  // 10:00 a. m. en Cali
const EV = { titulo: 'Bolos y comida', descripcion: 'Bolera de prueba · salida sugerida 6:30 p. m.', fecha: 'Sábado 5 de dic.', hora: '7:30 p. m.', ubicacion: 'Bolera de prueba, Calle 1 # 2-3', mapa: '' };
let ok = 0, mal = 0;
const caso = (n, f) => { let r; try { r = f(); } catch (e) { r = e.message; } if (r === true) ok++; else { mal++; console.log('✗', n, '→', r); } };
const base = (o) => Object.assign({ plan_id: 'pl_0000000000', grupo_wa: G, hora_encuentro: '2026-12-05 19:30', evento: EV, ahora_iso: AHORA }, o || {});

caso('arma el cuerpo del servicio', () => { const a = EG.armar(base());
  return a.ok && a.cuerpo.grupo === G && a.cuerpo.inicio === '2026-12-05 19:30' && a.cuerpo.titulo === EV.titulo && a.cuerpo.lugar.nombre === EV.ubicacion && a.cuerpo.req_id === 'e15_pl_0000000000_evento'; });
caso('sin fin: el motor no inventa hora de término', () => !('fin' in EG.armar(base()).cuerpo));
caso('evento como texto JSON (entrada de subflujo)', () => EG.armar(base({ evento: JSON.stringify(EV) })).ok);
caso('hora con T', () => EG.armar(base({ hora_encuentro: '2026-12-05T19:30' })).cuerpo.inicio === '2026-12-05 19:30');
caso('sin grupo', () => EG.armar(base({ grupo_wa: '' })).motivo === 'sin_grupo_wa');
caso('sin datos de evento', () => EG.armar(base({ evento: null })).motivo === 'sin_datos_de_evento' && EG.armar(base({ evento: 'null' })).motivo === 'sin_datos_de_evento');
caso('sin hora', () => EG.armar(base({ hora_encuentro: '' })).motivo === 'sin_hora_encuentro');
caso('hora pasada (Cali UTC-5)', () => EG.armar(base({ hora_encuentro: '2026-12-03 09:59' })).motivo === 'hora_pasada' && EG.armar(base({ hora_encuentro: '2026-12-03 10:01' })).ok);
caso('n8n.N3: corchetes no salen', () => EG.armar(base({ evento: Object.assign({}, EV, { ubicacion: '[lugar]' }) })).motivo === 'texto_con_corchetes');
caso('título largo', () => EG.armar(base({ evento: Object.assign({}, EV, { titulo: 'x'.repeat(101) }) })).motivo === 'titulo_largo');
caso('lugar vacío se omite', () => !('lugar' in EG.armar(base({ evento: Object.assign({}, EV, { ubicacion: '' }) })).cuerpo));
caso('leer: creado', () => { const r = EG.leer(200, { ok: true, evento_id: '3EB0ABCDEF123456' }); return r.ok && r.evento_id === '3EB0ABCDEF123456' && !r.ya_existia; });
caso('leer: ya existía (n8n repitió)', () => EG.leer(200, '{"ok":true,"evento_id":"3EB0ABCDEF123456","ya_existia":true}').ya_existia === true);
caso('leer: pausa, sin conexión, grupo no permitido', () => EG.leer(423, { ok: false, error: 'pausa' }).motivo === 'eventos_pausa'
  && EG.leer(503, { ok: false, error: 'sin_conexion' }).motivo === 'eventos_sin_conexion' && EG.leer(403, { error: 'grupo_no_permitido' }).motivo === 'eventos_grupo_no_permitido');
caso('leer: sin respuesta', () => EG.leer(undefined, '').motivo === 'eventos_sin_respuesta' && EG.leer(200, { ok: true }).ok === false);
caso('/asistencia igual a la consola 2.16.0', () => { const p = SINTONIA.texto('/asistencia', {}).poll; return JSON.stringify(EG.ASISTENCIA) === JSON.stringify({ q: p.q, ops: p.ops, multi: p.multi }) || JSON.stringify(p); });
caso('/asistencia sin corchetes y con 1 respuesta', () => { const p = JSON.parse(EG.asistencia()); return p.multi === false && p.ops.length === 2 && !/[[\]]/.test(p.q + p.ops.join('')); });
caso('respuesta: solo conteos', () => { const r = EG.respuesta({ tipo: 'respuesta_evento', evento_id: '3EB0ABCDEF123456', plan_id: 'pl_0000000000', conteos: { voy: 3, no_voy: 1, tal_vez: 0, respondieron: 4 }, votante: 'abc123' });
  return r.ok && r.fila.ev_voy === '3' && r.fila.ev_respondieron === '4' && !JSON.stringify(r).includes('abc123'); });
caso('respuesta: rechaza lo raro', () => EG.respuesta({ tipo: 'otro' }).ok === false && EG.respuesta({ tipo: 'respuesta_evento', evento_id: 'x' }).ok === false
  && EG.respuesta({ tipo: 'respuesta_evento', evento_id: '3EB0ABCDEF123456', conteos: { voy: -1, no_voy: 0, tal_vez: 0 } }).motivo === 'conteos');
caso('aviso apagado = texto de W3 hasta el 2/12 (ola.D6)', () => EG.avisos.apagado('pl_x') === 'Plan pl_x confirmado en el grupo. Toca /evento: crear el evento de WhatsApp con los datos del plan. Si no lo creas, manda /asistencia (encuesta «¿Van?» · Me apunto / No puedo, una sola respuesta). Tus minutos van a «Mago in».');
caso('avisos sin nombres ni números', () => [EG.avisos.fallo('pl_x', 'eventos_pausa'), EG.avisos.asistencia_ok('pl_x', 'm'), EG.avisos.asistencia_mal('pl_x', 'm', 'e')].every((t) => !/\d{7,}/.test(t)));
if (CIERRE && CIERRE.decidir) caso('lo que da cierre.js alcanza para armar', () => {
  const s = SINTONIA.texto('/evento', { plan: { plan_id: 'pl_0000000000', grupo_id: 'G', estado: 'cerrado', elegida: 0, hora_encuentro: '2026-12-05 19:30',
    opciones: [{ titulo: 'Bolos y comida', hora: '7:30 p. m.', paradas: [{ nombre: 'Bolera de prueba', direccion: 'Calle 1 # 2-3' }] }], t_cerrado: AHORA }, grupo: { grupo_id: 'G', miembros: [] } });
  if (!s || !s.evento) return 'snippet sin evento';
  const a = EG.armar(base({ evento: s.evento })); return a.ok || a.motivo; });

console.log(`${ok} de ${ok + mal} ${mal ? '✗' : '✓'}`);
process.exit(mal ? 1 : 0);
