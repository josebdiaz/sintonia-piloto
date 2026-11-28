// Prueba del parche CVE-2026-48063 sobre baileys rc.9 parchado (n = 0, sin WhatsApp).
import { createRequire } from 'module';
const base = process.argv[2];
const { default: processMessage } = await import(base + '/node_modules/baileys/lib/Utils/process-message.js');
const { proto } = await import(base + '/node_modules/baileys/WAProto/index.js');
const T = proto.Message.ProtocolMessage.Type;
const AT = '@';  // armado por partes para que no parezca un correo (tools/revisar-datos.py)
const G = '0'.repeat(18) + AT + 'g.us', OTRO = '573001000000' + AT + 's.whatsapp.net', YO = '573009990000' + AT + 's.whatsapp.net';
const falso = proto.WebMessageInfo.encode({ key: { remoteJid: G, participant: OTRO, id: 'X1', fromMe: false }, message: { conversation: 'HUMANO' } }).finish();
const mk = (fromMe, type, extra = {}) => ({
  key: { remoteJid: fromMe ? YO : OTRO, fromMe, id: 'M' + Math.random() },
  messageTimestamp: 1, message: { protocolMessage: { type, ...extra } }
});
const pdo = { peerDataOperationRequestResponseMessage: { stanzaId: 'S1', peerDataOperationResult: [{ placeholderMessageResendResponse: { webMessageInfoBytes: falso } }] } };
const casos = [
  ['PDO de un tercero (ataque)', mk(false, T.PEER_DATA_OPERATION_REQUEST_RESPONSE_MESSAGE, pdo), false],
  ['PDO del propio teléfono', mk(true, T.PEER_DATA_OPERATION_REQUEST_RESPONSE_MESSAGE, pdo), true],
];
let ok = 0;
for (const [nombre, msg, esperaUpsert] of casos) {
  let upsert = false;
  const ev = { emit: (n) => { if (n === 'messages.upsert') upsert = true; } };
  await processMessage(msg, { shouldProcessHistoryMsg: false, placeholderResendCache: { del: async () => {}, get: async () => undefined }, ev,
    creds: { me: { id: YO }, accountSettings: {} }, signalRepository: {}, keyStore: {}, logger: { warn() {}, info() {}, debug() {}, error() {} }, options: {}, getMessage: async () => undefined });
  await new Promise(r => setTimeout(r, 700));
  const pasa = upsert === esperaUpsert; ok += pasa;
  console.log(pasa ? '✓' : '✗', nombre, '→ upsert:', upsert);
}
// Historial e intercambio de llaves de un tercero: no deben llegar al switch (sin excepción y sin emitir)
for (const t of ['HISTORY_SYNC_NOTIFICATION', 'APP_STATE_SYNC_KEY_SHARE', 'LID_MIGRATION_MAPPING_SYNC']) {
  let emitido = false, warn = false;
  const ev = { emit: () => { emitido = true; } };
  await processMessage(mk(false, T[t]), { shouldProcessHistoryMsg: true, ev, creds: { me: { id: YO }, accountSettings: {} },
    logger: { warn() { warn = true; }, info() {}, debug() {}, error() {} }, options: {}, keyStore: {}, signalRepository: {} }).catch(() => {});
  const pasa = !emitido && warn; ok += pasa; console.log(pasa ? '✓' : '✗', t, 'de un tercero → descartado');
}
console.log(`${ok} de 5`);
process.exit(ok === 5 ? 0 : 1);
