#!/usr/bin/env node
// Prueba sin red de motor/w1.js (dedup por ronda, restricciones de la ronda 2, relojes cortos). Datos ficticios, n = 0.
'use strict';
const W = require('./w1.js');
let ok = 0, mal = 0;
const caso = (n, c, x) => { if (c) ok++; else { mal++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
// dedup (n8n.N7)
caso('sin fila publica la ronda 1', W.dedup(null, 1).publicar);
caso('publicada sin ronda = ronda 1: no repite', !W.dedup({ t_publicado: '2026-12-01T10:00:00Z' }, 1).publicar);
caso('publicada en ronda 1 deja publicar la ronda 2', W.dedup({ t_publicado: 'x', ronda_publicada: '1' }, 2).publicar);
caso('ronda 2 publicada no se repite', W.dedup({ t_publicado: 'x', ronda_publicada: '2' }, 2).motivo === 'ya_publicado_ronda_2');
caso('ronda vacía = 1', W.dedup({}, '').ronda === 1);
// restricciones (pendiente 48)
const ENC = [{ plan_id: 'P1', paso: '/encuesta', encuesta_id: 'E1', t_envio: '2026-12-01T10:00:00Z', opciones: JSON.stringify(['Karaoke', 'Picnic', 'Bolos', 'Cualquiera me sirve', 'Ninguna me sirve']) },
  { plan_id: 'P2', paso: '/encuesta', encuesta_id: 'E9', t_envio: '2026-12-01T10:00:00Z', opciones: '["Otro"]' }];
const V = (h, conteos, nv) => ({ accion: 'voto_encuesta', encuesta_id: 'E1', hora: h, conteos: JSON.stringify(conteos), n_votantes: String(nv) });
const ENT = [V('2026-12-01T10:05:00Z', [{ opcion: 'Karaoke', n: 1 }], 1),
  V('2026-12-01T10:09:00Z', [{ opcion: 'Karaoke', n: 1 }, { opcion: 'Ninguna me sirve', n: 3 }], 4)];
let r = W.restricciones({ ronda: 2, plan_id: 'P1', encuestas: ENC, entradas: ENT });
caso('ronda 2 trae las opciones que no sirvieron con su conteo', r.includes('No repetir: Karaoke (1); Picnic (0); Bolos (0)') && r.includes('«Ninguna me sirve»: 3 de 4'), r);
caso('ronda 2 sin «Cualquiera» ni «Ninguna» como opción a no repetir', !/No repetir:[^.]*Cualquiera/.test(r));
caso('ronda 1 sin texto = vacío', W.restricciones({ ronda: 1, plan_id: 'P1', encuestas: ENC, entradas: ENT }) === '');
r = W.restricciones({ ronda: 2, plan_id: 'P1', encuestas: ENC, entradas: ENT, texto_persona: 'Más barato, cerca del MIO. Ana dijo que escriban al 300 123 4567 o a @ana [x]' });
caso('texto de la persona sin teléfonos, menciones ni corchetes', r.includes('Lo que dijo el grupo: Más barato, cerca del MIO.') && !/\d{3} ?\d{3}/.test(r) && !r.includes('@') && !/[\[\]]/.test(r), r);
caso('tope de 1.500 caracteres', W.restricciones({ ronda: 2, plan_id: 'P1', encuestas: ENC, entradas: ENT, texto_persona: 'a'.repeat(5000) }).length <= 1500);
caso('sin encuesta del plan: solo el texto', W.restricciones({ ronda: 2, plan_id: 'P3', encuestas: ENC, entradas: [], texto_persona: 'algo tranquilo' }) === 'Lo que dijo el grupo: algo tranquilo');
caso('el texto se queda aunque sea ronda 1 (lo pega una persona, como en E1)', W.restricciones({ ronda: 1, texto_persona: 'sin alcohol' }) === 'Lo que dijo el grupo: sin alcohol');
// v0.5: votos individuales con agregado parcial (PdC-2, 6/12): cuenta por votante y el último voto de cada uno manda
const VI = (h, quien, sel) => ({ accion: 'voto_encuesta', encuesta_id: 'E1', hora: h, votante: quien, opciones: JSON.stringify(sel), conteos: JSON.stringify(sel.map((o) => ({ opcion: o, n: 1 }))), n_votantes: '1' });
const ENT2 = [VI('2026-12-01T10:01:00Z', 'a1', ['Karaoke']), VI('2026-12-01T10:02:00Z', 'b2', ['Ninguna me sirve']),
  VI('2026-12-01T10:03:00Z', 'c3', ['Picnic', 'Karaoke']), VI('2026-12-01T10:04:00Z', 'a1', ['Ninguna me sirve']), VI('2026-12-01T10:05:00Z', 'd4', ['Bolos']), VI('2026-12-01T10:06:00Z', 'd4', [])];
r = W.restricciones({ ronda: 2, plan_id: 'P1', encuestas: ENC, entradas: ENT2 });
caso('por votante: el último voto reemplaza y el voto quitado no cuenta', r.includes('No repetir: Karaoke (1); Picnic (1); Bolos (0)') && r.includes('«Ninguna me sirve»: 2 de 3 que votaron'), r);
caso('por votante: nunca el seudónimo en el texto', !/a1|b2|c3|d4/.test(r), r);
// relojes (n8n.N23)
caso('grupo fuera de la lista: normales', W.relojes({ grupo_id: 'g_0000000001', lista: '', modo_backend: 'prueba' }).relojes === 'normales');
caso('en la lista y en modo prueba: cortos', W.relojes({ grupo_id: 'g_0000000001', lista: 'g_0000000001', modo_backend: 'prueba' }).relojes === 'cortos');
caso('en la lista pero piloto: normales y avisa', (() => { const x = W.relojes({ grupo_id: 'g_0000000001', lista: 'g_0000000001', modo_backend: 'piloto' }); return x.relojes === 'normales' && x.aviso; })());
caso('en la lista sin respuesta del backend: normales', W.relojes({ grupo_id: 'g_0000000001', lista: 'g_0000000001', modo_backend: '' }).relojes === 'normales');
caso('modoDe lee view=motor', W.modoDe({ data: JSON.stringify({ ok: true, grupos: [{ grupo_id: 'g_0000000001', modo: 'prueba' }] }) }, 'g_0000000001') === 'prueba');
caso('acortar: 120 → 2 con cortos; igual con normales', W.acortar(120, 'cortos') === 2 && W.acortar(120, 'normales') === 120 && W.acortar(15, 'cortos') === 1 && W.acortar(1440, 'cortos', 60) === 24);
// B4 · crear_plan por el motor
const PO = 'p_' + 'o'.repeat(10);
const M = (o, planes) => ({ data: JSON.stringify({ ok: true, grupos: [Object.assign({ grupo_id: 'g_0000000001', estado: 'activo', n_consentidos: 4, miembros: [{ pid: PO, rol: 'organizador' }, { pid: 'p_' + 'm'.repeat(10), rol: 'miembro' }] }, o)], planes: planes || [] }) });
let pp = W.pedirPlan({ motor: M(), grupo_id: 'g_0000000001' });
caso('B4 grupo activo sin plan: se crea, con quien organiza y req_id', pp.ok && pp.pid_organizador === PO && pp.req_id === 'e15_g_0000000001_crear_plan_1' && pp.total === '4', pp);
caso('B4 plan en curso: no crea otro', W.pedirPlan({ motor: M({}, [{ plan_id: 'pl_0000000001', grupo_id: 'g_0000000001', estado: 'votando' }]), grupo_id: 'g_0000000001' }).error === 'plan_en_curso');
caso('B4 plan 2 después de cerrar el 1: req_id del plan 2', W.pedirPlan({ motor: M({}, [{ plan_id: 'pl_0000000001', grupo_id: 'g_0000000001', estado: 'cerrado' }]), grupo_id: 'g_0000000001' }).req_id.endsWith('_2'));
caso('B4 grupo que recluta o de E1: no', W.pedirPlan({ motor: M({ estado: 'reclutando' }), grupo_id: 'g_0000000001' }).error === 'grupo_no_activo_reclutando'
  && W.pedirPlan({ motor: M(), grupo_id: 'g_0000000009' }).error === 'grupo_no_es_e15');
caso('B4 respuesta de crear_plan', W.leerCrearPlan({ data: JSON.stringify({ ok: true, plan_id: 'pl_0123456789', ronda: 2 }) }).plan_id === 'pl_0123456789'
  && W.leerCrearPlan({ ok: false, error: 'solo_e15' }).error === 'crear_plan_solo_e15');
caso('v0.4 (PdC-2): crear_plan con ronda = 4 (plan 4 del grupo) entra a la ronda de votación 1', W.leerCrearPlan({ ok: true, plan_id: 'pl_0123456789', ronda: 4 }).ronda === '1'
  && W.leerCrearPlan({ ok: true, plan_id: 'pl_0123456789', ronda: 4 }).plan_n === '4');
// conteos (v0.3, hallazgo A del 4/12): la línea «Quiénes pueden» de la consola, para el cruce de agendas
const GA = { disponibilidad: 'dias: sabado, domingo · franjas: tarde · fechas: 2026-12-05, 2026-12-06', miembros: [
  { pid: 'p1', rol: 'organizador', disponibilidad: 'fechas: 2026-12-05, 2026-12-06' },
  { pid: 'p2', rol: 'invitado', disponibilidad: 'fechas: 2026-12-05' },
  { pid: 'p3', rol: 'invitado', disponibilidad: 'fechas: 2026-12-12' }] };
caso('conteos como la consola', W.conteos(GA, ['2026-12-05', '2026-12-06']) === 'Sáb 5 dic 2 de 3 · Dom 6 dic 1 de 3', W.conteos(GA, ['2026-12-05', '2026-12-06']));
caso('conteos acepta la lista como texto', W.conteos(GA, '2026-12-05, 2026-12-06') === 'Sáb 5 dic 2 de 3 · Dom 6 dic 1 de 3');
caso('sin disponibilidad de miembros: vacío (W1 sigue como antes)', W.conteos({ miembros: [{ pid: 'p1' }, { pid: 'p2' }] }, ['2026-12-05']) === '');
caso('sin fechas: vacío', W.conteos(GA, []) === '');
caso('quien no marcó cuenta en el total, no como disponible', W.conteos({ miembros: [GA.miembros[0], { pid: 'p9', disponibilidad: '' }] }, ['2026-12-05']) === 'Sáb 5 dic 1 de 2');
caso('franjas del grupo', W.franjasDe(GA.disponibilidad) === 'tarde');
console.log(mal ? `✗ ${mal} de ${ok + mal}` : `✓ ${ok} casos (w1.js v0.5, ficticios, n = 0)`);
process.exit(mal ? 1 : 0);
