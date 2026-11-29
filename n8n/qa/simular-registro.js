// Uso: node n8n/qa/simular-registro.js (desde la raíz del repo). Sin red, datos ficticios, n = 0.
// Simula los nodos Code generados por motor/construir-registro.py: SW · Avisar revisor (abrir escalamiento),
// SW · Escalamientos (formulario) y SW · Parada E1.5 (cálculo), y revisa el cableado de SW · Reloj y de SW · Enviar.
const AT = '@';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../flujos/');
const leer = (f) => JSON.parse(fs.readFileSync(R + f, 'utf8'));
const carga = (f) => Object.fromEntries(leer(f).nodes.map((n) => [n.name, n]));
function run(N, nombre, out, input) {
  const $ = (n) => ({ first: () => (out[n] || [])[0], all: () => out[n] || [], isExecuted: !!out[n] });
  return new Function('$', '$input', N[nombre].parameters.jsCode)($, { all: () => input, first: () => input[0] });
}
let malos = 0, n = 0; const ok = (c, m) => { n++; if (!c) { malos++; console.log('✗', m); } };

// SW · Avisar revisor
const A = carga('sw-avisar-revisor.json');
let r = run(A, 'Abrir escalamiento (registro.js)', { Entrada: [{ json: { plan_id: 'P-X', motivo: 'm', codigo: 'envio_fallido' } }], Config: [{ json: { form_url: '' } }] });
ok(r[0].json.abre && /^e_/.test(r[0].json.fila.esc_id) && r[0].json.sufijo.includes('«Cerrar escalamiento»'), 'Avisar: abre escalamiento');
r = run(A, 'Abrir escalamiento (registro.js)', { Entrada: [{ json: { codigo: 'pausa_sigue' } }], Config: [{ json: {} }] });
ok(r[0].json.abre === false, 'Avisar: la pausa no abre escalamiento');
ok(JSON.stringify(A['Componer aviso'].parameters).includes('sufijo'), 'Avisar: el aviso lleva el sufijo');
const ca = leer('sw-avisar-revisor.json').connections;
ok(ca['Config'].main[0][0].node === 'Abrir escalamiento (registro.js)' && ca['Guardar escalamiento'].main[0][0].node === 'Componer aviso', 'Avisar: cableado');

// SW · Escalamientos
const S = carga('sw-escalamientos.json');
const fila = { esc_id: 'e_mx16yww0ab12', t_abre: new Date(Date.now() - 20 * 6e4).toISOString(), codigo: 'envio_fallido' };
let p = run(S, 'Pedido (registro.js)', {}, [{ json: { esc_id: fila.esc_id, 'Causa': 'El motor falló (no entendió, se trabó o salió mal)', 'Minutos que le dedicaste': 9, 'Tu alias': 'José' } }]);
ok(p[0].json.ok && p[0].json.causa === 'motor_fallo', 'Escalamientos: pedido con enlace');
let c = run(S, 'Cerrar (registro.js)', { 'Pedido (registro.js)': p, 'Buscar escalamiento': [{ json: fila }] });
ok(c[0].json.ok && c[0].json.fila.minutos === '9' && c[0].json.fila.minutos_reloj === '20' && !c[0].json.nueva, 'Escalamientos: cierra');
p = run(S, 'Pedido (registro.js)', {}, [{ json: { 'Código del aviso': fila.esc_id, 'Causa': 'Por diseño (este paso lo hace una persona)', 'Minutos que le dedicaste': 3 } }]);
ok(p[0].json.ok && p[0].json.esc_id === fila.esc_id, 'Escalamientos: código escrito a mano');
p = run(S, 'Pedido (registro.js)', {}, [{ json: { 'Código del grupo': 'g_0a1b2c3d4e', 'Causa': 'Corregí o retiré un mensaje del motor', 'Minutos que le dedicaste': 5 } }]);
c = run(S, 'Cerrar (registro.js)', { 'Pedido (registro.js)': p });
ok(c[0].json.ok && c[0].json.nueva && c[0].json.error_d3, 'Escalamientos: corrección sin aviso');
c = run(S, 'Cerrar (registro.js)', { 'Pedido (registro.js)': run(S, 'Pedido (registro.js)', {}, [{ json: { esc_id: fila.esc_id, 'Causa': 'Por diseño (este paso lo hace una persona)', 'Minutos que le dedicaste': 1 } }]), 'Buscar escalamiento': [{ json: {} }] });
ok(!c[0].json.ok && c[0].json.error === 'no_existe', 'Escalamientos: aviso que no existe');

// SW · Parada E1.5
const P = carga('sw-parada.json');
const G = [{ grupo_wa: 'A' + AT + 'g.us', grupo_id: 'g_aaaaaaaaaa' }];
const out = { 'Leer planes': [{ json: { plan_id: 'PA', grupo_wa: 'A' + AT + 'g.us', estado: 'confirmado', t_confirmado: 'x' } }], 'Leer grupos': G.map((j) => ({ json: j })),
  'Leer acciones': [{ json: { plan_id: 'PA', resultado: 'enviado' } }, { json: { plan_id: 'PA', resultado: 'enviado' } }], 'Leer escalamientos': [{ json: { plan_id: 'PA', codigo: 'envio_fallido' } }, { json: { plan_id: 'PA', codigo: 'sin_grupo' } }],
  'Leer entrada': [{ json: {} }], 'Leer encuestas': [{ json: {} }], 'Leer paradas': [{ json: {} }], Config: [{ json: { umbral: '0.4', grupos_contados: 'g_aaaaaaaaaa', pausar: 'true' } }] };
r = run(P, 'Calcular (parada.js)', out);
ok(r[0].json.motivo === 'supera' && r[0].json.pausar.length === 1 && r[0].json.filas[0].tasa === '1', 'Parada: 2 de 2 supera y pausa');
out.Config = [{ json: { grupos_contados: '' } }];
ok(run(P, 'Calcular (parada.js)', out)[0].json.motivo === 'sin_grupos_contados', 'Parada: sin grupos contados no calcula');
const gp = new Function('$', '$input', P['Grupos a pausar'].parameters.jsCode)(() => ({ first: () => ({ json: { pausar: [] } }) }), {});
ok(gp.length === 1 && gp[0].json.saltar, 'Parada: sin grupos que pausar igual avisa');
const pz = P['Pausar (SW · Pausa del grupo)'].parameters.workflowInputs.value;
ok(pz.accion === 'pausar' && pz.motivo === 'parada' && pz.por === 'motor', 'Parada: pide la pausa con motivo parada');

// SW · Reloj: orden y W3 sin esperar
const W = leer('sw-reloj.json'), cw = W.connections, N = Object.fromEntries(W.nodes.map((x) => [x.name, x]));
const orden = []; let k = 'Cada 30 minutos'; const vistos = new Set();
while (k && !vistos.has(k)) { vistos.add(k); orden.push(k); const s = cw[k]; k = s ? (s.main[0][0] || {}).node : null; }
ok(orden.join(' > ').includes('W2 · Recordatorio de voto > Planes votando > ¿W3? > W3 · Cierre (un plan por llamada) > ¿W4? > W4 · Día del plan > ¿W5? > W5 · En casa y pulso > ¿Pausa? > SW · Pausa del grupo (reloj) > ¿Parada? > SW · Parada E1.5'), 'Reloj: orden ' + orden.join(' > '));
ok(N['Cada 30 minutos'].parameters.rule.interval[0].minutesInterval === 30, 'Reloj: cada 30 min');
ok(N['W3 · Cierre (un plan por llamada)'].parameters.options.waitForSubWorkflow === false && N['W3 · Cierre (un plan por llamada)'].parameters.mode === 'each', 'Reloj: W3 por plan y sin esperar');
ok(N['SW · Pausa del grupo (reloj)'].parameters.workflowInputs.value.accion === 'reloj', 'Reloj: la pausa entra con accion reloj');
ok(['w2-recordatorio-de-voto.json', 'w3-cierre-y-salida.json', 'w4-dia-del-plan.json', 'w5-en-casa-y-pulso.json', 'sw-pausa-grupo.json']
  .every((f) => !leer(f).nodes.some((x) => x.type.endsWith('scheduleTrigger'))), 'Reloj: W2–W5 y la pausa ya no tienen reloj propio');

// SW · Enviar: cada resultado pasa por su «Anotar acción»
const E = leer('sw-enviar-mensaje.json');
const res = E.nodes.filter((x) => x.name.startsWith('Resultado: ')).map((x) => x.name);
const antes = (dest) => Object.entries(E.connections).filter(([, c]) => c.main.some((rama) => rama.some((y) => y.node === dest))).map(([a]) => a);
ok(res.length === 7 && res.every((x) => antes(x).length === 1 && antes(x)[0].startsWith('Anotar acción (')), 'Enviar: cada resultado tiene su registro ' + JSON.stringify(res.map((x) => [x, antes(x)])));
ok(E.nodes.filter((x) => x.name.startsWith('Anotar acción (')).every((x) => x.onError === 'continueRegularOutput'), 'Enviar: el registro nunca frena el envío');

console.log(malos ? `✗ ${malos} de ${n} fallaron` : `✓ simulación de registro, escalamientos, parada y reloj (${n} de ${n})`); process.exit(malos ? 1 : 0);
