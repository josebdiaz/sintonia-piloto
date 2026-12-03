// Sintonía · servicio de eventos v0.2 (3 dic 2026; v0.1 del 28 nov) · PRUEBA, n = 0
// v0.2: HOST, GRUPOS_ARCHIVO (los grupos que crea el motor), aviso a n8n con clave (WEBHOOK_CLAVE) y sin seudónimo.
// Un dispositivo vinculado más (Baileys) que SOLO crea eventos de WhatsApp en grupos permitidos
// y cuenta las respuestas («voy», «no voy», «tal vez»). No contesta mensajes ni manda texto.
// Evolution sigue haciendo todo lo demás. Uso: README.md.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, BufferJSON } from 'baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { armarEvento, tipoRespuesta, contar, seudonimo, grupos, gruposDeArchivo, aviso } from './evento.js';

const VERSION = '0.2';
const E = process.env;
const PUERTO = Number(E.PUERTO || 8787);
const CARPETA = path.resolve(E.CARPETA_SESION || './sesion');
const CLAVE = String(E.CLAVE || '');
const FIJOS = grupos(E.GRUPOS);
const GRUPOS_ARCHIVO = String(E.GRUPOS_ARCHIVO || '');      // v0.2: el mismo archivo del relay (filtro y salida); se relee cada 5 s
const HOST = String(E.HOST || '127.0.0.1');                 // v0.2: 0.0.0.0 solo dentro de la red de Docker, detrás del proxy con HTTPS
const WEBHOOK_CLAVE = String(E.WEBHOOK_CLAVE || '');        // v0.2: cabecera x-sintonia-eventos del aviso a n8n
let cacheG = null, tG = 0;
const GRUPOS = { has: (j) => permitidos().has(j), get size() { return permitidos().size; } };
function permitidos() {
  if (cacheG && Date.now() - tG < 5000) return cacheG;
  const s = new Set(FIJOS);
  if (GRUPOS_ARCHIVO) { try { for (const j of gruposDeArchivo(fs.readFileSync(GRUPOS_ARCHIVO, 'utf8'))) s.add(j); } catch { /* sin archivo: solo los fijos */ } }
  cacheG = s; tG = Date.now(); return s;
}
const SAL = String(E.SAL || '');
const WEBHOOK = String(E.WEBHOOK || '');
const SOLO_GRUPOS = process.argv.includes('--grupos');   // lista los grupos y sale
const ESPERA_MS = 10000;                                // R6: un evento por grupo cada 10 s como máximo

if (!SOLO_GRUPOS) {
  if (CLAVE.length < 16) { console.error('Falta CLAVE (16 caracteres o más).'); process.exit(1); }
  if (WEBHOOK && WEBHOOK_CLAVE.length < 16) { console.error('Con WEBHOOK hace falta WEBHOOK_CLAVE (16 caracteres o más).'); process.exit(1); }
  if (!FIJOS.size && !GRUPOS_ARCHIVO) { console.error('Falta GRUPOS (ids que terminan en @g.us, separados por coma). Corre primero con --grupos.'); process.exit(1); }
}

// ── Registro de eventos creados (con su messageSecret, que hace falta para descifrar respuestas)
fs.mkdirSync(CARPETA, { recursive: true });
const ARCHIVO = path.join(CARPETA, 'eventos.json');
const eventos = new Map(Object.entries(fs.existsSync(ARCHIVO) ? JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'), BufferJSON.reviver) : {}));
const guardar = () => fs.writeFileSync(ARCHIVO, JSON.stringify(Object.fromEntries(eventos), BufferJSON.replacer));
const ultimo = new Map();   // grupo → hora del último envío

let sock = null;
let conectado = false;

// Grupos no permitidos, difusiones y chats de otras personas se descartan sin descifrar.
// Lo del propio número (sincronización entre dispositivos) sí pasa, porque Baileys lo necesita.
const base = (j) => String(j || '').split('@')[0].split(':')[0];
function ignorar(jid) {
  if (SOLO_GRUPOS) return false;
  if (jid.endsWith('@g.us')) return !GRUPOS.has(jid);
  if (jid.endsWith('@broadcast') || jid.endsWith('@newsletter')) return true;
  const yo = [base(sock?.user?.id), base(sock?.user?.lid)].filter(Boolean);
  return !yo.includes(base(jid));
}

async function conectar() {
  const { state, saveCreds } = await useMultiFileAuthState(CARPETA);   // solo para la prueba
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));
  sock = makeWASocket({
    auth: state, version, logger: pino({ level: 'warn' }),
    markOnlineOnConnect: false, syncFullHistory: false,                  // rc14 ya corrige CVE-2026-48063
    browser: ['Sintonía eventos', 'Chrome', VERSION],
    shouldIgnoreJid: ignorar,                                            // R2: solo grupos permitidos y el propio número
    getMessage: async (key) => eventos.get(key.id)?.message
  });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) { console.log('\nEscanea con WhatsApp → Dispositivos vinculados → Vincular un dispositivo:\n'); qrcode.generate(qr, { small: true }); }
    if (connection === 'open') {
      conectado = true; console.log('Conectado.');
      if (SOLO_GRUPOS) {
        const g = await sock.groupFetchAllParticipating();
        for (const x of Object.values(g)) console.log(x.id, '·', x.subject);
        process.exit(0);
      }
    }
    if (connection === 'close') {
      conectado = false;
      const codigo = lastDisconnect?.error?.output?.statusCode;
      if (codigo === DisconnectReason.loggedOut) { console.error('Sesión cerrada desde el teléfono. Borra la carpeta de sesión y vuelve a vincular.'); process.exit(1); }
      console.warn('Conexión cerrada (' + codigo + '). Reintento en 5 s.'); setTimeout(conectar, 5000);
    }
  });
  sock.ev.on('messages.update', (cambios) => {
    for (const { key, update } of cambios) {
      if (!update?.eventResponses) continue;
      const rec = eventos.get(key.id);
      if (!rec) continue;
      for (const r of update.eventResponses) {
        const k = r.eventResponseMessageKey || {};
        const tipo = tipoRespuesta(r.response?.response);
        if (!tipo) continue;
        const quien = seudonimo(k.participantAlt || k.participant || k.remoteJid, SAL);
        rec.respuestas[quien] = tipo;
        const conteos = contar(rec.respuestas);
        console.log('Respuesta al evento', key.id, '→', tipo, '·', JSON.stringify(conteos));
        if (WEBHOOK) fetch(WEBHOOK, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sintonia-eventos': WEBHOOK_CLAVE },
          body: JSON.stringify(aviso(key.id, rec, conteos)), signal: AbortSignal.timeout(15000) })
          .catch((e) => console.warn('Webhook falló:', e.message));
      }
      guardar();
    }
  });
}

// ── HTTP
const json = (res, codigo, obj) => { res.writeHead(codigo, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
const autorizado = (req) => {
  const a = Buffer.from(String(req.headers['x-clave'] || '')), b = Buffer.from(CLAVE);
  return a.length === b.length && timingSafeEqual(a, b);
};
const leer = (req) => new Promise((ok, mal) => {
  let s = ''; req.on('data', (c) => { s += c; if (s.length > 20000) mal(new Error('cuerpo_grande')); });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { mal(new Error('json_invalido')); } });
});

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (!autorizado(req)) return json(res, 401, { ok: false, error: 'no_autorizado' });
  try {
    if (req.method === 'GET' && url.pathname === '/estado') return json(res, 200, { ok: true, version: VERSION, conectado, grupos: GRUPOS.size, pausa: E.PAUSA === '1' });
    if (req.method === 'POST' && url.pathname === '/evento') {
      if (E.PAUSA === '1') return json(res, 423, { ok: false, error: 'pausa' });                // R7
      if (!conectado) return json(res, 503, { ok: false, error: 'sin_conexion' });
      const b = await leer(req);
      if (!GRUPOS.has(String(b.grupo || ''))) return json(res, 403, { ok: false, error: 'grupo_no_permitido' });
      const req = String(b.req_id || '');                                                      // v0.2: si n8n repite, no hay dos eventos
      if (req) for (const [id, r] of eventos) if (r.req_id === req && r.grupo === b.grupo) return json(res, 200, { ok: true, evento_id: id, ya_existia: true });
      if (Date.now() - (ultimo.get(b.grupo) || 0) < ESPERA_MS) return json(res, 429, { ok: false, error: 'muy_seguido' });
      const a = armarEvento(b);
      if (!a.ok) return json(res, 400, a);
      ultimo.set(b.grupo, Date.now());
      const msg = await sock.sendMessage(b.grupo, a.contenido);
      eventos.set(msg.key.id, { grupo: b.grupo, plan_id: String(b.plan_id || ''), req_id: req, creado: new Date().toISOString(), key: msg.key, message: msg.message, respuestas: {} });
      guardar();
      return json(res, 200, { ok: true, evento_id: msg.key.id });
    }
    if (req.method === 'GET' && url.pathname === '/evento') {
      const rec = eventos.get(String(url.searchParams.get('id') || ''));
      if (!rec) return json(res, 404, { ok: false, error: 'no_existe' });
      return json(res, 200, { ok: true, evento_id: rec.key.id, plan_id: rec.plan_id, conteos: contar(rec.respuestas) });
    }
    return json(res, 404, { ok: false, error: 'ruta' });
  } catch (e) {
    console.error(e); return json(res, 500, { ok: false, error: 'interno' });
  }
});

conectar();
if (!SOLO_GRUPOS) servidor.listen(PUERTO, HOST, () => console.log('Servicio de eventos v' + VERSION + ' en http://' + HOST + ':' + PUERTO + ' · grupos: ' + GRUPOS.size));
