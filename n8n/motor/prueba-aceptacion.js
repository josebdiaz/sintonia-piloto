#!/usr/bin/env node
// Prueba sin red de motor/aceptacion.js (B3, acep.M1–M4 y d-acep.1–5). Ficticio, n = 0.
'use strict';
const A = require('./aceptacion.js');
let ok = 0, mal = 0;
const caso = (n, c, x) => { if (c) ok++; else { mal++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const PO = 'p_' + 'o'.repeat(10), PM = 'p_' + 'm'.repeat(10);
const g = (o) => Object.assign({ grupo_id: 'g_0000000001', estado: 'reclutando', modo: 'piloto', n_invitados: 5, n_consentidos: 3, codigo_invitacion: 'ABCD1234',
  t_ultima_aceptacion: '2026-12-01T10:00:00Z', miembros: [{ pid: PO, rol: 'organizador' }, { pid: PM, rol: 'miembro' }] }, o);
const motor = (...gs) => ({ data: JSON.stringify({ ok: true, grupos: gs, planes: [] }) });
let r = A.pendientes({ motor: motor(g()), ahora: '2026-12-01T12:01:00Z' });
caso('a las 2 h de la última aceptación: 1 recordatorio a quien organiza', r.length === 1 && r[0].pid === PO && r[0].n === 1 && r[0].faltan === 2, r);
caso('texto de la consola 2.16.0 por defecto (d-acep.4), nombre por código', r[0].mensajes.length === 1 && r[0].mensajes[0].texto.startsWith('Hola, @@NOMBRE@@. Soy Sintonía, tu +1 de confianza')
  && r[0].mensajes[0].texto.includes('Ya aceptaron 3 de 5') && r[0].mensajes[0].texto.endsWith('unirse.html?inv=ABCD1234'), r[0].mensajes);
caso('antes de 2 h no', A.pendientes({ motor: motor(g()), ahora: '2026-12-01T11:59:00Z' }).length === 0);
caso('2 h desde el último recordatorio', A.pendientes({ motor: motor(g()), filas: [{ grupo_id: 'g_0000000001', n_recordatorios: '1', t_ultimo: '2026-12-01T12:30:00Z' }], ahora: '2026-12-01T14:00:00Z' }).length === 0);
caso('d-acep.1: máximo 3', A.pendientes({ motor: motor(g()), filas: [{ grupo_id: 'g_0000000001', n_recordatorios: '3', t_ultimo: '2026-12-01T00:00:00Z' }], ahora: '2026-12-02T00:00:00Z' }).length === 0);
caso('d-acep.2: sin horario (3 a. m. también)', A.pendientes({ motor: motor(g()), ahora: '2026-12-02T08:00:00Z' }).length === 1);
caso('completo o activo: nada', A.pendientes({ motor: motor(g({ n_consentidos: 5 }), g({ grupo_id: 'g_0000000002', estado: 'activo' })), ahora: '2026-12-02T00:00:00Z' }).length === 0);
caso('modo prueba: solo si está en Config', A.pendientes({ motor: motor(g({ modo: 'prueba' })), ahora: '2026-12-02T00:00:00Z' }).length === 0
  && A.pendientes({ motor: motor(g({ modo: 'prueba' })), cfg: { grupos_prueba: 'g_0000000001' }, ahora: '2026-12-02T00:00:00Z' }).length === 1);
r = A.pendientes({ motor: motor(g()), cfg: { textos: 'acep' }, ahora: '2026-12-02T00:00:00Z' });
caso('acep.M1 + acep.M3 con faltan ≥ 2', r[0].mensajes.map((x) => x.id).join() === 'acep.M1,acep.M3' && r[0].mensajes[0].texto.includes('faltan 2 de 5') && r[0].mensajes[1].texto.startsWith('¡Parche!'), r[0].mensajes);
r = A.pendientes({ motor: motor(g({ n_consentidos: 4 })), cfg: { textos: 'acep' }, ahora: '2026-12-02T00:00:00Z' });
caso('faltan = 1: acep.M2 + acep.M4, nunca M3 (no señalar a nadie)', r[0].mensajes.map((x) => x.id).join() === 'acep.M2,acep.M4' && !r[0].mensajes[1].texto.includes('falta'), r[0].mensajes);
caso('sin conteos de quien falta ni nombres', !JSON.stringify(r).match(/Ana|Persona/) && r.every((x) => x.mensajes.every((m) => !/[\[\]]/.test(m.texto))));
caso('intervalo corto en Config (relojes cortos)', A.pendientes({ motor: motor(g()), cfg: { intervalo_min: '2' }, ahora: '2026-12-01T10:03:00Z' }).length === 1);
console.log(mal ? `✗ ${mal} de ${ok + mal}` : `✓ ${ok} casos (aceptacion.js v0.1, ficticios, n = 0)`);
process.exit(mal ? 1 : 0);
