// node n8n/relay/filtro/prueba-cruce.mjs · el filtro nunca descarta algo que E15-00 (entrada.js) procesaría.
// Usa los mismos casos ficticios de n8n/motor/prueba-entrada.js (n = 0).
import { createRequire } from 'node:module'; import { decidir } from './filtro.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'motor');
const E = require(path.join(dir, 'entrada.js'));
// Toma los casos de prueba-entrada.js sin ejecutar sus aserciones: se evalúa el archivo hasta «const casos = [...]»
const src = fs.readFileSync(path.join(dir, 'prueba-entrada.js'), 'utf8');
const corte = src.indexOf('\nfor (') > 0 ? src.indexOf('\nfor (') : src.indexOf('\nlet ');
const casos = new Function('require', src.slice(0, corte).replace("const E = require('./entrada.js');", '') + '\nreturn { casos, cfg };')(require);
let total = 0, malos = 0, pasan = 0;
for (const [nombre, entrada, , c] of casos.casos) {
  const cfg = Object.assign({}, casos.cfg, c || {});
  const r = E.clasificar(entrada, cfg); const f = decidir(entrada, cfg.grupos);
  total++; if (f === 'pasa') pasan++;
  if (r.accion !== 'ignorar' && f !== 'pasa') { malos++; console.log('✗', nombre, '→ E15-00:', r.accion, '· filtro:', f); }
}
console.log(malos ? `✗ ${malos} casos que E15-00 procesa y el filtro bota` : `✓ ${total} casos de entrada.js: nada que E15-00 procese se descarta (${pasan} pasan, ${total - pasan} se descartan)`);
process.exit(malos ? 1 : 0);
