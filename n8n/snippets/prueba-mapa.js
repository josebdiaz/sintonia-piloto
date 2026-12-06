#!/usr/bin/env node
/* Prueba del enlace del mapa (ajuste del motor, 6/12). Datos ficticios. Uso: node n8n/snippets/prueba-mapa.js → ✓ o fallas.
 * 1) El motor manda sintonia.my/mapa/<n>/ con coordenadas o con dirección. 2) La página solo lleva a Google Maps. */
'use strict';
const path = require('path');
const S = require('./sintonia-e1.js');
require(path.join(__dirname, '..', '..', 'mapa', 'ir.js'));
const D = globalThis.SintoniaMapa.destino;
let f = 0; const ok = (c, m) => { if (!c) { f++; console.log('✗ ' + m); } };
const ops = [
  { titulo: 'Cena', presupuesto_aprox: '$40.000', paradas: [{ id: 'X1', nombre: 'Cena en Terraza Ficticia', zona: 'San Antonio', direccion: 'Calle 0 # 0-01' }] },
  { titulo: 'Picnic', presupuesto_aprox: '20 mil', paradas: [{ id: 'X2', nombre: 'Parque de Prueba', zona: 'Oeste', latitud: 3.45, longitud: -76.54 }] },
  { titulo: 'Karaoke', presupuesto_aprox: '$45.000', paradas: [{ id: 'X3', nombre: 'Lugar Ficticio Tres', zona: 'Granada' }] }
];
const g = { grupo_id: 'G1', disponibilidad: '', miembros: [] };
const url = (t) => (JSON.stringify(t).match(/https:\/\/[^\s"\\]+/) || [''])[0];
const o = [1, 2, 3].map(n => url(S.texto('/opcion_' + n, { plan: { plan_id: 'P', grupo_id: 'G1', estado: 'votando', opciones: ops }, grupo: g })));
ok(o[0] === 'https://sintonia.my/mapa/1/?q=Calle+0+%23+0-01,+Cali', 'opción 1 con dirección: ' + o[0]);
ok(o[1] === 'https://sintonia.my/mapa/2/?ll=3.45,-76.54', 'opción 2 con coordenadas: ' + o[1]);
ok(o[2] === 'https://sintonia.my/mapa/3/?q=Lugar+Ficticio+Tres,+Cali', 'opción 3 solo con nombre: ' + o[2]);
const c = S.texto('/confirmado', { plan: { plan_id: 'P', grupo_id: 'G1', estado: 'cerrado', elegida: 1, opciones_json: JSON.stringify(ops), hora_encuentro: '2030-01-05 15:00' }, grupo: g });
ok(c && /https:\/\/sintonia\.my\/mapa\/fijado\/\?ll=3\.45,-76\.54/.test(c.txts.join('\n')), '/confirmado usa el asset «fijado»');
ok(!/\[|\]/.test(o.join(' ')), 'sin corchetes (N3 y relay R5)');
// La página
const GM = 'https://www.google.com/maps/search/?api=1&query=';
ok(D('?ll=3.45,-76.54') === GM + '3.45%2C-76.54', 'coordenadas de Cali');
ok(D('?q=Calle+0+%23+0-01,+Cali') === GM + encodeURIComponent('Calle 0 # 0-01, Cali'), 'dirección');
ok(D('?ll=4.6,-74.1') === '', 'coordenadas fuera de Cali → nada');
ok(D('?ll=javascript:alert(1)') === '', 'll raro → nada');
ok(D('?q=https://otro.sitio').startsWith(GM), 'una URL en q sigue yendo a Google Maps');
ok(D('?q=' + 'a'.repeat(400)).length < GM.length + 200, 'q se corta a 160 caracteres');
ok(D('') === '', 'sin datos → nada');
console.log(f ? `✗ ${f} fallas` : '✓ enlace del mapa: motor (opciones 1–3 y /confirmado) y página (solo Google Maps, solo Cali)');
process.exit(f ? 1 : 0);
