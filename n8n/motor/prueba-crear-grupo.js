#!/usr/bin/env node
// Prueba sin red de motor/crear-grupo.js (grp.G1 = B). Ficticio, n = 0.
'use strict';
const C = require('./crear-grupo.js');
let ok = 0, mal = 0;
const caso = (n, c, x) => { if (c) ok++; else { mal++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x)); } };
const AT = String.fromCharCode(64), J = '3'.repeat(18) + AT + 'g.us';
const g = (id, estado, inv, n, modo = 'prueba') => ({ grupo_id: id, estado, modo, n_invitados: inv, n_consentidos: n, miembros: [] });
const motor = { ok: true, grupos: [g('g_00000000aa', 'reclutando', 3, 3), g('g_00000000bb', 'reclutando', 4, 2), g('g_00000000cc', 'activo', 3, 3), g('g_00000000dd', 'excluido', 3, 1), g('g_00000000ee', 'reclutando', 3, 3)] };
const cfg = { solo_grupos: 'g_00000000aa, g_00000000bb, g_00000000cc, g_00000000dd' };
const r = C.candidatos({ motor, filas: [], cfg });
caso('reclutando completo: cerrar y crear', r.out.some((x) => x.grupo_id === 'g_00000000aa' && x.cerrar && x.req_id === 'e15_grp_g_00000000aa'), r);
caso('faltan personas: no entra (grp.G2)', r.fuera.some((x) => x.grupo_id === 'g_00000000bb' && x.motivo === 'faltan_2'), r);
caso('activo sin grupo: crear sin cerrar', r.out.some((x) => x.grupo_id === 'g_00000000cc' && !x.cerrar));
caso('excluido: no entra', r.fuera.some((x) => x.grupo_id === 'g_00000000dd' && x.motivo === 'estado_excluido'));
caso('fuera de solo_grupos: no entra', r.fuera.some((x) => x.grupo_id === 'g_00000000ee' && x.motivo === 'fuera_de_solo_grupos'));
caso('sin solo_grupos y sin todos: nada (falla cerrado)', C.candidatos({ motor, filas: [], cfg: {} }).out.length === 0);
caso('ya tiene fila en e15_grupos: no se crea otro', C.candidatos({ motor, filas: [{ grupo_id: 'g_00000000aa' }], cfg }).fuera.some((x) => x.motivo === 'ya_tiene_grupo'));
caso('formulario: solo el pedido', C.candidatos({ motor, filas: [], cfg, pedido: 'g_00000000cc' }).out.map((x) => x.grupo_id).join() === 'g_00000000cc');
caso('formulario con un código que no está', C.candidatos({ motor, filas: [], cfg, pedido: 'g_00000000ff' }).fuera[0].motivo === 'no_esta_en_view_motor');
caso('view=motor como texto', C.candidatos({ motor: JSON.stringify(motor), filas: [], cfg }).out.length === 2);
const l = C.leer(200, { ok: true, grupo_id: 'g_00000000aa', jid: J, n_miembros: 3, n_agregados: 2, n_por_enlace: 1, n_sin_determinar: 0, ajustes_ok: true });
caso('respuesta del relay → fila de e15_grupos con origen motor y bienvenida marcada', l.ok && l.fila.grupo_wa === J && l.fila.origen === 'motor' && l.fila.t_bienvenida && l.fila.n_por_enlace === '1' && !l.revisar, l);
caso('el aviso trae conteos, sin números ni nombres', /2 de 3 agregados, 1 por enlace/.test(l.aviso));
caso('LID sin determinar: revisar', C.leer(200, { ok: true, grupo_id: 'g_00000000aa', jid: J, n_sin_determinar: 3 }).revisar === true);
caso('error del relay', C.leer(409, { ok: false, motivo: 'grupo_no_elegible' }).motivo === 'relay_grupo_no_elegible');
caso('sin jid', C.leer(200, { ok: true, jid: 'x' }).motivo === 'relay_sin_jid');
console.log(mal ? `✗ ${ok} de ${ok + mal}` : `✓ ${ok} casos de crear-grupo.js (ficticios, n = 0)`);
process.exit(mal ? 1 : 0);
