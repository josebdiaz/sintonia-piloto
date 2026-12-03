// Huella de los nodos Code de un flujo del repo (30/11/2026). Sin red: lee los JSON de n8n/flujos/.
// Dos huellas por nodo: `exacta` (sha-256 del jsCode tal cual) y `logica` (sin comentarios ni espacios).
// Uso: node n8n/qa/huella.js n8n/flujos/w3-cierre-y-salida.json [más.json…]
// Para comparar con n8n: en el editor, la misma función `logica` (abajo, NORM_SRC) se corre en la consola del navegador
// sobre cada nodo Code del borrador. Si `logica` coincide, el nodo hace lo mismo aunque cambien comentarios o formato.
// Ajustes de nodo (2/12/2026, pendiente 68): con `--ajustes` imprime en JSON, por flujo y nodo, los ajustes que n8n puede
// perder al publicar (AJUSTES, abajo), solo los que el repo pone. Se compara con lo que lee el navegador del store de la página.
// Uso: node n8n/qa/huella.js --ajustes n8n/flujos/*.json > ajustes-repo.json
// Límite: el filtro de comentarios no entiende expresiones regulares con comillas o `//` adentro; si dos huellas
// `logica` no coinciden, se mira la línea a mano antes de reimportar.
const fs = require('fs'), crypto = require('crypto');
function logica(s) {
  let o = '', i = 0, q = null;
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (q) { o += c; if (c === '\\') { o += n; i += 2; continue; } if (c === q) q = null; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; o += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++; i += 2; continue; }
    o += c; i++;
  }
  return o.replace(/\s+/g, '');
}
const AJUSTES = ['alwaysOutputData', 'executeOnce', 'onError', 'retryOnFail', 'maxTries', 'waitBetweenTries'];
function ajustes(n) { const o = {}; for (const k of AJUSTES) if (n[k] !== undefined) o[k] = n[k]; return o; }
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
if (require.main === module) {
  let archivos = process.argv.slice(2);
  const modoAjustes = archivos[0] === '--ajustes'; if (modoAjustes) archivos = archivos.slice(1);
  if (!archivos.length) { console.error('Uso: node n8n/qa/huella.js [--ajustes] <flujo.json> […]'); process.exit(1); }
  if (modoAjustes) {
    const r = {};
    for (const f of archivos) {
      const w = JSON.parse(fs.readFileSync(f, 'utf8')); const m = {};
      for (const n of w.nodes) { const a = ajustes(n); if (Object.keys(a).length) m[n.name] = a; }
      if (Object.keys(m).length) r[w.name] = m;
    }
    console.log(JSON.stringify(r, null, 1)); process.exit(0);
  }
  for (const f of archivos) {
    const w = JSON.parse(fs.readFileSync(f, 'utf8'));
    console.log('== ' + w.name);
    for (const n of w.nodes) if (n.type.endsWith('.code')) {
      const c = n.parameters.jsCode || '';
      console.log('  ' + n.name.padEnd(40) + ' exacta ' + sha(c) + ' · logica ' + sha(logica(c)));
    }
  }
}
module.exports = { logica, sha, ajustes, AJUSTES, NORM_SRC: logica.toString() };
