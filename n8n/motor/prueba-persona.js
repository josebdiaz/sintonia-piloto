#!/usr/bin/env node
// Prueba sin red de motor/persona.js (B1) contra la validación del relay de salida v0.2. Ficticio, n = 0.
'use strict';
const P = require('./persona.js');
const F = require('../relay/firma.js');
let ok = 0, mal = 0;
const caso = (n, c, x) => { if (c) ok++; else { mal++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const AT = String.fromCharCode(64), G = '1'.repeat(18) + AT + 'g.us', PID = 'p_' + 'a'.repeat(10);
const CFG = { activo: 'true', firma_clave: 'clave-de-prueba-que-no-es-real-0123456789' };
const x = { pid: PID, grupo_wa: G, texto: '@@NOMBRE@@, ¿cómo te fue en el plan? Cuéntanos aquí: https://sintonia.my/piloto/retro.html?pid=' + PID + '&plan_id=pl_0000000001', req_id: 'e15_pl_0000000001_retro_' + PID };
const r = P.preparar(x, CFG);
caso('arma y firma el mensaje', r.ok && r.mensaje.pid === PID && F.verificar(r.mensaje, CFG.firma_clave).ok, r);
caso('apagado no arma nada', P.preparar(x, { activo: 'false' }).error === 'persona_apagado');
caso('sin clave de firma no sale', P.preparar(x, { activo: 'true', firma_clave: 'PEGAR_EN_N8N' }).error === 'sin_firma_clave');
caso('pid inválido', P.preparar(Object.assign({}, x, { pid: '3001234567' }), CFG).error === 'pid_invalido');
caso('corchetes', P.preparar(Object.assign({}, x, { texto: 'Hola [nombre]' }), CFG).error === 'corchetes');
caso('un número en el texto no sale', P.preparar(Object.assign({}, x, { texto: 'Escribe al ' + ['3', '00 123 ', '4567'].join('') }), CFG).error === 'dato_personal');
caso('sin req_id', P.preparar(Object.assign({}, x, { req_id: '' }), CFG).error === 'sin_req_id');
caso('v0.2 · a quien organiza sin grupo de WhatsApp (g_…)', (() => { const q = P.preparar(Object.assign({}, x, { grupo_wa: 'g_00000000aa' }), CFG); return q.ok && q.mensaje.grupo === 'g_00000000aa' && F.verificar(q.mensaje, CFG.firma_clave).ok; })());
caso('v0.2 · ni JID ni código: sin_grupo', P.preparar(Object.assign({}, x, { grupo_wa: 'grupo' }), CFG).error === 'sin_grupo');
caso('202 y 409 = enviado', P.leer(202).resultado === 'enviado' && P.leer(409).ok);
caso('503 = frenado, 422 = bloqueado con su motivo', P.leer(503).resultado === 'frenado' && P.leer(422, { motivo: 'firma_vencida' }).motivo === 'relay_firma_vencida');
caso('sin respuesta = fallo', P.leer(0).resultado === 'fallo_envio');
console.log(mal ? `✗ ${mal} de ${ok + mal}` : `✓ ${ok} casos (persona.js v0.2, ficticios, n = 0)`);
process.exit(mal ? 1 : 0);
