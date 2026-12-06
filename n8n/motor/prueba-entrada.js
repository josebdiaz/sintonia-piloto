// Prueba de n8n/motor/entrada.js con mensajes ficticios (sin números ni grupos reales). n = 0: verificación técnica.
// Uso: node n8n/motor/prueba-entrada.js   → tiene que terminar en ✓
const E = require('./entrada.js');
const AT = '@';  // armado por partes para que no parezca un correo
const G = '0'.repeat(18) + AT + 'g.us', OTRO = '1'.repeat(18) + AT + 'g.us', P = '0'.repeat(12) + AT + 's.whatsapp.net';
const cfg = { grupos: [G] };
const msg = (message, extra = {}) => ({ body: { event: 'messages.upsert', apikey: 'NO-DEBE-SALIR', data: Object.assign({
  key: { remoteJid: G, fromMe: false, id: 'ABC', participant: P }, pushName: 'Nombre Ficticio', messageTimestamp: 1764280800,
  messageType: Object.keys(message)[0], message }, extra) } });
const txt = (t) => msg({ conversation: t });
const upd = (data, grupo = G) => ({ body: { event: 'messages.update', apikey: 'NO-DEBE-SALIR', data: Object.assign({
  key: { remoteJid: grupo, fromMe: true, id: 'ENC1' }, participant: P, pushName: 'Nombre Ficticio' }, data) } });
const SHA_A_BYTES = [...require('crypto').createHash('sha256').update('A').digest()];
const SHA_A = Buffer.from(SHA_A_BYTES).toString('base64');

const casos = [
  ['voto 2', txt('2'), { accion: 'voto', opcion: 1, veto: false }],
  ['«la 3»', txt('La 3'), { accion: 'voto', opcion: 2 }],
  ['todas', txt('TODAS'), { accion: 'voto', opcion: -1, veto: false }],
  ['ninguna = veto', txt('ninguna'), { accion: 'voto', veto: true }],
  ['me apunto', msg({ extendedTextMessage: { text: '¡Me apunto!' } }), { accion: 'evento', evento: 'me_apunto' }],
  ['llegué', txt('Llegué'), { accion: 'evento', evento: 'checkpoint_llegada' }],
  ['ya en casa', txt('ya en casa'), { accion: 'evento', evento: 'llego_casa' }],
  ['salir', txt('SALIR'), { accion: 'evento', evento: 'salir', aviso_equipo: true }],
  ['HUMANO', txt('humano'), { accion: 'escalar', motivo: 'pidio_humano', pausa: 'humano' }],
  ['sensible', txt('tuve un accidente'), { accion: 'escalar', motivo: 'sensible' }],
  ['123', txt('llamen al 123'), { accion: 'escalar', motivo: 'sensible' }],
  ['charla', txt('jajaja qué nota'), { accion: 'escalar', motivo: 'no_entendido' }],
  ['solo emoji (v0.9, 6/12) → se anota, no se escala', txt('👍'), { accion: 'registrar', tipo: 'texto', motivo: 'solo_emoji' }],
  ['varios emojis', txt('😂😂 🙌'), { accion: 'registrar', motivo: 'solo_emoji' }],
  ['texto vacío sigue escalando', txt('   '), { accion: 'escalar', motivo: 'vacio' }],
  ['sticker conocido (mapa de la Config, v0.9)', msg({ stickerMessage: { fileSha256: 'c2hh' } }), { accion: 'escalar', sticker: 'hay_que_vernos' }, { stickers: { c2hh: 'hay_que_vernos' } }],
  ['sticker → escala (por defecto)', msg({ stickerMessage: { fileSha256: 'c2hh' } }), { accion: 'escalar', tipo: 'sticker', sticker_sha: 'c2hh' }],
  ['sticker → registrar (cfg)', msg({ stickerMessage: { fileSha256: 'c2hh' } }), { accion: 'registrar', sticker: '05-me-apunto' }, { sticker_entrante: 'registrar', stickers: { c2hh: '05-me-apunto' } }],
  ['ubicación', msg({ locationMessage: { degreesLatitude: 3.4 } }), { accion: 'escalar', motivo: 'sensible' }],
  ['audio', msg({ audioMessage: {} }), { accion: 'escalar', motivo: 'medio_no_soportado' }],
  ['voto encuesta descifrado', msg({ pollUpdateMessage: { vote: { selectedOptions: ['Opción 2'] } } }), { accion: 'voto_encuesta', n_opciones: 1 }],
  ['voto encuesta cifrado', msg({ pollUpdateMessage: { vote: { encPayload: 'x' } } }), { accion: 'escalar', motivo: 'voto_sin_descifrar' }],
  // v0.7 · pausa.P2 = (a): texto propio = candidato a pausa; eco, avisos, otros grupos y lo que no es texto siguen ignorados
  ['propio: texto a mano es candidato', msg({ conversation: 'Hola, soy del equipo' }, { key: { remoteJid: G, fromMe: true, id: 'X' } }), { accion: 'propio', motivo: 'propio_humano_candidato', pausa: 'propio', id_mensaje: 'X' }],
  ['propio: texto largo (extendedText) es candidato', msg({ extendedTextMessage: { text: 'Ya les escribo' } }, { key: { remoteJid: G, fromMe: true, id: 'Y' } }), { accion: 'propio', pausa: 'propio' }],
  ['propio: eco de prueba se ignora', msg({ conversation: '🧪 Prueba · entendí: voto por la opción 2.' }, { key: { remoteJid: G, fromMe: true, id: 'X' } }), { accion: 'ignorar', motivo: 'propio' }],
  ['propio: aviso del motor se ignora', msg({ conversation: '⚠️ Sintonía E1.5: el grupo quedó en pausa.' }, { key: { remoteJid: G, fromMe: true, id: 'X' } }), { accion: 'ignorar', motivo: 'propio' }],
  ['propio: en otro grupo se ignora', msg({ conversation: 'Hola' }, { key: { remoteJid: OTRO, fromMe: true, id: 'X' } }), { accion: 'ignorar', motivo: 'propio' }],
  ['propio: encuesta creada por Sintonía se ignora', msg({ pollCreationMessageV3: { name: 'q', options: [] } }, { key: { remoteJid: G, fromMe: true, id: 'X' } }), { accion: 'ignorar', motivo: 'propio' }],
  ['propio: sticker propio se ignora', msg({ stickerMessage: {} }, { key: { remoteJid: G, fromMe: true, id: 'X' } }), { accion: 'ignorar', motivo: 'propio' }],
  ['chat privado', msg({ conversation: '2' }, { key: { remoteJid: P, fromMe: false, id: 'X' } }), { accion: 'ignorar', motivo: 'no_es_grupo' }],
  ['otro grupo', msg({ conversation: '2' }, { key: { remoteJid: OTRO, fromMe: false, id: 'X' } }), { accion: 'ignorar', motivo: 'grupo_no_permitido' }],
  ['otro evento', { body: { event: 'connection.update', data: {} } }, { accion: 'ignorar', motivo: 'evento_no_mensaje' }],
  ['MESSAGES_UPSERT en mayúsculas', { body: Object.assign(txt('1').body, { event: 'MESSAGES_UPSERT' }) }, { accion: 'voto', opcion: 0 }],
  // v0.5 · encuesta nativa (formas candidatas; la real se confirma con la sonda, V1)
  ['voto en encuesta de Sintonía (update, fromMe)', upd({ pollUpdates: [{ pollUpdateMessageKey: { id: 'V1' }, vote: { selectedOptions: ['A'] } }] }), { accion: 'voto_encuesta', n_opciones: 1, opciones: ['A'], encuesta_id: 'ENC1', agregado: false }],
  ['voto con huella traducida', upd({ pollUpdates: [{ vote: { selectedOptions: [SHA_A] } }] }), { accion: 'voto_encuesta', opciones: ['A'], sin_traducir: 0 }, { opcionPorSha: { [SHA_A]: 'A' } }],
  ['voto con huella sin mapa', upd({ pollUpdates: [{ vote: { selectedOptions: [{ data: SHA_A_BYTES }] } }] }), { accion: 'voto_encuesta', opciones: [SHA_A], sin_traducir: 1 }],
  ['voto quitado (selección vacía)', upd({ pollUpdates: [{ vote: { selectedOptions: [] } }] }), { accion: 'voto_encuesta', n_opciones: 0 }],
  ['votos agregados (solo conteos)', upd({ pollUpdates: [{ name: 'A', voters: ['x', 'y'] }, { name: 'B', voters: [] }] }), { accion: 'voto_encuesta', agregado: true, conteos: [{ opcion: 'A', n: 2 }, { opcion: 'B', n: 0 }] }],
  ['voto Evolution en upsert', msg({ pollUpdateMessage: { pollCreationMessageKey: { id: 'ENC2' }, vote: { selectedOptions: ['B'] } } }), { accion: 'voto_encuesta', opciones: ['B'], encuesta_id: 'ENC2' }],
  ['voto cifrado guarda la encuesta', msg({ pollUpdateMessage: { pollCreationMessageKey: { id: 'ENC3' }, vote: { encPayload: 'x' } } }), { accion: 'escalar', motivo: 'voto_sin_descifrar', encuesta_id: 'ENC3' }],
  ['encuesta creada por alguien del grupo', msg({ pollCreationMessageV3: { name: 'Prueba', options: [{ optionName: 'A' }] } }), { accion: 'registrar', tipo: 'encuesta', motivo: 'encuesta_de_participante' }],
  ['voto propio en upsert se ignora', msg({ pollUpdateMessage: { vote: { selectedOptions: ['A'] } } }, { key: { remoteJid: G, fromMe: true, id: 'X' } }), { accion: 'ignorar', motivo: 'propio' }],
  ['estado de un mensaje propio (update plano)', { body: { event: 'messages.update', data: { keyId: 'K', remoteJid: G, fromMe: true, status: 'READ' } } }, { accion: 'ignorar', motivo: 'propio' }],
  // forma real de Evolution 2.3.8 (28/11, grupo del equipo): upsert con la selección descifrada y el conteo de todos
  ['voto real 2.3.8 (selección + conteo)', msg({ pollUpdateMessage: { metadata: {}, pollCreationMessageKey: { fromMe: true, id: 'ENC9', remoteJid: G }, vote: { encIv: { 0: 1 }, encPayload: { 0: 1 }, selectedOptions: ['Opción A', 'Opción B'] } } }, { pollUpdates: [{ name: 'Opción A', voters: ['x'] }, { name: 'Opción B', voters: ['x'] }, { name: 'Opción C', voters: [] }] }), { accion: 'voto_encuesta', agregado: false, encuesta_id: 'ENC9', n_opciones: 2, opciones: ['Opción A', 'Opción B'], n_votantes: 1, conteos: [{ opcion: 'Opción A', n: 1 }, { opcion: 'Opción B', n: 1 }, { opcion: 'Opción C', n: 0 }] }],
  ['voto real 2.3.8 quitado', msg({ pollUpdateMessage: { pollCreationMessageKey: { id: 'ENC9' }, vote: { selectedOptions: [] } } }, { pollUpdates: [{ name: 'Opción A', voters: [] }, { name: 'Opción B', voters: [] }] }), { accion: 'voto_encuesta', n_opciones: 0, n_votantes: 0 }],
  ['voto de otro grupo', upd({ pollUpdates: [{ vote: { selectedOptions: ['A'] } }] }, OTRO), { accion: 'ignorar', motivo: 'grupo_no_permitido' }],
];
let fallas = 0;
for (const [nombre, entrada, esperado, c] of casos) {
  const r = E.clasificar(entrada, Object.assign({}, cfg, c || {}));
  const s = JSON.stringify(r);
  const malos = Object.entries(esperado).filter(([k, v]) => JSON.stringify(r[k]) !== JSON.stringify(v));
  const fuga = /NO-DEBE-SALIR|Nombre Ficticio|accidente|jajaja/.test(s);
  if (malos.length || fuga) { fallas++; console.log('✗', nombre, fuga ? '(fuga de datos)' : '', JSON.stringify(malos), s); }
}
// Sonda: la forma no trae valores, ni apikey ni pushName
const f = E.clasificar(txt('2'), Object.assign({ sonda: true }, cfg)).forma;
const fs = JSON.stringify(f);
if (/NO-DEBE-SALIR|Nombre Ficticio|ABC|1764280800/.test(fs) || f.data.message.conversation !== 'string') { fallas++; console.log('✗ sonda', fs); }
// Respuesta de prueba: una por acción, sin nombres ni texto del grupo, máximo un emoji, y nada para lo ignorado
const ecos = [
  [txt('2'), 'voto por la opción 2'], [txt('TODAS'), 'cualquiera'], [txt('NINGUNA'), 'ninguna opción'],
  [txt('ME APUNTO'), 'te apuntas'], [txt('HUMANO'), 'persona del equipo'], [txt('accidente'), '123'], [txt('jajaja'), 'no lo entendí'],
];
for (const [m, frag] of ecos) {
  const e = E.eco(E.clasificar(m, cfg));
  const emojis = (e.match(/\p{Extended_Pictographic}/gu) || []).length;
  if (!e.includes(frag) || emojis > 1 || /Nombre Ficticio|jajaja|accidente/.test(e)) { fallas++; console.log('✗ eco', frag, e); }
}
if (E.eco(E.clasificar(msg({ conversation: '2' }, { key: { remoteJid: OTRO, fromMe: false, id: 'X' } }), cfg)) !== '') { fallas++; console.log('✗ eco de lo ignorado'); }
{ const rp = E.clasificar(msg({ conversation: 'Hola' }, { key: { remoteJid: G, fromMe: true, id: 'X' } }), cfg);
  if (E.eco(rp) !== '' || E.aviso(rp) !== '' || JSON.stringify(rp).includes('Hola')) { fallas++; console.log('✗ propio sin eco, sin aviso y sin texto', JSON.stringify(rp)); } }
// Aviso a la persona del equipo: HUMANO, sensible, no entendido y SALIR sí; votos y stickers no; nunca con texto ni nombre
const avisos = [[txt('HUMANO'), true], [txt('accidente'), true], [txt('jajaja'), true], [txt('SALIR'), true],
  [txt('2'), false], [msg({ stickerMessage: { fileSha256: 'c2hh' } }), false]];
for (const [m, debe] of avisos) {
  const a = E.aviso(E.clasificar(m, cfg));
  if (!!a !== debe || /Nombre Ficticio|jajaja|accidente/.test(a)) { fallas++; console.log('✗ aviso', debe, a); }
}
// Eventos de grupo: el número entra o cambia la descripción → accion grupo con el código; otro grupo → ignorar; nunca la descripción
const COD = 'g_' + 'a1'.repeat(5);
const grp = (event, data) => ({ body: { event, apikey: 'NO-DEBE-SALIR', data } });
const Q = '2'.repeat(12) + AT + 's.whatsapp.net';   // otra persona (ficticia)
const grpS = (event, data) => ({ body: { event, apikey: 'NO-DEBE-SALIR', sender: P, data } });   // con el número de la instancia
const gcasos = [
  [grp('group-participants.update', { id: G, participants: [P], action: 'add' }), { accion: 'grupo', tipo: 'participantes', motivo: 'add', codigo_grupo: '' }],
  [grp('groups.update', [{ id: G, desc: 'Grupo de prueba · ' + COD + ' · texto libre' }]), { accion: 'grupo', tipo: 'grupo_cambio', codigo_grupo: COD }],
  [grp('GROUPS_UPSERT', [{ id: G, subject: 'Parche', desc: COD }]), { accion: 'grupo', tipo: 'grupo_nuevo', codigo_grupo: COD }],
  [grp('groups.update', [{ id: OTRO, desc: COD }]), { accion: 'ignorar', motivo: 'grupo_no_permitido' }],
  // v0.4: sacar, promover o agregar a otra persona no dispara la bienvenida (28/11: se sacó a alguien y salió la bienvenida)
  [grp('group-participants.update', { id: G, participants: [P], action: 'remove' }), { accion: 'registrar', tipo: 'participantes', motivo: 'remove' }],
  [grp('group-participants.update', { id: G, participants: [P], action: 'promote' }), { accion: 'registrar', tipo: 'participantes', motivo: 'promote' }],
  [grpS('group-participants.update', { id: G, participants: [Q], action: 'add' }), { accion: 'registrar', tipo: 'participantes', motivo: 'add_otro' }],
  [grpS('group-participants.update', { id: G, participants: [{ id: '9'.repeat(15) + AT + 'lid', phoneNumber: P }], action: 'add' }), { accion: 'grupo', tipo: 'participantes', motivo: 'add' }],
  // forma real de Evolution 2.3.8 (28/11): el número solo viene en participantsData
  [grpS('group-participants.update', { id: G, author: P, participants: [{ id: '9'.repeat(15) + AT + 'lid', admin: null }], participantsData: [{ jid: { id: '9'.repeat(15) + AT + 'lid', admin: null }, phoneNumber: P }], action: 'add' }), { accion: 'grupo', tipo: 'participantes', motivo: 'add' }],
  [grpS('group-participants.update', { id: G, author: P, participants: [{ id: '9'.repeat(15) + AT + 'lid', admin: null }], participantsData: [{ jid: { id: '9'.repeat(15) + AT + 'lid', admin: null }, phoneNumber: Q }], action: 'add' }), { accion: 'registrar', tipo: 'participantes', motivo: 'add_otro' }],
  [grpS('group-participants.update', { id: G, author: P, participants: [{ id: '9'.repeat(15) + AT + 'lid', admin: null }], participantsData: [{ jid: { id: '9'.repeat(15) + AT + 'lid', admin: null }, phoneNumber: Q }], action: 'remove' }), { accion: 'registrar', tipo: 'participantes', motivo: 'remove' }],
];
for (const [m, esp] of gcasos) {
  const r = E.clasificar(m, cfg), s = JSON.stringify(r);
  const malos = Object.entries(esp).filter(([k, v]) => JSON.stringify(r[k]) !== JSON.stringify(v));
  if (malos.length || /texto libre|NO-DEBE-SALIR/.test(s) || E.eco(r) || E.aviso(r)) { fallas++; console.log('✗ grupo', JSON.stringify(malos), s); }
}
// Seudónimo de quien vota: vacío sin sal; con sal, 12 hex que no contienen el número
const sv = E.clasificar(upd({ pollUpdates: [{ vote: { selectedOptions: ['A'] } }] }), Object.assign({ sal: 'sal-ficticia' }, cfg));
if (E.seudonimo(P, '') !== '' || !/^[0-9a-f]{12}$/.test(sv.votante || '') || (sv.votante || '').includes('000000') || E.seudonimo(P, 's1') === E.seudonimo(P, 's2')) { fallas++; console.log('✗ seudónimo', sv.votante); }
if (E.clasificar(upd({ pollUpdates: [{ vote: { selectedOptions: ['A'] } }] }), cfg).votante !== '') { fallas++; console.log('✗ seudónimo sin sal'); }
// Eco de encuesta: sin nombres de opciones ni de personas
const ev = E.eco(E.clasificar(upd({ pollUpdates: [{ vote: { selectedOptions: ['Opción secreta'] } }] }), cfg));
if (!ev.includes('1 opción') || ev.includes('secreta')) { fallas++; console.log('✗ eco encuesta', ev); }
// v0.8 · CV1: hora del voto en ms (senderTimestampMs como Long, número o texto); sin él, messageTimestamp
const horas = [
  [{ messageTimestamp: 1795962905, message: { pollUpdateMessage: { senderTimestampMs: { high: 417, low: -1250000000 + 0, unsigned: false } } } }, null],
  [{ messageTimestamp: 1795962905, message: { pollUpdateMessage: { senderTimestampMs: 1795962904321 } } }, '2026-11-29T14:35:04.321Z'],
  [{ messageTimestamp: 1795962905, message: { pollUpdateMessage: { senderTimestampMs: '1795962904321' } } }, '2026-11-29T14:35:04.321Z'],
  [{ messageTimestamp: 1795962905, message: { conversation: 'hola' } }, '2026-11-29T14:35:05.000Z'],
  [{ message: {} }, ''],
];
{ const L = { high: Math.floor(1795962904321 / 4294967296), low: (1795962904321 % 4294967296) | 0 }; horas[0][0].message.pollUpdateMessage.senderTimestampMs = L; horas[0][1] = '2026-11-29T14:35:04.321Z'; }
horas.forEach(([d, esp], i) => { const h = E.horaDe(d); if (h !== esp) { fallas++; console.log('✗ hora', i, h, esp); } });
const extra = ecos.length + 2 + avisos.length + gcasos.length + 3 + horas.length;
console.log(fallas ? `✗ ${fallas} de ${casos.length + 1 + extra} casos fallan` : `✓ ${casos.length + 1 + extra} casos de entrada (ficticios, n = 0)`);
process.exit(fallas ? 1 : 0);
