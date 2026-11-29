// node n8n/relay/prueba-cruce-pid.mjs · lo que limpia el relay (relay.D1) no cambia lo que E15-00 (entrada.js) decide.
// Usa los casos ficticios de n8n/motor/prueba-entrada.js (n = 0). Solo cambian el autor (hash) y, si hay, el seudónimo del voto.
import { createRequire } from 'node:module'; import { preparar, leerGrupos } from './pid.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'motor');
const E = require(path.join(dir, 'entrada.js'));
const src = fs.readFileSync(path.join(dir, 'prueba-entrada.js'), 'utf8');
const corte = src.indexOf('\nfor (') > 0 ? src.indexOf('\nfor (') : src.indexOf('\nlet ');
const casos = new Function('require', src.slice(0, corte).replace("const E = require('./entrada.js');", '') + '\nreturn { casos, cfg };')(require);
const CAMPOS = ['accion', 'tipo', 'motivo', 'evento', 'opcion', 'codigo_grupo', 'encuesta_id', 'agregado', 'descifrado'];
let total = 0, malos = 0;
for (const [nombre, entrada, , c] of casos.casos) {
  const cfg = Object.assign({}, casos.cfg, c || {});
  const a = E.clasificar(entrada, cfg);
  const limpio = await preparar(entrada, { grupos: leerGrupos((cfg.grupos || []).join(',')), sal: 'sal-relay-prueba' });
  const b = E.clasificar(limpio, cfg);
  total++;
  const dif = CAMPOS.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  if (dif.length) { malos++; console.log('✗', nombre, dif.map((k) => k + ': ' + JSON.stringify(a[k]) + ' → ' + JSON.stringify(b[k])).join(' · ')); }
  if (a.autor && b.autor && /\d{7,}/.test(b.autor.split('@')[0]) ) { malos++; console.log('✗', nombre, 'el autor sigue con número'); }
}
console.log(malos ? `✗ ${malos} de ${total} casos cambian` : `✓ ${total} casos de entrada.js: E15-00 decide igual con el relay (sin números)`);
process.exit(malos ? 1 : 0);
