#!/usr/bin/env node
// Prueba sin red de motor/pulso.js (d6, n8n.N19). Datos ficticios, n = 0.
'use strict';
const P = require('./pulso.js');
let ok = 0, mal = 0;
const caso = (n, c, x) => { if (c) ok++; else { mal++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const planes = [{ plan_id: 'pl_a', estado: 'confirmado', aviso_casa_enviado: '2026-12-06T03:00:00Z' }, { plan_id: 'pl_b', estado: 'caido' },
  { plan_id: 'pl_c', estado: 'confirmado' }, { plan_id: 'pl_d', estado: 'caido', pulso_avisado: 'x' }];
const esc = [{ plan_id: 'pl_a', t_cierre: 'x', causa: 'motor_fallo', minutos: '5', minutos_reloj: '40', quien: 'Kat' },
  { plan_id: 'pl_a', t_cierre: 'x', causa: 'por_diseno', minutos: '3', minutos_reloj: '12', quien: 'Jose 300' },
  { plan_id: 'pl_a', t_cierre: '', causa: '', minutos: '', quien: '' }, { plan_id: 'pl_c', t_cierre: 'x', causa: 'motor_fallo', minutos: '9' }];
const r = P.pendientes({ planes, escalamientos: esc, form_url: 'https://ejemplo.invalid/form/e15-pulso', ahora: '2026-12-06T04:00:00Z' });
caso('solo planes terminados sin pulso_avisado (también el caído)', r.map((x) => x.plan_id).join() === 'pl_a,pl_b', r.map((x) => x.plan_id));
const a = r[0];
caso('Mago in = minutos declarados, con los de reloj al lado (d6.1 = A)', a.resumen.minutos_declarados === 8 && a.resumen.minutos_reloj === 52 && a.marca.mago_in_min === '8');
caso('por causa y sin cerrar (d6.2)', a.resumen.por_causa.motor_fallo === 1 && a.resumen.por_causa.por_diseno === 1 && a.resumen.sin_cerrar === 1 && a.resumen.n === 3);
caso('alias sin dígitos', a.resumen.quien.join('|') === 'Kat|Jose' && !/\d{3}/.test(a.aviso), a.aviso);
caso('aviso con enlace por plan y sin SUS', a.aviso.includes('e15-pulso?plan_id=pl_a') && a.aviso.includes('sin SUS') && a.codigo === 'pulso_mago');
caso('plan caído sin escalamientos también avisa', r[1].aviso.includes('se cayó') && r[1].aviso.includes('sin escalamientos') && r[1].marca.mago_in_min === '0');
caso('sin form_url lo dice', P.pendientes({ planes: [planes[1]], escalamientos: [] })[0].aviso.includes('falta pulso_form_url'));
const f = { plan_id: 'pl_a', 'Tu alias': 'Kat', tlx_mental: '60', tlx_fisica: '10', tlx_temporal: '55', tlx_desempeno: '30', tlx_esfuerzo: '50', tlx_frustracion: '15', comentario: 'Bien, escribe al ' + ['3', '00 111', ' 2222'].join('') };   // teléfono ficticio armado por partes
const lf = P.leerFormulario(f, '2026-12-06T05:00:00Z');
caso('formulario: TLX sin ponderar', lf.ok && lf.fila.tlx_raw === '36.7' && lf.fila.condicion === 'E1.5' && !/\d{3} \d{3}/.test(lf.fila.comentario), lf);
caso('formulario: falta un ítem del TLX', P.leerFormulario(Object.assign({}, f, { tlx_esfuerzo: '' })).error === 'falta_tlx_esfuerzo');
caso('formulario: fuera de 0–100', P.leerFormulario(Object.assign({}, f, { tlx_mental: '140' })).error === 'falta_tlx_mental');
caso('formulario: sin plan', P.leerFormulario(Object.assign({}, f, { plan_id: '' })).error === 'sin_plan');
console.log(mal ? `✗ ${mal} de ${ok + mal}` : `✓ ${ok} casos (pulso.js v0.1, ficticios, n = 0)`);
process.exit(mal ? 1 : 0);
