// Uso: node n8n/qa/simular-continuidad.js (desde la raíz del repo). Sin red, datos ficticios, n = 0.
// Corre los nodos Code generados de W2, W4 y W5 v2 (tal como quedan en n8n) con un $ de mentira.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../flujos/');
const carga = (f) => Object.fromEntries(JSON.parse(fs.readFileSync(R + f, 'utf8')).nodes.map((n) => [n.name, n]));
function run(N, nombre, out, input) {
  const $ = (n) => ({ first: () => (out[n] || [])[0], all: () => out[n] || [], get item() { return (out[n] || [])[0]; } });   // .item: modo por ítem (29/11)
  const r = new Function('$', '$input', '$json', N[nombre].parameters.jsCode)($, { all: () => input, first: () => input[0], item: input[0] }, (input[0] || {}).json);
  return Array.isArray(r) ? r : [r];   // los nodos «por ítem» devuelven un solo { json }
}
let malos = 0, n = 0; const ok = (c, m) => { n++; if (!c) { malos++; console.log('✗', m); } };
const hora = (s) => new Date(s + '-05:00').toISOString();
const OPS = [{ titulo: 'Tapas en Granada', presupuesto_aprox: '$50.000', paradas: [{ nombre: 'La Pérgola', zona: 'Granada' }] }];
const AHORA = Date.now(), iso = (ms) => new Date(ms).toISOString();
const txtCali = (ms) => { const d = new Date(ms - 5 * 36e5), p = (x) => String(x).padStart(2, '0');
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()); };

// W2: dos planes, uno toca y otro no: sale solo el que toca, y el código generado corre igual que el módulo
const W2 = carga('w2-recordatorio-de-voto.json');
const base2 = { Config: [{ json: { redactar: 'false', recordatorio_min: '120' } }], 'Leer encuestas': [{ json: {} }], 'Leer entrada': [{ json: {} }],
  'Planes por revisar': [{ json: { plan_id: 'p1', grupo_wa: 'G1', estado: 'votando', t_publicado: iso(AHORA - 3 * 36e5) } },
                         { json: { plan_id: 'p2', grupo_wa: 'G2', estado: 'votando', t_publicado: iso(AHORA - 30 * 6e4) } }] };
let d = run(W2, 'Decidir', base2, [{ json: { ok: true, estado: 'votando', n_invitados: 4, opciones: OPS } }, { json: { ok: true, estado: 'votando', n_invitados: 4, opciones: OPS } }]);
ok(d.length === 1 && d[0].json.plan_id === 'p1' && d[0].json.paso === '/recordatorio', 'W2 Decidir: solo el plan que toca');
let m = run(W2, 'Marcas a guardar', { 'Uno por plan': d, Decidir: d }, d);
ok(m[0].json.plan_id === 'p1' && m[0].json.recordatorio_enviado && Object.keys(m[0].json).length === 2, 'W2 Marcas: plan_id + recordatorio_enviado');
let e = run(W2, 'Mensaje a enviar', { 'Uno por plan': d, Decidir: d }, d);
ok(e[0].json.sale && e[0].json.texto.includes('¿Cuál les suena más?') && e[0].json.origen === 'plantilla' && e[0].json.grupo_wa === 'G1', 'W2 Mensaje: plantilla');
const dR = [{ json: Object.assign({}, d[0].json) }];
e = run(W2, 'Mensaje a enviar', { 'Uno por plan': dR, Decidir: dR }, [{ json: { texto: 'Texto del Redactor', origen: 'redactor', escalar: false } }]);
ok(e[0].json.sale && e[0].json.texto === 'Texto del Redactor' && e[0].json.origen === 'redactor', 'W2 Mensaje: texto del Redactor');
e = run(W2, 'Mensaje a enviar', { 'Uno por plan': dR, Decidir: dR }, [{ json: { texto: '', origen: 'plantilla', escalar: true, motivo_escalar: 'sensible' } }]);
ok(e[0].json.sale === false && e[0].json.codigo === 'redactar_sensible', 'W2 Mensaje: el Redactor escala → no sale');

// W4: checkpoint a la hora del encuentro
const W4 = carga('w4-dia-del-plan.json');
const enc = AHORA - 60e3;
d = run(W4, 'Decidir', { Config: [{ json: {} }], 'Leer encuestas': [{ json: {} }], 'Leer entrada': [{ json: {} }],
  'Planes por revisar': [{ json: { plan_id: 'p1', grupo_wa: 'G1', estado: 'confirmado', hora_encuentro: txtCali(enc), hoy_enviado: iso(AHORA - 6 * 36e5), t_confirmado: iso(AHORA - 3 * 864e5) } }] },
  [{ json: { ok: true, estado: 'cerrado', elegida: 0, n_invitados: 4, opciones: OPS } }]);
ok(d.length === 1 && d[0].json.paso === '/checkpoint' && JSON.parse(d[0].json.encuesta).ops.length === 3, 'W4 Decidir: /checkpoint con encuesta');

// W5: /en_casa 3 h después
const W5 = carga('w5-en-casa-y-pulso.json');
const enc5 = AHORA - 3 * 36e5 - 6e4, hEnc = new Date(enc5 - 5 * 36e5).getUTCHours();
d = run(W5, 'Decidir', { Config: [{ json: { retro_al_grupo: 'false' } }], 'Leer encuestas': [{ json: {} }], 'Leer entrada': [{ json: {} }],
  'Planes por revisar': [{ json: { plan_id: 'p1', grupo_wa: 'G1', estado: 'confirmado', hora_encuentro: txtCali(enc5) } }] },
  [{ json: { ok: true, estado: 'cerrado', elegida: 0, n_invitados: 4, opciones: OPS } }]);
if (hEnc < 20) ok(d.length === 1 && d[0].json.paso === '/en_casa', 'W5 Decidir: /en_casa');
else ok(d.length === 0, 'W5 Decidir: encuentro de noche, espera al otro día');

console.log(malos ? '✗ ' + malos + ' de ' + n : '✓ ' + n + ' casos (nodos Code generados)');
process.exitCode = malos ? 1 : 0;
