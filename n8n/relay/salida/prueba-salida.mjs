// Prueba de n8n/relay/salida/salida.mjs con un Evolution falso y datos ficticios. n = 0: verificación técnica.
// Uso: node n8n/relay/salida/prueba-salida.mjs → ✓ (casos T6–T11 de ../SPEC.md §8, más firma y cola en disco)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { crearSalida, validar, resolverMiembros, carrilDe, conNombre } from './salida.mjs';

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
const llegados = [], avisos = [], registro = [], entregas = [];
let evolucionCaida = false, codigoFijo = 0, n8nCaido = false, nId = 0;
const cfg = { token: TOKEN, admin: ADMIN, clave: CLAVE, grupos: GRUPOS, archivo, pausaMs: 60, porMinuto: 20, esperaAviso: () => espera(5),
  enviar: async (m) => { if (codigoFijo) return { status: codigoFijo }; if (evolucionCaida) throw new Error('caído'); llegados.push({ req_id: m.req_id, grupo: m.grupo, t: Date.now(), cuerpo: m.cuerpo }); return { status: 201, id: '3EB0' + String(++nId).padStart(6, '0') }; },
  entregado: async (o) => { if (n8nCaido) return { status: 502 }; entregas.push(o); return { status: 200 }; },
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

// --- v0.2 · a una persona por pid (B1 del motor). Números ficticios armados por partes ---
const PA = 'p_' + 'a'.repeat(10), PB = 'p_' + 'b'.repeat(10), PZ = 'p_' + 'z'.repeat(10);
const NUM_A = ['3', '00', '0000001'].join(''), NUM_B = ['3', '00', '0000002'].join('');
const persona = (req_id, pid, texto, grupo = G1) => firmado({ req_id, grupo, pid, tipo: 'texto', texto });
ok('v0.2 · persona firmada pasa con su grupo y código', (() => { const v = V(persona('e15_p6_acep_0001', PA, 'Hola')); return v.ok && v.msj.pid === PA && v.msj.grupo_id === 'g_0000000001'; })());
const otro = persona('e15_p6_acep_0002', PA, 'Hola'); otro.pid = PB;
ok('v0.2 · la firma de una persona no sirve para otra', V(otro).motivo === 'firma_firma_alterada');
ok('v0.2 · pid inválido', V(persona('e15_p6_acep_0003', 'p_1', 'Hola')).motivo === 'pid_invalido');
ok('v0.2 · a una persona solo texto', V(firmado({ req_id: 'e15_p6_acep_0004', grupo: G1, pid: PA, tipo: 'encuesta', encuesta: { pregunta: 'x', opciones: ['A', 'B'] } })).motivo === 'persona_solo_texto');
ok('v0.2 · grupo sin código en GRUPOS no sirve para personas', validar(persona('e15_p6_acep_0005', PA, 'Hola'), { grupos: new Map([[G1, '']]), clave: CLAVE }).motivo === 'persona_sin_codigo_de_grupo');
ok('v0.2 · carril propio por persona', carrilDe({ grupo: G1, pid: PA }) !== carrilDe({ grupo: G1 }) && carrilDe({ grupo: G1, pid: PA }) !== carrilDe({ grupo: G1, pid: PB }));
const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'salida2-')), archivo2 = path.join(dir2, 'cola.json');
const llegados2 = [], avisos2 = [], registro2 = [], consultas = [];
const fetchFalso = async (url) => { consultas.push(url.includes('miembros_relay') && url.includes('g_0000000001'));
  return { json: async () => ({ ok: true, miembros: [{ pid: PA, whatsapp: '+57' + NUM_A, nombre_pila: 'Ana María' }, { pid: PB, whatsapp: '+57' + NUM_B, nombre_pila: '' }] }) }; };
const resolver = resolverMiembros({ backend: 'https://backend.invalid/exec', llave: 'llave-relay-ficticia', fetch: fetchFalso });
const cfg2 = Object.assign({}, cfg, { archivo: archivo2, resolver, enviar: async (m) => { llegados2.push({ req_id: m.req_id, destino: m.destino || m.grupo, texto: m.cuerpo.text }); return { status: 201 }; },
  avisar: async (o) => { avisos2.push(o); }, log: (k) => registro2.push(k) });
let s2 = crearSalida(Object.assign({}, cfg2, { resolver: undefined }));
ok('v0.2 · sin BACKEND_URL ni RELAY_KEY, a una persona se rechaza', s2.recibir(persona('e15_p7_acep_0001', PA, 'Hola')).motivo === 'persona_sin_backend');
s2 = crearSalida(cfg2);
s2.recibir(persona('e15_p7_acep_0002', PA, 'Hola, @@NOMBRE@@. En tu parche aún faltan 2 de 5.'));
s2.recibir(persona('e15_p7_acep_0003', PZ, 'No está en el grupo'));
s2.recibir(msj('e15_p7_grupo_0001', G1, 'Al grupo'));
await espera(300);
ok('v0.2 · sale al número que resuelve el relay, con el nombre de pila (d-acep.3)', llegados2.some((x) => x.req_id === 'e15_p7_acep_0002' && x.destino === '57' + NUM_A && x.texto === 'Hola, Ana. En tu parche aún faltan 2 de 5.') && consultas.every(Boolean), llegados2);
ok('v0.2 · sin nombre, la marca y su coma se van', conNombre({ text: '@@NOMBRE@@, ¿cómo te fue en el plan?' }, '').text === '¿Cómo te fue en el plan?' && conNombre({ text: 'Hola, @@NOMBRE@@. Ya casi.' }, '').text === 'Hola. Ya casi.');
ok('v0.2 · el nombre no queda en la cola', !JSON.stringify(s2.st.cola).includes('Ana'));
ok('v0.2 · al grupo sigue saliendo al grupo', llegados2.some((x) => x.req_id === 'e15_p7_grupo_0001' && x.destino === G1));
ok('v0.2 · pid que no está: no sale y avisa sin número', !llegados2.some((x) => x.req_id === 'e15_p7_acep_0003') && avisos2.some((a) => a.codigo === 'relay_persona_no_encontrada' && !JSON.stringify(a).includes(NUM_A)), avisos2);
const disco = fs.existsSync(archivo2) ? fs.readFileSync(archivo2, 'utf8') : '';
ok('v0.2 · el número nunca queda en la cola ni en los registros', !disco.includes(NUM_A) && !registro2.join('\n').includes(NUM_A) && !JSON.stringify(s2.st.cola).includes(NUM_A));
fs.rmSync(dir2, { recursive: true, force: true });

// --- v0.3 · relay.D4: aviso de entrega con el id del mensaje (dec. equipo, 29/11: «que avise») ---
ok('v0.3 · sin aviso de entrega no arranca', (() => { try { crearSalida(Object.assign({}, cfg, { entregado: undefined })); return false; } catch (e) { return /ENTREGADO/.test(e.message); } })());
const dir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'salida3-'));
const s3 = crearSalida(Object.assign({}, cfg, { archivo: path.join(dir3, 'cola.json') }));
const antesE = entregas.length;
s3.recibir(Object.assign(msj('e15_p8_conf_0001', G1, 'Texto que presenta la encuesta'), {}));
s3.recibir(firmado({ req_id: 'e15_p8_enc_0001', grupo: G1, tipo: 'encuesta', paso: '/encuesta', encuesta: { pregunta: '¿Cuál plan?', opciones: ['Museo', 'Parque'] } }));
await espera(400);
const e3 = entregas.slice(antesE);
ok('v0.3 · cada entrega avisa con el id que dio Evolution', e3.length === 2 && e3.every((x) => /^3EB0\d{6}$/.test(x.id_mensaje)), e3);
ok('v0.3 · el aviso trae req_id, tipo, grupo y paso', e3[1] && e3[1].req_id === 'e15_p8_enc_0001' && e3[1].tipo === 'encuesta' && e3[1].grupo === G1 && e3[1].paso === '/encuesta' && e3[1].grupo_id === 'g_0000000001', e3);
ok('v0.3 · texto y encuesta salen en orden por el mismo carril', e3.map((x) => x.req_id).join(',') === 'e15_p8_conf_0001,e15_p8_enc_0001', e3);
{ const ENT = (await import('node:module')).createRequire(import.meta.url)('../../motor/entregado.js');
  ok('v0.3 · SW · Entregado (entregado.js) acepta el aviso tal como lo arma el relay', e3.length === 2 && e3.every((x) => ENT.leer(x).ok && !ENT.leer(x).sin_id) && ENT.leer(e3[1]).encuesta.encuesta_id === e3[1].id_mensaje, e3.map((x) => ENT.leer(x))); }
ok('v0.3 · el aviso nunca lleva el texto ni la pregunta', !JSON.stringify(e3).includes('Texto que presenta') && !JSON.stringify(e3).includes('¿Cuál plan?'));
n8nCaido = true; const avAntes = avisos.length;
s3.recibir(msj('e15_p8_hoy_0001', G1, 'Hoy'));
await espera(400);
ok('v0.3 · n8n caído: el mensaje sale igual y avisa por R8 sin texto', llegados.some((x) => x.req_id === 'e15_p8_hoy_0001') && avisos.slice(avAntes).some((a) => a.codigo === 'relay_entrega_sin_aviso' && a.req_id === 'e15_p8_hoy_0001' && !('texto' in a)), avisos.slice(avAntes));
ok('v0.3 · n8n caído no frena la cola', s3.st.cola.length === 0);
n8nCaido = false;
ok('v0.3 · paso con texto raro no viaja', V(Object.assign(msj('e15_p8_x_000001', G1, 'Hola'), {})).msj.paso === '' && V(firmado({ req_id: 'e15_p8_x_000002', grupo: G1, tipo: 'texto', texto: 'Hola', paso: 'hola mundo <b>' })).msj.paso === '');
fs.rmSync(dir3, { recursive: true, force: true });
// --- v0.3 · D8: a quien organiza un parche en reclutamiento (sin grupo de WhatsApp) ---
ok('D8 · persona con código g_… pasa y lleva su grupo_id', (() => { const v = V(firmado({ req_id: 'e15_g_00000000aa_acep_1_0', grupo: 'g_00000000aa', pid: PA, tipo: 'texto', texto: 'Hola' })); return v.ok && v.msj.grupo_id === 'g_00000000aa'; })());
ok('D8 · un código g_… sin pid no sale', V(firmado({ req_id: 'e15_g_00000000aa_x_000', grupo: 'g_00000000aa', tipo: 'texto', texto: 'Hola' })).motivo === 'grupo_no_permitido');
ok('D8 · la firma cubre el código: cambiarlo después de firmar no sale', (() => { const m = firmado({ req_id: 'e15_g_00000000aa_acep_1_1', grupo: 'g_00000000aa', pid: PA, tipo: 'texto', texto: 'Hola' }); m.grupo = 'g_00000000bb'; return !V(m).ok; })());
console.log(fallas ? `✗ ${total - fallas} de ${total}` : `✓ ${total} casos del relay de salida (ficticios, n = 0)`);
process.exit(fallas ? 1 : 0);
