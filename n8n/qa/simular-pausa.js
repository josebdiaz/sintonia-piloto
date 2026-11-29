// Uso: node n8n/qa/simular-pausa.js (desde la raíz del repo). Sin red, datos ficticios, n = 0.
// Simula los nodos Code de la pausa (SW · Enviar y SW · Pausa del grupo). Datos ficticios, n = 0.
const AT = '@';  // armado por partes para que no parezca un correo
const fs = require('fs');
const carga = (f) => Object.fromEntries(JSON.parse(fs.readFileSync(f, 'utf8')).nodes.map(n => [n.name, n]));
function run(N, nombre, out, input) {
  const $ = (n) => ({ first: () => out[n][0], all: () => out[n], item: out[n][0], isExecuted: !!out[n] });
  return new Function('$', '$input', N[nombre].parameters.jsCode)($, { all: () => input, first: () => input[0] });
}
let malos = 0; const ok = (c, m) => { if (!c) { malos++; console.log('✗', m); } };
const G = { grupo_wa: 'GRUPO_FICTICIO' + AT + 'g.us', grupo_id: 'g_0a1b2c3d4e', pausa: true, pausa_desde: new Date(Date.now() - 3 * 3600e3).toISOString(), pausa_aviso: new Date(Date.now() - 3 * 3600e3).toISOString(), pausa_frenados: '[]' };
// SW · Enviar
const R = require('path').join(__dirname, '../flujos/');
const E = carga(process.argv[2] || R + 'sw-enviar-mensaje.json');
const outE = { Entrada: [{ json: { paso: '/en_casa', texto: '¿Ya en casa?', plan_id: 'P-X' } }], Config: [{ json: { pausa_por_grupo: 'true' } }],
  '¿Hay grupo y mensaje?': [{ json: { grupo: G.grupo_wa, tiene_texto: true } }] };
let r = run(E, '¿Grupo pausado? (pausa.js)', outE, [{ json: G }]);
ok(r[0].json.pausa.frenar && r[0].json.pausa.urgente && r[0].json.tiene_texto === true, 'Enviar: frena /en_casa urgente y conserva los campos');
outE.Config = [{ json: { pausa_por_grupo: 'false' } }];
r = run(E, '¿Grupo pausado? (pausa.js)', outE, [{ json: G }]);
ok(r[0].json.pausa.frenar === false && r[0].json.tiene_texto === true, 'Enviar: apagado no frena');
outE.Config = [{ json: { pausa_por_grupo: 'true' } }];
r = run(E, '¿Grupo pausado? (pausa.js)', outE, [{ json: {} }]);   // grupo sin fila (Data Table sin resultado)
ok(r[0].json.pausa.frenar === false, 'Enviar: sin fila no frena');
// SW · Pausa del grupo
const P = carga(process.argv[3] || R + 'sw-pausa-grupo.json');
let f = run(P, 'Pedido (formulario)', {}, [{ json: { 'Código del grupo': 'g_0a1b2c3d4e', 'Qué hacer': 'Reanudar', 'Tu alias': 'Kathe' } }]);
ok(f[0].json.ok && f[0].json.accion === 'reanudar' && f[0].json.grupo_wa === '', 'Pausa: formulario reanudar');
let d = run(P, 'Decidir (pausa.js)', { '¿Pedido válido?': f }, [{ json: G }]);
ok(d[0].json.cambia && d[0].json.fila_grupo.pausa === false && d[0].json.grupo_wa === G.grupo_wa && d[0].json.mensaje.startsWith('Listo'), 'Pausa: decide reanudar');
let e = run(P, 'Pedido (E15-00)', {}, [{ json: { accion: 'pausar', motivo: 'humano', grupo_wa: G.grupo_wa } }]);
d = run(P, 'Decidir (pausa.js)', { '¿Pedido válido?': e }, [{ json: Object.assign({}, G, { pausa: false }) }]);
ok(d[0].json.cambia && d[0].json.fila_grupo.pausa_motivo === 'humano', 'Pausa: HUMANO desde E15-00');
d = run(P, 'Decidir (pausa.js)', { '¿Pedido válido?': e }, [{ json: {} }]);
ok(!d[0].json.cambia && d[0].json.mensaje.includes('No encontré'), 'Pausa: grupo inexistente');
const rec = run(P, 'Recordatorios (pausa.js)', {}, [{ json: G }, { json: Object.assign({}, G, { grupo_wa: 'OTRO' + AT + 'g.us', pausa: false }) }, { json: {} }]);
ok(rec.length === 1 && rec[0].json.fila_grupo.pausa_aviso, 'Pausa: recordatorio solo del grupo en pausa');
console.log(malos ? `✗ ${malos} fallaron` : '✓ simulación de los nodos de pausa (8 de 8)'); process.exit(malos ? 1 : 0);
