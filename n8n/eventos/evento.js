// Sintonía · servicio de eventos · utilidades puras v0.2 (3 dic 2026; v0.1 del 28 nov)
// Sin red ni WhatsApp: se prueban con `node prueba.js`.
import { createHash } from 'node:crypto';

// Colombia no tiene horario de verano: siempre UTC-5.
export function horaCali(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00-05:00`);
  return isNaN(d.getTime()) ? null : d;
}

const CORCHETE = /[[\]{}]/;   // n8n.N3: nada con [corchetes] ni {plantillas} al grupo

// Arma el contenido de Baileys `{ event: … }` desde el cuerpo que manda n8n.
// Devuelve { ok: true, contenido } o { ok: false, error }.
export function armarEvento(b, ahora = new Date()) {
  b = b || {};
  const titulo = String(b.titulo || '').trim();
  const descripcion = String(b.descripcion || '').trim();
  if (!titulo) return { ok: false, error: 'falta_titulo' };
  if (titulo.length > 100) return { ok: false, error: 'titulo_largo' };
  if (descripcion.length > 2048) return { ok: false, error: 'descripcion_larga' };
  const inicio = horaCali(b.inicio);
  if (!inicio) return { ok: false, error: 'inicio_invalido' };          // 'YYYY-MM-DD HH:mm', hora de Cali
  if (inicio <= ahora) return { ok: false, error: 'inicio_pasado' };
  let fin;
  if (b.fin) {
    fin = horaCali(b.fin);
    if (!fin || fin <= inicio) return { ok: false, error: 'fin_invalido' };
  }
  let location;
  if (b.lugar) {
    const l = b.lugar;
    location = { name: String(l.nombre || '').trim() || undefined, address: String(l.direccion || '').trim() || undefined };
    const lat = Number(l.lat), lng = Number(l.lng);
    if (l.lat !== undefined && l.lng !== undefined) {
      if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return { ok: false, error: 'coordenadas_invalidas' };
      location.degreesLatitude = lat; location.degreesLongitude = lng;
    }
    if (!location.name && !location.address) location = undefined;
  }
  const todo = [titulo, descripcion, location && location.name, location && location.address].filter(Boolean).join(' ');
  if (CORCHETE.test(todo)) return { ok: false, error: 'texto_con_corchetes' };
  const event = { name: titulo, startDate: inicio, extraGuestsAllowed: false };
  if (descripcion) event.description = descripcion;
  if (fin) event.endDate = fin;
  if (location) event.location = location;
  return { ok: true, contenido: { event } };
}

// Respuesta de WhatsApp (EventResponseType): 1 GOING, 2 NOT_GOING, 3 MAYBE.
const TIPOS = { 1: 'voy', 2: 'no_voy', 3: 'tal_vez' };
export const tipoRespuesta = (n) => TIPOS[Number(n)] || null;

// Conteo desde { seudonimo: 'voy' | 'no_voy' | 'tal_vez' }. Solo conteos, nunca nombres.
export function contar(respuestas) {
  const c = { voy: 0, no_voy: 0, tal_vez: 0 };
  for (const v of Object.values(respuestas || {})) if (c[v] !== undefined) c[v]++;
  c.respondieron = c.voy + c.no_voy + c.tal_vez;
  return c;
}

// Seudónimo estable del número de quien responde (no sale el número).
export const seudonimo = (jid, sal = '') =>
  createHash('sha256').update(sal + String(jid || '').split('@')[0].split(':')[0]).digest('hex').slice(0, 12);

// Lista de grupos permitidos desde la variable GRUPOS (ids que terminan en @g.us, separados por coma).
export function grupos(s) {
  return new Set(String(s || '').split(',').map((x) => x.trim()).filter((x) => /^[\d-]+@g\.us$/.test(x)));
}

// v0.2 · grupos que creó el motor (GRUPOS_ARCHIVO del relay, formato de n8n/relay/pid.mjs):
// { v: 1, grupos: { g_…: { jid, estado: 'creado' | 'confirmado', … } } }. Solo cuentan los confirmados, igual que el filtro.
export function gruposDeArchivo(texto) {
  const s = new Set();
  let j; try { j = JSON.parse(String(texto || '')); } catch { return s; }
  for (const [gid, x] of Object.entries((j && j.grupos) || {}))
    if (x && x.estado === 'confirmado' && /^g_[0-9a-f]{10}$/i.test(gid) && /^\d{10,30}@g\.us$/.test(String(x.jid || ''))) s.add(String(x.jid));
  return s;
}

// v0.2 · cuerpo del aviso a n8n (SW · Respuestas al evento): solo conteos, sin seudónimo, sin nombres ni números.
export function aviso(eventoId, rec, conteos) {
  return { tipo: 'respuesta_evento', evento_id: String(eventoId || ''), plan_id: String((rec && rec.plan_id) || ''), conteos, t: new Date().toISOString() };
}
