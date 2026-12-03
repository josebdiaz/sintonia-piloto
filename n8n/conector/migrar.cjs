#!/usr/bin/env node
// Sintonía · migración al número de Sintonía, pasos de Evolution (v0.1, 3/12/2026). Protocolo: ../PROTOCOLO-migracion-numero.md §4.
// Lo corre José en el servidor con `bash n8n/conector/migrar.sh <paso>`, dentro de un contenedor en la red de Docker de Evolution.
// Lee EVOLUTION_URL y EVOLUTION_KEY del entorno (el .env del relay de salida) y nunca los imprime. Solo habla con Evolution:
// no toca n8n, el filtro ni el relay. Lo que cambia algo pide `--si`; sin `--si` dice qué haría y sale.
// Pasos: estado · crear · webhook · conexion · historial · salir-prueba · borrar-prueba. Prueba sin red: node n8n/conector/prueba-migrar.cjs
'use strict';
const PRUEBA = process.env.INSTANCIA_PRUEBA || 'sintonia-prueba';
const NUEVA = process.env.INSTANCIA_NUEVA || 'sintonia';
const EVENTOS = ['MESSAGES_UPSERT', 'MESSAGES_UPDATE', 'GROUP_PARTICIPANTS_UPDATE', 'GROUP_UPDATE', 'GROUPS_UPSERT'];
// Ajustes de la instancia nueva (§2 del protocolo). `msgCall` es el texto de rechazo de llamadas: [Por aprobar con el equipo].
const AJUSTES = { rejectCall: true, msgCall: process.env.MSG_LLAMADA || '', groupsIgnore: false, alwaysOnline: false,
  readMessages: false, readStatus: false, syncFullHistory: false };

function salir(msg, cod) { console.log(msg); process.exit(cod); }

async function api(metodo, ruta, cuerpo) {
  const base = String(process.env.EVOLUTION_URL || '').replace(/\/+$/, ''), key = process.env.EVOLUTION_KEY || '';
  if (!base || !key) salir('✗ faltan EVOLUTION_URL o EVOLUTION_KEY en el entorno (el .env del relay de salida)', 2);
  const r = await fetch(base + ruta, { method: metodo, headers: { apikey: key, 'content-type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  let j = null; try { j = await r.json(); } catch (e) { j = null; }
  return { ok: r.ok, status: r.status, j };
}
const lista = (j) => (Array.isArray(j) ? j : (j && Array.isArray(j.instances) ? j.instances : []));
const nombre = (i) => (i && (i.name || i.instanceName || (i.instance && i.instance.instanceName))) || '';
const estadoDe = (i) => (i && (i.connectionStatus || (i.instance && i.instance.state) || i.state)) || '?';

async function instancias() {
  const r = await api('GET', '/instance/fetchInstances');
  if (!r.ok) salir('✗ fetchInstances respondió ' + r.status, 1);
  return lista(r.j);
}

// Nunca imprime la URL completa del webhook (puede llevar el secreto de entrada en la ruta, relay.R1): solo host y si hay ruta.
function sinSecreto(url) {
  try { const u = new URL(url); return u.protocol + '//' + u.host + (u.pathname && u.pathname !== '/' ? '/…' : ''); } catch (e) { return url ? '(url)' : '(vacía)'; }
}

async function webhookDe(inst) {
  const r = await api('GET', '/webhook/find/' + encodeURIComponent(inst));
  if (!r.ok || !r.j) return null;
  const w = r.j.webhook || r.j;
  return { enabled: !!w.enabled, url: w.url || '', events: Array.isArray(w.events) ? w.events : [], headers: w.headers || null };
}

const PASOS = {
  // §4 · antes de empezar: qué instancias hay, en qué estado y a dónde apunta el webhook de la de prueba
  async estado() {
    const xs = await instancias();
    console.log('Instancias: ' + xs.length);
    for (const i of xs) console.log('· ' + nombre(i) + ' · ' + estadoDe(i));
    for (const n of [PRUEBA, NUEVA]) {
      if (!xs.some((i) => nombre(i) === n)) continue;
      const w = await webhookDe(n);
      console.log('Webhook de ' + n + ': ' + (w ? (w.enabled ? 'encendido' : 'apagado') + ' · ' + sinSecreto(w.url) + ' · eventos ' + w.events.length + '/5' +
        (EVENTOS.every((e) => w.events.includes(e)) ? ' ✓' : ' (faltan: ' + EVENTOS.filter((e) => !w.events.includes(e)).join(', ') + ')') : 'sin leer'));
    }
    return 0;
  },
  // 4.2 · instancia nueva sin historial (syncFullHistory apagado ANTES del QR)
  async crear(si) {
    const xs = await instancias();
    if (xs.some((i) => nombre(i) === NUEVA)) salir('✓ ya existe ' + NUEVA + ' (no se crea otra). Sigue con «webhook».', 0);
    if (!AJUSTES.msgCall) salir('✗ falta MSG_LLAMADA (el texto aprobado para rechazar llamadas). Ejemplo: MSG_LLAMADA="…" bash migrar.sh crear --si', 2);
    const cuerpo = Object.assign({ instanceName: NUEVA, integration: 'WHATSAPP-BAILEYS', qrcode: false }, AJUSTES);
    if (!si) { console.log('Haría POST /instance/create con ' + JSON.stringify(Object.assign({}, cuerpo, { msgCall: '(' + AJUSTES.msgCall.length + ' caracteres)' }))); return 0; }
    const r = await api('POST', '/instance/create', cuerpo);
    if (!r.ok) salir('✗ /instance/create respondió ' + r.status, 1);
    // Algunas versiones ignoran los ajustes al crear: se vuelven a poner y se leen (§4.2: tienen que quedar antes del QR)
    await api('POST', '/settings/set/' + encodeURIComponent(NUEVA), AJUSTES);
    const s = await api('GET', '/settings/find/' + encodeURIComponent(NUEVA));
    const v = (s.j && (s.j.settings || s.j)) || {};
    if (v.syncFullHistory !== false) salir('✗ creada, pero syncFullHistory no quedó en false: NO escanear el QR. Revisar en el Manager', 1);
    return salir('✓ ' + NUEVA + ' creada sin historial (syncFullHistory = false, groupsIgnore = false, readMessages = false, rejectCall = true)', 0);
  },
  // 4.3 · mismo webhook que la instancia de prueba (al filtro), con los 5 eventos. Copia url y encabezados sin mostrarlos.
  async webhook(si) {
    const w = await webhookDe(PRUEBA);
    if (!w || !w.url) salir('✗ no pude leer el webhook de ' + PRUEBA + '. Ponerlo a mano en el Manager con los 5 eventos', 1);
    const cuerpo = { webhook: { enabled: true, url: w.url, byEvents: false, base64: false, events: EVENTOS } };
    if (w.headers && Object.keys(w.headers).length) cuerpo.webhook.headers = w.headers;
    if (!si) { console.log('Haría POST /webhook/set/' + NUEVA + ' a ' + sinSecreto(w.url) + ' con ' + EVENTOS.length + ' eventos' + (cuerpo.webhook.headers ? ' y los encabezados de ' + PRUEBA : '')); return 0; }
    const r = await api('POST', '/webhook/set/' + encodeURIComponent(NUEVA), cuerpo);
    if (!r.ok) salir('✗ /webhook/set respondió ' + r.status, 1);
    const n = await webhookDe(NUEVA);
    const ok = n && n.enabled && n.url === w.url && EVENTOS.every((e) => n.events.includes(e));
    return salir(ok ? '✓ webhook de ' + NUEVA + ' igual al de ' + PRUEBA + ', con los 5 eventos' : '✗ el webhook no quedó como se pidió: revisar en el Manager', ok ? 0 : 1);
  },
  // 4.4 · después de escanear el QR (en el Manager, desde el teléfono de Sintonía): ¿quedó abierta?
  async conexion() {
    const r = await api('GET', '/instance/connectionState/' + encodeURIComponent(NUEVA));
    const st = (r.j && ((r.j.instance && r.j.instance.state) || r.j.state)) || '?';
    return salir((st === 'open' ? '✓ ' : '· ') + NUEVA + ': ' + st + (st === 'open' ? '' : ' (escanea el QR en el Manager y vuelve a correr)'), st === 'open' ? 0 : 1);
  },
  // 4.5 · que no bajó historial: cuántos chats y mensajes ve la instancia nueva (solo conteos, nunca contenido)
  async historial() {
    const c = await api('POST', '/chat/findChats/' + encodeURIComponent(NUEVA), {});
    const m = await api('POST', '/chat/findMessages/' + encodeURIComponent(NUEVA), { where: {}, limit: 50 });
    const nChats = Array.isArray(c.j) ? c.j.length : '?';
    const msgs = m.j && m.j.messages ? (m.j.messages.records || m.j.messages) : (Array.isArray(m.j) ? m.j : null);
    const nMsgs = Array.isArray(msgs) ? msgs.length : (m.j && m.j.messages && m.j.messages.total) || '?';
    console.log(NUEVA + ': ' + nChats + ' chats · ' + nMsgs + ' mensajes guardados (hasta 50).');
    console.log('Justo después del QR tiene que dar 0 mensajes o solo los de los últimos minutos. Si aparecen mensajes de días anteriores: §6, se borra la instancia.');
    return 0;
  },
  // 4.10 · desvincular el número de prueba (no se borra todavía: es la vuelta atrás de §6)
  async 'salir-prueba'(si) {
    if (!si) { console.log('Haría DELETE /instance/logout/' + PRUEBA + ' (cierra la sesión; la instancia queda para volver atrás)'); return 0; }
    const r = await api('DELETE', '/instance/logout/' + encodeURIComponent(PRUEBA));
    return salir(r.ok ? '✓ ' + PRUEBA + ' desvinculada. En el teléfono de José, Dispositivos vinculados ya no debería mostrarla' : '✗ logout respondió ' + r.status, r.ok ? 0 : 1);
  },
  // §7 · T+1, solo después de 5.10 en ✓
  async 'borrar-prueba'(si) {
    if (process.env.CONFIRMO_510 !== 'si') salir('✗ solo después de la prueba 5.10 (T+1). Correr con CONFIRMO_510=si', 2);
    if (!si) { console.log('Haría DELETE /instance/delete/' + PRUEBA + ' (borra la instancia y su sesión)'); return 0; }
    const r = await api('DELETE', '/instance/delete/' + encodeURIComponent(PRUEBA));
    return salir(r.ok ? '✓ ' + PRUEBA + ' borrada' : '✗ delete respondió ' + r.status, r.ok ? 0 : 1);
  },
};

if (require.main === module) {
  const [paso, ...resto] = process.argv.slice(2);
  if (!PASOS[paso]) salir('Uso: migrar.sh <' + Object.keys(PASOS).join(' | ') + '> [--si]', 2);
  PASOS[paso](resto.includes('--si')).then((c) => process.exit(c || 0)).catch((e) => salir('✗ ' + (e && e.message ? e.message.replace(/apikey[^,]*/i, 'apikey…') : e), 1));
}
module.exports = { PASOS, EVENTOS, sinSecreto };
