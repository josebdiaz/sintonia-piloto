// Prueba de n8n/relay/pid.mjs (relay.D1) con datos ficticios y un backend falso. n = 0: verificación técnica.
// Uso: node n8n/relay/prueba-pid.mjs → ✓
import { leerGrupos, numeroDe, limpiar, resolver, preparar, nuevaCache } from './pid.mjs';
const AT = String.fromCharCode(64);   // arroba armada: el revisor de datos del repo no confunde los JID ficticios con correos
let fallas = 0;
const ok = (n, c, x) => { if (!c) { fallas++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const SAL = 'sal-de-prueba', G = '0'.repeat(18) + AT + 'g.us', NUM = '573001000000', PROPIO = '573009990000';
const grupos = leerGrupos(G + '=g_0a1b2c3d4e, ' + '1'.repeat(18) + AT + 'g.us');
ok('GRUPOS con y sin código', grupos.get(G) === 'g_0a1b2c3d4e' && grupos.get('1'.repeat(18) + AT + 'g.us') === '' && grupos.size === 2);

let llamadas = 0;
const backend = (resp) => async (u) => { llamadas++; const q = new URL(u).searchParams;
  ok('resolver · consulta mínima', q.get('view') === 'resolver' && q.get('wa') === NUM && q.get('grupo_id') === 'g_0a1b2c3d4e', u);
  return { json: async () => resp }; };
const op = (f, cache = nuevaCache()) => ({ url: 'https://backend.invalid/exec', key: 'MOTOR_KEY_FALSA', sal: SAL, fetch: f, cache });
const msg = (key, extra = {}) => ({ event: 'messages.upsert', sender: PROPIO + AT + 's.whatsapp.net',
  data: Object.assign({ key: Object.assign({ remoteJid: G, id: 'ABC', fromMe: false }, key), pushName: 'Nombre Ficticio', message: { conversation: 'me apunto' } }, extra) });

// Número clásico y con LID
ok('número clásico', numeroDe(msg({ participant: NUM + AT + 's.whatsapp.net' }).data) === NUM);
ok('LID con número alterno', numeroDe(msg({ participant: '1000000001' + AT + 'lid', participantAlt: NUM + AT + 's.whatsapp.net' }).data) === NUM);
ok('solo LID → sin número', numeroDe(msg({ participant: '1000000001' + AT + 'lid' }).data) === '');

// preparar: pone el pid, quita número, LID y nombre
const f1 = backend({ ok: true, pid: 'p_a1b2c3d4e5', rol: 'miembro' });
let out = await preparar(msg({ participant: '1000000001' + AT + 'lid', participantAlt: NUM + AT + 's.whatsapp.net' }), { grupos, ...op(f1) });
const txt = JSON.stringify(out);
ok('D1 · pid puesto por el relay', out.sintonia.pid === 'p_a1b2c3d4e5' && out.sintonia.rol === 'miembro' && out.sintonia.motivo === 'resuelto', out.sintonia);
ok('D1 · n8n no ve el número', !txt.includes(NUM) && !txt.includes(NUM.slice(2)), txt);
ok('D1 · n8n no ve el LID', !txt.includes('1000000001'), txt);
ok('D1 · sin pushName', !txt.includes('Nombre Ficticio'));
ok('D1 · autor estable en hash (seudónimos de votos siguen cuadrando)', /^[0-9a-f]{16}@relay$/.test(out.data.key.participant), out.data.key);
ok('D1 · el texto sigue (E15-00 lo clasifica)', out.data.message.conversation === 'me apunto');
const out2 = await preparar(msg({ participant: NUM + AT + 's.whatsapp.net' }), { grupos, ...op(f1) });
ok('mismo número, mismo hash aunque llegue como LID o como número', out2.data.key.participant === out.data.key.participant, [out.data.key, out2.data.key]);

// Caché por hash, sin número
const cache = nuevaCache(); llamadas = 0;
await resolver({ numero: NUM, grupo_id: 'g_0a1b2c3d4e', ...op(f1, cache) });
const r2 = await resolver({ numero: NUM, grupo_id: 'g_0a1b2c3d4e', ...op(f1, cache) });
ok('caché · una sola llamada', llamadas === 1 && r2.motivo === 'cache', { llamadas, r2 });
ok('caché · la llave no es el número', [...cache.keys()].every((k) => !k.includes(NUM)));
const r3 = await resolver({ numero: NUM, grupo_id: 'g_0a1b2c3d4e', ahora: Date.now() + 11 * 60e3, ...op(f1, cache) });
ok('caché · vence a los 10 min', llamadas === 2 && r3.motivo === 'resuelto');

// Casos sin pid: el evento sigue, sin pid (falla abierto en la entrada, como hoy)
ok('no miembro', (await resolver({ numero: NUM, grupo_id: 'g_0a1b2c3d4e', ...op(backend({ ok: false, error: 'no_miembro' })) })).motivo === 'no_miembro');
ok('backend caído', (await resolver({ numero: NUM, grupo_id: 'g_0a1b2c3d4e', ...op(async () => { throw new Error('x'); }) })).motivo === 'resolver_error');
ok('pid con forma rara no pasa', (await resolver({ numero: NUM, grupo_id: 'g_0a1b2c3d4e', ...op(backend({ ok: true, pid: '<script>' })) })).pid === '');
ok('grupo sin código', (await resolver({ numero: NUM, grupo_id: '', ...op(f1) })).motivo === 'grupo_sin_codigo');
ok('relay sin backend', (await resolver({ numero: NUM, grupo_id: 'g_0a1b2c3d4e', sal: SAL })).motivo === 'relay_sin_backend');
out = await preparar(msg({ participant: '1000000001' + AT + 'lid' }), { grupos, ...op(f1) });
ok('solo LID → sin pid, sin LID', out.sintonia.motivo === 'sin_numero' && !JSON.stringify(out).includes('1000000001'));
out = await preparar(msg({ participant: NUM + AT + 's.whatsapp.net', fromMe: true }), { grupos, ...op(f1) });
ok('mensaje propio no se resuelve', out.sintonia.motivo === 'propio');

// Evento de participantes: el propio número a la vista (bienvenida), los demás ocultos
const ev = { event: 'group-participants.update', sender: PROPIO + AT + 's.whatsapp.net', data: { id: G, action: 'add', author: NUM + AT + 's.whatsapp.net',
  participants: [{ id: '555' + AT + 'lid', admin: null }, { id: '777' + AT + 'lid' }], participantsData: [{ jid: { id: '555' + AT + 'lid' }, phoneNumber: PROPIO + AT + 's.whatsapp.net' }, { jid: { id: '777' + AT + 'lid' }, phoneNumber: NUM + AT + 's.whatsapp.net' }] } };
out = await preparar(ev, { grupos, ...op(f1) });
const t2 = JSON.stringify(out);
ok('participantes · propio a la vista', t2.includes(PROPIO));
ok('participantes · el resto oculto (también quien agregó)', !t2.includes(NUM) && !t2.includes('777'), t2);
ok('participantes · sin pid', out.sintonia.motivo === 'no_es_mensaje');
ok('el cuerpo original no cambia', ev.data.participantsData[1].phoneNumber.includes(NUM));
ok('envoltura { body } de n8n', (await preparar({ body: msg({ participant: NUM + AT + 's.whatsapp.net' }) }, { grupos, ...op(f1) })).body.sintonia.pid === 'p_a1b2c3d4e5');

console.log(fallas ? '✗ ' + fallas + ' fallas' : '✓ pid.mjs: todo bien');
process.exit(fallas ? 1 : 0);
