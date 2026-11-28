#!/usr/bin/env node
// Guion del ensayo de voz de E1.5: un solo plan ficticio recorre los mensajes del grupo con las plantillas de la consola 2.16.0.
// Escribe n8n/qa/ensayo-voz.json, que usa el flujo «Ensayo · voz E1.5». n = 0: verificación técnica, nunca personas reales.
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../snippets/sintonia-e1.js');
const H = 36e5, base = Date.UTC(2026, 11, 5, 15, 0);   // fijo: sábado 5 de diciembre
const cali = (ms) => new Date(ms - 5 * H).toISOString();
const ops = [
  { titulo: 'Tarde de juegos de mesa y café', por_que: 'Para conversar sin afán.', presupuesto_aprox: '$35.000 – $60.000', paradas: [{ id: 'X1', nombre: 'Café Ficticio Uno', zona: 'San Antonio', latitud: 3.44, longitud: -76.54 }] },
  { titulo: 'Picnic al atardecer', por_que: 'Para los que quieren aire libre.', presupuesto_aprox: '20 mil', paradas: [{ id: 'X2', nombre: 'Parque de Prueba', zona: 'Oeste', latitud: 3.45, longitud: -76.55 }] },
  { titulo: 'Karaoke', por_que: 'Para cantar en grupo.', presupuesto_aprox: '$45.000 por persona', paradas: [{ id: 'X3', nombre: 'Lugar Ficticio Tres', zona: 'Granada', latitud: 3.46, longitud: -76.53 }] },
];
const fechas = [6, 7, 13].map((d) => '2026/12/' + String(d).padStart(2, '0')).join(', ');
const g = { grupo_id: 'G-ENSAYO', disponibilidad: 'dias: sabado, domingo · franjas: tarde · fechas: ' + fechas,
  miembros: [{ pid: 'P1', nombre: 'Persona Uno' }, { pid: 'P2', nombre: 'Persona Dos' }, { pid: 'P3', nombre: 'Persona Tres' }, { pid: 'P4', nombre: 'Persona Cuatro' }] };
const votando = { plan: { plan_id: 'ENSAYO', grupo_id: g.grupo_id, estado: 'votando', opciones: ops }, grupo: g, conteos: { dv0: 1, dv1: 1, dv2: 0, dvc: 0, dvp: 2 } };
const cerrado = { plan: { plan_id: 'ENSAYO', grupo_id: g.grupo_id, estado: 'cerrado', elegida: 0, opciones_json: JSON.stringify(ops),
  hora_encuentro: cali(base + 24 * H + 4 * H).slice(0, 16).replace('T', ' '), t_cerrado: cali(base).slice(0, 19),
  estado_por_pid: { P1: { apuntado: true }, P2: { apuntado: true }, P3: { apuntado: true } } }, grupo: g, humano: 'Equipo' };
const DATO = /\d|https?:\/\/|\b(Dónde|Cuándo|Salida|Aprox|Mapa|Cómo llegar|Privacidad)\b/;
const VALORES = ops.flatMap((o) => [o.titulo, o.paradas[0].nombre]);
const EMOJI_FIN = /\s*\p{Extended_Pictographic}[\p{Extended_Pictographic}‍️\u{1F3FB}-\u{1F3FF}]*\s*$/u;
const bloque = (t) => t.split('\n').flatMap((l) => l.split(/(?<=[.!?])\s+(?=[¡¿\p{Lu}])/u))
  .map((x) => x.replace(EMOJI_FIN, '').trim()).filter((x) => x && (DATO.test(x) || VALORES.some((v) => x.includes(v))));
const pasos = [['/ingreso', votando], ['/opciones', votando], ['/opcion_1', votando], ['/opcion_2', votando], ['/opcion_3', votando],
  ['/recordatorio', votando], ['/confirmado', cerrado], ['/hoy', cerrado], ['/salida', cerrado], ['/todos', cerrado], ['/retro', cerrado]];
const titulo = Object.fromEntries(S.comandos.map((c) => [c.cmd, c.titulo]));
const guion = pasos.map(([cmd, x]) => {
  const r = S.texto(cmd, x);
  if (!r || !(r.txts || []).length || S.tieneCorchetes(r)) throw new Error('sin texto o con corchetes: ' + cmd);
  let plantilla = r.txts.join('\n');
  if (cmd === '/ingreso') plantilla = plantilla.replace(/\s*En este piloto una persona del equipo revisa todo\./, '');   // bienvenida de E1.5 (27/11)
  return { paso: cmd, tipo: cmd, a_quien: 'grupo', momento: titulo[cmd], describe: 'los datos del mensaje, sin los valores',
    bloque_json: JSON.stringify(bloque(plantilla)), plantilla };
});
fs.writeFileSync(path.join(__dirname, '..', 'qa', 'ensayo-voz.json'), JSON.stringify({ v: 1, nota: 'Ensayo de voz de E1.5 en el grupo del equipo. Plan ficticio, n = 0.', guion }, null, 1) + '\n');
for (const p of guion) console.log(p.tipo, '|', p.plantilla.replace(/\n/g, ' / ').slice(0, 150));
