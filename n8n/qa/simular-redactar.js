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
  // v0.6 · d4.4: /confirmado (carril 2) sale con la plantilla de E1 en sus 3 partes, sin llamar a Gemini
  { json: { tipo: '/confirmado', a_quien: 'grupo', plantilla: JSON.stringify(P), bloque_json: JSON.stringify(L), req_id: 'r1', plan_id: 'P-X', flujo: 'W3', describe: 'd' } },
  { json: { tipo: '/recordatorio', a_quien: 'grupo', plantilla: 'Faltan 2 por votar.\nVota en la encuesta de arriba.', bloque_json: JSON.stringify(['Faltan 2 por votar.']), req_id: 'r2', flujo: 'W2' } },
];
const prep = run('Preparar', out.Entrada);
const si = prep.filter((i) => i.json.redactar), no = prep.filter((i) => !i.json.redactar);
console.log('Preparar →', prep.length, 'ítems; lote:', prep.map(i => !!i.json.lote), '; llamadas al Redactor:', si.length);
out.Preparar = si;   // rama «sí» de ¿Redactar?: itemMatching(k) del lado que llama a Gemini
const g = run('Guardas', [gem({ texto: 'Parche, faltan votos.\n@@BLOQUE@@\nVoten arriba.' })]);
console.log('Guardas →', g.map(i => i.json.guardas), '; llamadas al Revisor:', g.filter(i => i.json.revisar).length);
const lr = run('Leer Revisor', [gem({ veredicto: 'ok', motivo: 'ninguno' })]);
const c = run('Cerrar', no.concat(lr));
console.log('Cerrar →', c.length, 'filas:', c.map(i => `${i.json.tipo}#${i.json.parte}:${i.json.origen}`).join(' '));
out['Solo la fila'] = run('Solo la fila', c);
const r = run('Resultado', out['Solo la fila']);
for (const i of r) console.log('Resultado', i.json.tipo, i.json.origen, 'txts', i.json.txts.length, 'escalar', i.json.escalar);
const conf = r.find((i) => i.json.tipo === '/confirmado'), rec = r.find((i) => i.json.tipo === '/recordatorio');
const ok = prep.length === 2 && si.length === 1 && si[0].json.tipo === '/recordatorio' && c.length === 4 && r.length === 2
  && conf && conf.json.origen === 'plantilla' && conf.json.txts.length === 3 && conf.json.txts[1] === P[1] && rec && rec.json.origen === 'redactor';
console.log(ok ? '✓ simulación del flujo (d4.4: /confirmado sin Gemini)' : '✗ simulación'); process.exit(ok ? 0 : 1);
