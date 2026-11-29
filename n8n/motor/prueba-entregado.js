#!/usr/bin/env node
// Prueba sin red de motor/entregado.js (relay.D4) con el aviso que arma el relay de salida v0.3. Ficticio, n = 0.
'use strict';
const E = require('./entregado.js');
let ok = 0, mal = 0;
const caso = (n, c, x) => { if (c) ok++; else { mal++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const AT = String.fromCharCode(64), G = '1'.repeat(18) + AT + 'g.us';
const base = { v: 1, origen: 'relay_salida', req_id: 'e15_pl_0000000001_encuesta_1732900000000_enc', id_mensaje: '3EB0A1B2C3D4E5F6', tipo: 'encuesta',
  paso: '/encuesta', grupo: G, grupo_id: 'g_0000000001', a_persona: false, t: '2026-11-29T21:00:00.000Z' };
const r = E.leer(base);
caso('encuesta: fila de e15_enviados y id para e15_encuestas', r.ok && r.fila_enviados.id_mensaje === base.id_mensaje && r.fila_enviados.grupo_wa === G && r.encuesta.encuesta_id === base.id_mensaje && r.encuesta.req_id === base.req_id, r);
const t = E.leer(Object.assign({}, base, { tipo: 'texto', req_id: 'e15_pl_0000000001_confirmado_1' }));
caso('texto: solo e15_enviados', t.ok && t.fila_enviados && t.encuesta === null, t);
const p = E.leer(Object.assign({}, base, { tipo: 'texto', grupo: '', a_persona: true }));
caso('a una persona: nada en e15_enviados', p.ok && p.fila_enviados === null && p.encuesta === null, p);
caso('con texto adentro: se rechaza', E.leer(Object.assign({}, base, { texto: 'Hola' })).motivo === 'campo_no_permitido');
caso('con número adentro: se rechaza', E.leer(Object.assign({}, base, { numero: ['57', '300', '000', '0000'].join('') })).motivo === 'campo_no_permitido');
caso('otro origen: se rechaza', E.leer(Object.assign({}, base, { origen: 'x' })).motivo === 'origen');
caso('sin id: se avisa', E.leer(Object.assign({}, base, { id_mensaje: '' })).sin_id === true);
caso('grupo raro: se rechaza', E.leer(Object.assign({}, base, { grupo: ['57', '300', '000', '0000'].join('') + AT + 's.whatsapp.net' })).motivo === 'grupo_invalido');
caso('paso raro no se guarda', E.leer(Object.assign({}, base, { paso: 'hola <b>' })).fila_enviados.paso === '');
caso('tipo raro: se rechaza', E.leer(Object.assign({}, base, { tipo: 'audio' })).motivo === 'tipo_invalido');
console.log(mal ? `✗ ${ok} de ${ok + mal}` : `✓ ${ok} casos de entregado.js (ficticios, n = 0)`);
process.exit(mal ? 1 : 0);
