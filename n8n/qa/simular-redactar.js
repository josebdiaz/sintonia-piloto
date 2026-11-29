// Uso: node n8n/qa/simular-redactar.js (desde la raíz del repo). Sin red, datos ficticios, n = 0.
// Simula los nodos Code de SW · Redactar con respuestas de Gemini falsas. n = 0.
const f = require(process.argv[2] || require('path').join(__dirname, '../flujos/sw-redactar.json')); const N = Object.fromEntries(f.nodes.map(n => [n.name, n]));
const out = {};
function run(nombre, input, refs) {
  const $ = (n) => ({ first: () => out[n][0], all: () => out[n], itemMatching: (k) => out[n][k] });
  const fn = new Function('$', '$input', 'require', N[nombre].parameters.jsCode);
  out[nombre] = fn($, { all: () => input }, require); return out[nombre];
}
const gem = (o) => ({ json: { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(o) }] } }] } });
const cfg = {}; for (const a of N.Config.parameters.assignments.assignments) cfg[a.name] = a.value;
out.Config = [{ json: cfg }];
const P = ['¡Hay plan! Café 🙌\nDónde: Café Ficticio', 'Cuándo: sábado 7:00 p. m.\nSalida sugerida: 6:15 p. m.', 'En el evento marquen si van.'];
const L = [['Dónde: Café Ficticio'], ['Cuándo: sábado 7:00 p. m.', 'Salida sugerida: 6:15 p. m.'], []];
out.Entrada = [
  { json: { tipo: '/confirmado', a_quien: 'grupo', plantilla: JSON.stringify(P), bloque_json: JSON.stringify(L), req_id: 'r1', plan_id: 'P-X', flujo: 'W3', describe: 'd' } },
  { json: { tipo: '/hoy', a_quien: 'grupo', plantilla: 'Hoy es el plan.\nDónde: Café Ficticio', bloque_json: JSON.stringify(['Dónde: Café Ficticio']), req_id: 'r2', flujo: 'W4' } },
];
const prep = run('Preparar', out.Entrada);
console.log('Preparar →', prep.length, 'ítems; lote:', prep.map(i => !!i.json.lote), '; llamadas al Redactor:', prep.filter(i => i.json.redactar).length);
const resR = [gem({ textos: ['¡Hay plan, parche! 🙌\n@@BLOQUE@@', '@@BLOQUE@@', 'Marquen en el evento si van.'] }), gem({ texto: 'Hoy toca, parche.\n@@BLOQUE@@' })];
const g = run('Guardas', resR);
console.log('Guardas →', g.map(i => i.json.guardas), '; llamadas al Revisor:', g.filter(i => i.json.revisar).length);
const resV = [gem({ veredicto: 'ok', motivo: 'ninguno', parte: 0 }), gem({ veredicto: 'ok', motivo: 'ninguno' })];
const lr = run('Leer Revisor', resV);
const c = run('Cerrar', lr);
console.log('Cerrar →', c.length, 'filas:', c.map(i => `${i.json.tipo}#${i.json.parte}:${i.json.origen}`).join(' '));
out['Solo la fila'] = run('Solo la fila', c);
const r = run('Resultado', out['Solo la fila']);
for (const i of r) console.log('Resultado', i.json.tipo, i.json.origen, 'txts', i.json.txts.length, 'escalar', i.json.escalar, 'parte_revisor', i.json.parte_revisor);
const ok = prep.length === 2 && c.length === 4 && r.length === 2 && r[0].json.txts.length === 3 && r[0].json.origen === 'redactor' && r[1].json.origen === 'redactor';
console.log(ok ? '✓ simulación del flujo' : '✗ simulación'); process.exit(ok ? 0 : 1);
