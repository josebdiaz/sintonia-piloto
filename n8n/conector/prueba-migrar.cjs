#!/usr/bin/env node
// Prueba sin red de migrar.cjs (3/12/2026): un Evolution falso en memoria. n = 0, verificación técnica.
'use strict';
const http = require('http');
const S = { inst: { 'sintonia-prueba': { state: 'open', webhook: { enabled: true, url: 'http://sintonia-filtro:8790/in/SECRETO-DE-PRUEBA', events: ['MESSAGES_UPSERT', 'MESSAGES_UPDATE', 'GROUP_PARTICIPANTS_UPDATE', 'GROUP_UPDATE', 'GROUPS_UPSERT'], headers: { 'x-prueba': 'h' } } } }, llamadas: [] };
const srv = http.createServer((q, r) => {
  let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
    const j = b ? JSON.parse(b) : null, u = decodeURIComponent(q.url); S.llamadas.push(q.method + ' ' + u);
    const send = (code, o) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    if (q.headers.apikey !== 'k') return send(401, {});
    let m;
    if (u === '/instance/fetchInstances') return send(200, Object.keys(S.inst).map((n) => ({ name: n, connectionStatus: S.inst[n].state })));
    if (q.method === 'POST' && u === '/instance/create') { S.inst[j.instanceName] = { state: 'close', settings: { syncFullHistory: true } }; return send(201, {}); }
    if ((m = u.match(/^\/settings\/set\/(.+)$/))) { S.inst[m[1]].settings = j; return send(200, {}); }
    if ((m = u.match(/^\/settings\/find\/(.+)$/))) return send(200, S.inst[m[1]].settings);
    if ((m = u.match(/^\/webhook\/find\/(.+)$/))) return send(200, S.inst[m[1]] && S.inst[m[1]].webhook || null);
    if ((m = u.match(/^\/webhook\/set\/(.+)$/))) { S.inst[m[1]].webhook = j.webhook; return send(201, {}); }
    if ((m = u.match(/^\/instance\/connectionState\/(.+)$/))) return send(200, { instance: { state: S.inst[m[1]].state } });
    if ((m = u.match(/^\/chat\/findChats\/(.+)$/))) return send(200, []);
    if ((m = u.match(/^\/chat\/findMessages\/(.+)$/))) return send(200, { messages: { total: 0, records: [] } });
    if ((m = u.match(/^\/instance\/logout\/(.+)$/))) { S.inst[m[1]].state = 'close'; return send(200, {}); }
    if ((m = u.match(/^\/instance\/delete\/(.+)$/))) { delete S.inst[m[1]]; return send(200, {}); }
    send(404, {});
  });
});
srv.listen(0, async () => {
  process.env.EVOLUTION_URL = 'http://127.0.0.1:' + srv.address().port; process.env.EVOLUTION_KEY = 'k';
  const salidas = []; let codigo = null;
  const log0 = console.log; console.log = (s) => salidas.push(String(s));
  const exit0 = process.exit; process.exit = (c) => { codigo = c; throw { __salir: c }; };
  const M = require('./migrar.cjs');
  const correr = async (paso, si, env) => { Object.assign(process.env, env || {}); salidas.length = 0; codigo = null;
    try { const c = await M.PASOS[paso](si); if (codigo === null) codigo = c; } catch (e) { if (!e || e.__salir === undefined) throw e; }
    return { codigo, txt: salidas.join('\n') }; };
  let mal = 0; const ok = (c, msg) => { if (!c) { mal++; log0('✗ ' + msg); } };
  let r = await correr('estado'); ok(r.codigo === 0 && /sintonia-prueba · open/.test(r.txt) && /5\/5 ✓/.test(r.txt), 'estado');
  ok(!/SECRETO-DE-PRUEBA/.test(r.txt), 'estado no muestra el secreto de la ruta');
  r = await correr('crear', false); ok(r.codigo === 2 && /MSG_LLAMADA/.test(r.txt), 'crear pide el texto de llamadas');
  r = await correr('crear', false, { MSG_LLAMADA: 'x' });
  // el módulo leyó MSG_LLAMADA al cargar: se ajusta para la prueba
  delete require.cache[require.resolve('./migrar.cjs')]; const M2 = require('./migrar.cjs'); M.PASOS = M2.PASOS;
  r = await correr('crear', false); ok(r.codigo === 0 && /Haría POST \/instance\/create/.test(r.txt) && !S.inst.sintonia, 'crear sin --si no crea');
  r = await correr('crear', true); ok(r.codigo === 0 && S.inst.sintonia && S.inst.sintonia.settings.syncFullHistory === false, 'crear con --si deja syncFullHistory = false');
  r = await correr('crear', true); ok(r.codigo === 0 && /ya existe/.test(r.txt), 'crear dos veces no duplica');
  r = await correr('webhook', false); ok(r.codigo === 0 && !S.inst.sintonia.webhook && !/SECRETO/.test(r.txt), 'webhook sin --si');
  r = await correr('webhook', true); ok(r.codigo === 0 && S.inst.sintonia.webhook.url === S.inst['sintonia-prueba'].webhook.url && S.inst.sintonia.webhook.headers['x-prueba'] === 'h' && !/SECRETO/.test(r.txt), 'webhook copiado sin mostrar la ruta');
  r = await correr('conexion'); ok(r.codigo === 1 && /close/.test(r.txt), 'conexion antes del QR');
  S.inst.sintonia.state = 'open'; r = await correr('conexion'); ok(r.codigo === 0 && /✓/.test(r.txt), 'conexion después del QR');
  r = await correr('historial'); ok(r.codigo === 0 && /0 chats · 0 mensajes/.test(r.txt), 'historial en conteos');
  r = await correr('salir-prueba', true); ok(r.codigo === 0 && S.inst['sintonia-prueba'].state === 'close', 'logout de la prueba');
  r = await correr('borrar-prueba', true); ok(r.codigo === 2 && S.inst['sintonia-prueba'], 'borrar exige CONFIRMO_510');
  r = await correr('borrar-prueba', true, { CONFIRMO_510: 'si' }); ok(r.codigo === 0 && !S.inst['sintonia-prueba'], 'borrar con confirmación');
  ok(M.sinSecreto('http://h:1/in/abc') === 'http://h:1/…', 'sinSecreto');
  console.log = log0; process.exit = exit0; srv.close();
  console.log(mal ? '✗ ' + mal + ' fallaron' : '✓ 15 casos de migrar.cjs con un Evolution falso (n = 0)');
  process.exit(mal ? 1 : 0);
});
