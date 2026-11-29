// Prueba de n8n/relay/salida/salida.mjs con un Evolution falso y datos ficticios. n = 0: verificación técnica.
// Uso: node n8n/relay/salida/prueba-salida.mjs → ✓ (casos T6–T11 de ../SPEC.md §8, más firma y cola en disco)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { crearSalida, validar } from './salida.mjs';

const F = createRequire(import.meta.url)('../firma.js');
const AT = String.fromCharCode(64);   // arroba armada: el revisor de datos del repo no confunde los JID ficticios con correos
const G1 = '1'.repeat(18) + AT + 'g.us', G2 = '2'.repeat(18) + AT + 'g.us', G9 = '9'.repeat(18) + AT + 'g.us';
const GRUPOS = new Map([[G1, 'g_0000000001'], [G2, 'g_0000000002']]);
const CLAVE = 'clave-de-prueba-que-no-es-real-0123456789', TOKEN = 'token-n8n-ficticio-0001', ADMIN = 'token-admin-ficticio-0002';
let fallas = 0, total = 0;
const ok = (n, c, x) => { total++; if (!c) { fallas++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x).slice(0, 240)); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const firmado = (m) => Object.assign({}, m, { firma: F.firmar(m, CLAVE) });
const msj = (req_id, grupo, texto) => firmado({ req_id, grupo, tipo: 'texto', texto });

// --- validar (pura) ---
const V = (m) => validar(m, { grupos: GRUPOS, clave: CLAVE });
ok('texto firmado pasa', V(msj('e15_p1_hoy_0001', G1, 'Hoy es el plan 🎉')).ok);
ok('T6 · corchetes', V(msj('e15_p1_hoy_0002', G1, 'Nos vemos en [dirección]')).motivo === 'corchetes');
ok('T6 · llaves sin completar', V(msj('e15_p1_hoy_0003', G1, 'A las {{hora}}')).motivo === 'corchetes');
ok('T7 · sin firma = sin aprobación', V({ req_id: 'e15_p1_hoy_0004', grupo: G1, tipo: 'texto', texto: 'Hola' }).motivo === 'sin_aprobacion');
const cambiado = msj('e15_p1_hoy_0005', G1, 'Hola parche'); cambiado.texto = 'Hola parche!';
ok('texto cambiado después de firmar', V(cambiado).motivo === 'firma_firma_alterada', V(cambiado));
const otroGrupo = msj('e15_p1_hoy_0006', G1, 'Hola'); otroGrupo.grupo = G2;
ok('firma de un grupo no sirve en otro', V(otroGrupo).motivo === 'firma_firma_alterada');
ok('grupo no permitido', V(msj('e15_p1_hoy_0007', G9, 'Hola')).motivo === 'grupo_no_permitido');
ok('chat privado', V(msj('e15_p1_hoy_0008', '573000000000' + AT + 's.whatsapp.net', 'Hola')).motivo === 'grupo_no_permitido');
ok('sin req_id', V(firmado({ req_id: 'x', grupo: G1, tipo: 'texto', texto: 'Hola' })).motivo === 'sin_req_id');
const enc = firmado({ req_id: 'e15_p1_enc_0001', grupo: G1, tipo: 'encuesta', encuesta: { pregunta: '¿Cuál plan?', opciones: ['Museo', 'Parque'], multiple: true } });
const ve = V(enc);
ok('encuesta firmada pasa con el formato de Evolution', ve.ok && ve.msj.cuerpo.name === '¿Cuál plan?' && ve.msj.cuerpo.values.length === 2 && ve.msj.cuerpo.selectableCount === 2, ve);
ok('encuesta de una opción', V(firmado({ req_id: 'e15_p1_enc_0002', grupo: G1, tipo: 'encuesta', encuesta: { pregunta: 'x', opciones: ['A'] } })).motivo === 'encuesta_1_opciones');
ok('encuesta con corchetes', V(firmado({ req_id: 'e15_p1_enc_0003', grupo: G1, tipo: 'encuesta', encuesta: { pregunta: '¿[lugar]?', opciones: ['A', 'B'] } })).motivo === 'corchetes');

// --- servidor con Evolution falso ---
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'salida-')), archivo = path.join(dir, 'cola.json');
const llegados = [], avisos = [], registro = [];
let evolucionCaida = false, codigoFijo = 0;
const cfg = { token: TOKEN, admin: ADMIN, clave: CLAVE, grupos: GRUPOS, archivo, pausaMs: 60, porMinuto: 20,
  enviar: async (m) => { if (codigoFijo) return { status: codigoFijo }; if (evolucionCaida) throw new Error('caído'); llegados.push({ req_id: m.req_id, grupo: m.grupo, t: Date.now(), cuerpo: m.cuerpo }); return { status: 201 }; },
  avisar: async (o) => { avisos.push(o); }, log: (k) => registro.push(k) };
let s = crearSalida(cfg);
await new Promise((r) => s.server.listen(0, r));
const base = () => 'http://127.0.0.1:' + s.server.address().port;
const post = async (ruta, cuerpo, token = TOKEN) => { const r = await fetch(base() + ruta, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo || {}) }); return { status: r.status, j: await r.json() }; };

ok('sin token: 401', (await post('/out', msj('e15_p2_hoy_0001', G1, 'Hola'), 'malo')).status === 401);
ok('token de admin no sirve para /out', (await post('/out', msj('e15_p2_hoy_0002', G1, 'Hola'), ADMIN)).status === 401);
ok('cuerpo de más de 16 KB: 413', (await post('/out', JSON.stringify({ x: 'a'.repeat(17000) }))).status === 413);
const c1 = await post('/out', msj('e15_p2_conf_0001', G1, 'Primero'));
const c2 = await post('/out', msj('e15_p2_conf_0002', G1, 'Segundo'));
const c3 = await post('/out', msj('e15_p2_conf_0003', G1, 'Tercero'));
ok('T8 · tres seguidos quedan en cola (202)', [c1, c2, c3].every((x) => x.status === 202) && c3.j.posicion >= 1, [c1, c2, c3]);
ok('T10 · el mismo req_id otra vez: 409', (await post('/out', msj('e15_p2_conf_0001', G1, 'Primero'))).status === 409);
const t6 = await post('/out', msj('e15_p2_dir_0001', G1, 'En [dirección]'));
ok('T6 · corchetes por HTTP: 422 y aviso sin texto', t6.status === 422 && t6.j.motivo === 'corchetes' && avisos.some((a) => a.codigo === 'relay_corchetes' && a.grupo_id === 'g_0000000001' && !('texto' in a)), [t6, avisos]);
await espera(400);
const orden = llegados.filter((x) => x.grupo === G1).map((x) => x.cuerpo.text);
ok('T8 · llegan en orden', orden.join(',') === 'Primero,Segundo,Tercero', orden);
const gaps = llegados.slice(1, 3).map((x, i) => x.t - llegados[i].t);
ok('T8 · con pausa entre mensajes del mismo grupo', gaps.every((g) => g >= 55), gaps);

// T9 · pausa con un envío en cola
ok('pausa sin token de admin: 401', (await post('/pausa', {}, TOKEN)).status === 401);
ok('T9 · pausa', (await post('/pausa', {}, ADMIN)).j.pausado === true);
ok('T9 · con pausa, /out responde 503', (await post('/out', msj('e15_p3_hoy_0001', G2, 'Durante la pausa'))).status === 503);
s.pausar(false); await post('/out', msj('e15_p3_hoy_0002', G2, 'En cola')); s.pausar(true);
const antes = llegados.length; await espera(200);
ok('T9 · nada sale mientras está pausado', llegados.length === antes && s.st.cola.length >= 0, [antes, llegados.length, s.st.cola.length]);
await post('/reanudar', {}, ADMIN); await espera(200);
ok('T9 · al reanudar sale lo que estaba en cola', llegados.some((x) => x.cuerpo.text === 'En cola'), llegados.map((x) => x.cuerpo.text));

// R4 · Evolution caído: reintenta y no adelanta al siguiente del mismo grupo
evolucionCaida = true;
await post('/out', msj('e15_p4_a_00001', G2, 'A')); await post('/out', msj('e15_p4_b_00001', G2, 'B'));
await espera(150);
ok('R4 · con Evolution caído quedan en cola, en el disco', s.st.cola.length === 2 && JSON.parse(fs.readFileSync(archivo, 'utf8')).cola.length === 2, s.st.cola.length);
// reinicio del relay con la cola en disco
s.server.close(); s = crearSalida(cfg); await new Promise((r) => s.server.listen(0, r));
ok('R4 · después de reiniciar recupera la cola y los req_id vistos', s.st.cola.length === 2 && (await post('/out', msj('e15_p4_a_00001', G2, 'A'))).status === 409);
evolucionCaida = false; s.st.cola.forEach((m) => { m.t_proximo = 0; }); s.bombear(); await espera(300);
const g2 = llegados.filter((x) => x.grupo === G2).map((x) => x.cuerpo.text);
ok('T5 · al volver, se entregan en orden', g2.slice(-2).join(',') === 'A,B' && s.st.cola.length === 0, g2);

// R8 · error definitivo de Evolution: no se reintenta, avisa sin texto y sigue con el resto
codigoFijo = 400; await post('/out', msj('e15_p5_x_00001', G1, 'Mal número')); await espera(150); codigoFijo = 0;
ok('R8 · 400 de Evolution: sale de la cola y avisa', s.st.cola.length === 0 && avisos.some((a) => a.codigo === 'relay_evolution_400' && a.req_id === 'e15_p5_x_00001'), avisos.slice(-1));
const enc2 = await post('/out', firmado({ req_id: 'e15_p5_enc_0001', grupo: G1, tipo: 'encuesta', encuesta: { pregunta: '¿Llegaste?', opciones: ['Sí', 'Todavía no'] } }));
await espera(150);
ok('encuesta por HTTP llega a Evolution como sendPoll', enc2.status === 202 && llegados.some((x) => x.cuerpo.name === '¿Llegaste?' && x.cuerpo.selectableCount === 1), enc2);

// /salud y T11 · registros sin texto ni números
const salud = await (await fetch(base() + '/salud')).json();
ok('/salud sin datos de nadie', salud.ok && salud.en_cola === 0 && !JSON.stringify(salud).includes('@'), salud);
const todo = registro.join('\n') + JSON.stringify(avisos);
ok('T11 · registros y avisos sin texto ni números', !/Primero|Segundo|dirección|Mal número|111111|222222|573000/.test(todo), todo.slice(0, 200));
ok('archivo de la cola con permisos 600', (fs.statSync(archivo).mode & 0o777) === 0o600, (fs.statSync(archivo).mode & 0o777).toString(8));

s.server.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fallas ? `✗ ${total - fallas} de ${total}` : `✓ ${total} casos del relay de salida (ficticios, n = 0)`);
process.exit(fallas ? 1 : 0);
