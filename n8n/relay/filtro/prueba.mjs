// node n8n/relay/filtro/prueba.mjs · casos ficticios (n = 0)
import { decidir, autorizado } from './filtro.mjs';
const AT = '@';  // armado por partes para que no parezca un correo
const G = ['120363000000000001' + AT + 'g.us'];
const casos = [
  [{ event: 'messages.upsert', data: { key: { remoteJid: G[0], id: 'a' }, message: { conversation: '2' } } }, 'pasa'],
  [{ event: 'messages.upsert', data: { key: { remoteJid: '120363000000000009' + AT + 'g.us' } } }, 'grupo_no_permitido'],
  [{ event: 'messages.upsert', data: { key: { remoteJid: '000000000000001' + AT + 'lid' } } }, 'no_es_grupo'],
  [{ event: 'messages.upsert', data: { key: { remoteJid: '573000000000' + AT + 's.whatsapp.net' } } }, 'no_es_grupo'],
  [{ event: 'messages.upsert', data: { key: { remoteJid: 'status' + AT + 'broadcast' } } }, 'no_es_grupo'],
  [{ event: 'messages.update', data: { remoteJid: G[0], status: 'READ' } }, 'actualizacion'],
  [{ event: 'messages.update', data: { remoteJid: G[0], pollUpdates: [{ name: 'A', voters: [] }] } }, 'pasa'],
  [{ event: 'messages.update', data: { key: { remoteJid: G[0], fromMe: true }, message: { pollUpdateMessage: { vote: {} } } } }, 'pasa'],
  [{ event: 'MESSAGES_UPDATE', data: { remoteJid: '000000000000001' + AT + 'lid', status: 'DELIVERY_ACK' } }, 'no_es_grupo'],
  [{ event: 'group-participants.update', data: { id: G[0], action: 'add' } }, 'pasa'],
  [{ event: 'group-participants.update', data: { id: '120363000000000009' + AT + 'g.us', action: 'add' } }, 'grupo_no_permitido'],
  [{ event: 'groups.upsert', data: [{ id: G[0], desc: 'g_0000000000' }] }, 'pasa'],
  [{ event: 'groups.update', data: [{ id: '120363000000000009' + AT + 'g.us' }] }, 'grupo_no_permitido'],
  [{ event: 'connection.update', data: { state: 'open' } }, 'evento_no_mensaje'],
  [{ body: { event: 'messages.upsert', data: { key: { remoteJid: G[0] } } } }, 'pasa'],
];
const SEC = 'secreto-ficticio-de-prueba-0001';
const r1 = [[autorizado('/in/' + SEC, SEC), true], [autorizado('/in/' + SEC + '?x=1', SEC), true], [autorizado('/', SEC), false], [autorizado('/in/otro-secreto-de-prueba-00', SEC), false], [autorizado('/in/' + SEC + 'x', SEC), false], [autorizado('/', ''), true]];
let okR1 = 0; r1.forEach(([r, e], i) => { if (r === e) okR1++; else console.log('✗ R1 caso', i); });
console.log(okR1 === r1.length ? `✓ ${okR1} casos de R1 (secreto en la ruta)` : `✗ R1 ${okR1} de ${r1.length}`);
if (okR1 !== r1.length) process.exit(1);
let ok = 0; for (const [c, e] of casos) { const r = decidir(c, G); if (r === e) ok++; else console.log('✗', JSON.stringify(c).slice(0, 80), r, '≠', e); }
console.log(ok === casos.length ? `✓ ${ok} casos del filtro (ficticios, n = 0)` : `✗ ${ok} de ${casos.length}`); process.exit(ok === casos.length ? 0 : 1);
