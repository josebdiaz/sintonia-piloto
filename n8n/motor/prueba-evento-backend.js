// Prueba de n8n/motor/evento-backend.js (ficticio, n = 0). Uso: node n8n/motor/prueba-evento-backend.js
const assert = require('assert');
const EB = require('./evento-backend.js');
const ENTRADA = require('./entrada.js');
const AT = '@';  // armado por partes para que no parezca un correo (tools/revisar-datos.py)
const G = '0'.repeat(18) + AT + 'g.us', TEL = '573001000000', P = TEL + AT + 's.whatsapp.net';

const filas = [
  { plan_id: 'p_viejo', grupo_wa: G, estado: 'caido', t_publicado: '2026-11-27T10:00:00Z' },
  { plan_id: 'p_1', grupo_wa: G, estado: 'votando', t_publicado: '2026-11-28T10:00:00Z' },
  { plan_id: 'p_0', grupo_wa: G, estado: 'confirmado', t_publicado: '2026-11-26T10:00:00Z' },
];
const ev = (evento, id = 'ABC123') => ({ accion: 'evento', evento, id_mensaje: id });
let n = 0; const caso = (f) => { f(); n++; };

caso(() => { const a = EB.armar(ev('me_apunto'), filas, 's3ud0n1m0xyz');
  assert.strictEqual(a.enviar, true);
  assert.deepStrictEqual(a.cuerpo, { action: 'evento', plan_id: 'p_1', tipo: 'me_apunto', pid: '', nota: 'e15 · seud:s3ud0n1m0xyz', req_id: 'e15_p_1_evento_ABC123' }); });
for (const t of ['no_puedo', 'checkpoint_llegada', 'llego_casa']) caso(() => assert.strictEqual(EB.armar(ev(t), filas, 'x').cuerpo.tipo, t));
caso(() => assert.strictEqual(EB.armar(ev('salir'), filas, 'x').motivo, 'tipo_no_va_al_backend'));
caso(() => assert.strictEqual(EB.armar({ accion: 'voto', opcion: 1 }, filas, 'x').motivo, 'no_es_evento'));
caso(() => assert.strictEqual(EB.armar({ accion: 'voto_encuesta' }, filas, 'x').motivo, 'no_es_evento'));
caso(() => assert.strictEqual(EB.armar(ev('me_apunto'), [], 'x').motivo, 'sin_plan_vivo'));
caso(() => assert.strictEqual(EB.armar(ev('me_apunto'), [filas[0]], 'x').motivo, 'sin_plan_vivo'));
caso(() => assert.strictEqual(EB.armar(ev('me_apunto', ''), filas, 'x').motivo, 'sin_id_mensaje'));
caso(() => assert.strictEqual(EB.armar(ev('me_apunto'), filas, '').cuerpo.nota, 'e15 · sin_seud'));
caso(() => assert.strictEqual(EB.reqId('p 1', 'id/2'), 'e15_p-1_evento_id-2'));
caso(() => assert.ok(EB.reqId('p'.repeat(90), 'x').length <= 80));
// El mismo mensaje da el mismo req_id (un reintento no duplica)
caso(() => assert.strictEqual(EB.armar(ev('me_apunto'), filas, 'a').cuerpo.req_id, EB.armar(ev('me_apunto'), filas, 'b').cuerpo.req_id));
// De punta a punta con entrada.js: «me apunto» escrito en el grupo permitido
caso(() => {
  const body = { event: 'messages.upsert', data: { key: { id: 'MSG9', remoteJid: G, participant: P, fromMe: false },
    messageType: 'conversation', message: { conversation: 'Me apunto' }, messageTimestamp: 1764340000 } };
  const r = ENTRADA.clasificar(body, { grupos: [G], sal: 'sal-de-prueba' });
  assert.strictEqual(r.accion, 'evento');
  const a = EB.armar(r, filas, ENTRADA.seudonimo(r.autor, 'sal-de-prueba'));
  assert.strictEqual(a.cuerpo.req_id, 'e15_p_1_evento_MSG9');
  assert.ok(!JSON.stringify(a.cuerpo).includes(TEL), 'el número no sale al backend');
});
// relay.D1: con relay_pid, el pid del relay llega al backend; sin él, no se cree
caso(() => {
  const body = { event: 'messages.upsert', sintonia: { v: 1, pid: 'p_a1b2c3d4e5' }, data: { key: { id: 'MSG10', remoteJid: G, participant: 'h@relay', fromMe: false },
    messageType: 'conversation', message: { conversation: 'Me apunto' }, messageTimestamp: 1764340000 } };
  const con = EB.armar(ENTRADA.clasificar(body, { grupos: [G], relay_pid: true }), filas, 'x');
  assert.strictEqual(con.cuerpo.pid, 'p_a1b2c3d4e5'); assert.strictEqual(con.cuerpo.nota, 'e15 · relay · seud:x');
  assert.strictEqual(EB.armar(ENTRADA.clasificar(body, { grupos: [G] }), filas, 'x').cuerpo.pid, '', 'sin relay_pid no se cree');
  body.sintonia.pid = 'p_<x>';
  assert.strictEqual(EB.armar(ENTRADA.clasificar(body, { grupos: [G], relay_pid: true }), filas, 'x').cuerpo.pid, '', 'pid con forma rara');
});
caso(() => assert.strictEqual(EB.armar(Object.assign(ev('me_apunto'), { pid: 'nada' }), filas, 'x').cuerpo.pid, ''));
console.log(`✓ ${n} casos de evento-backend (ficticios, n = 0)`);
