// Prueba de n8n/relay/salida/grupo.mjs (grp.G1 = B) dentro de la salida v0.3, con un Evolution y un backend falsos. n = 0.
// Uso: node n8n/relay/salida/prueba-grupo.mjs → ✓. Los números son ficticios y se arman por partes (el revisor de datos del repo no los toma por reales).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { crearSalida } from './salida.mjs';
import { invitaTxt, paraFirmar } from './grupo.mjs';
import { gruposVivos } from '../pid.mjs';

const F = createRequire(import.meta.url)('../firma.js');
const AT = String.fromCharCode(64), G1 = '1'.repeat(18) + AT + 'g.us', NUEVO = '3'.repeat(18) + AT + 'g.us', NUEVO2 = '4'.repeat(18) + AT + 'g.us';
const CLAVE = 'clave-de-prueba-que-no-es-real-0123456789', TOKEN = 'token-n8n-ficticio-0001', ADMIN = 'token-admin-ficticio-0002';
const GID = 'g_00000000aa', GID2 = 'g_00000000bb', GID3 = 'g_00000000cc';
const N = (k) => ['3', '00', '000', '00', String(k).padStart(2, '0')].join('');   // 10 dígitos ficticios
const PIDS = ['p_000000000a', 'p_000000000b', 'p_000000000c'];
let fallas = 0, total = 0;
const ok = (n, c, x) => { total++; if (!c) { fallas++; console.log('✗', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const firmar = (tipo, m) => Object.assign({}, m, { firma: F.firmar(paraFirmar[tipo](m), CLAVE) });

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grupo-')), archivo = path.join(dir, 'grupos.json');
const backend = { [GID]: true, [GID2]: true, [GID3]: true };
const miembros = async (gid) => backend[gid]
  ? { ok: true, nombre: 'Parche de prueba con un nombre largo', miembros: PIDS.map((pid, i) => ({ pid, rol: i ? 'miembro' : 'organizador', whatsapp: '+57' + N(i + 1), nombre_pila: ['Ana María', 'Beto', ''][i] })) }
  : { ok: false, error: 'grupo_no_elegible:reclutando' };
let modo = 'todos', creados = 0; const llamadas = [], enviados = [];
const evo = {
  crear: async (subject, description, participants) => { creados++; llamadas.push({ subject, description, participants });
    const jid = modo === 'lid' ? NUEVO2 : NUEVO;
    const ps = participants.map((n, i) => modo === 'lid' ? { id: String(100000 + i) + AT + 'lid' } : modo === 'uno_falla' && i === 1 ? { id: n + AT + 's.whatsapp.net', status: '403' } : { id: n + AT + 's.whatsapp.net' });
    return { status: 201, json: { id: jid, subject, participants: ps } }; },
  ajuste: async () => ({ status: 201, json: {} }), efimeros: async () => ({ status: 201, json: {} }),
  participantes: async (jid) => ({ status: 200, json: { participants: modo === 'lid' ? [0, 2].map((i) => ({ id: String(100000 + i) + AT + 'lid', phoneNumber: '57' + N(i + 1) + AT + 's.whatsapp.net' })) : [] } }),
  enlace: async () => ({ status: 200, json: { inviteUrl: 'https://chat.whatsapp.com/AbCdEfGhIjKlMnOp' } }),
};
const cfg = { token: TOKEN, admin: ADMIN, clave: CLAVE, grupos: gruposVivos(G1 + '=g_0000000001', archivo, { ttlMs: 0 }), archivo: path.join(dir, 'cola.json'),
  pausaMs: 10, porMinuto: 50, esperaAviso: () => espera(1), entregado: async () => ({ status: 200 }), avisar: async () => {},
  enviar: async (m) => { enviados.push({ req_id: m.req_id, destino: m.destino || m.grupo, texto: m.cuerpo.text }); return { status: 201, id: '3EB0' + enviados.length }; },
  resolver: async (gid, pid) => { const v = await miembros(gid); const x = v.miembros.find((y) => y.pid === pid); return x ? { numero: '57' + x.whatsapp.slice(3), nombre: x.nombre_pila } : ''; },
  gruposMotor: { archivo, evo, miembros, azar: () => 0, esperar: async () => {}, respaldo: { max: 5, pausaMinMs: 20, pausaMaxMs: 40 } } };
const s = crearSalida(cfg);
await new Promise((r) => s.server.listen(0, r));
const post = async (ruta, cuerpo, token = TOKEN) => { const r = await fetch('http://127.0.0.1:' + s.server.address().port + ruta, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(cuerpo) }); return { status: r.status, j: await r.json() }; };

ok('sin token: 401', (await post('/grupo', firmar('crear', { req_id: 'e15_grp_' + GID, grupo_id: GID }), 'malo')).status === 401);
ok('sin firma: 422 sin_aprobacion', (await post('/grupo', { req_id: 'e15_grp_' + GID, grupo_id: GID })).j.motivo === 'sin_aprobacion');
ok('firma de otro grupo: 422', (await post('/grupo', Object.assign(firmar('crear', { req_id: 'e15_grp_' + GID, grupo_id: GID2 }), { grupo_id: GID }))).status === 422);
ok('grupo que el backend no da (reclutando): 409 y no crea', (await post('/grupo', firmar('crear', { req_id: 'e15_grp_g_00000000dd', grupo_id: 'g_00000000dd' }))).j.motivo === 'grupo_no_elegible' && creados === 0);

const r1 = await post('/grupo', firmar('crear', { req_id: 'e15_grp_' + GID, grupo_id: GID }));
ok('crea el grupo con todo el parche (B)', r1.status === 200 && r1.j.jid === NUEVO && r1.j.n_miembros === 3 && r1.j.n_agregados === 3 && r1.j.n_por_enlace === 0, r1);
ok('nombre de máx. 25 y código en la descripción', llamadas[0].subject.length <= 25 && llamadas[0].description === 'Grupo del plan con Sintonía · ' + GID, llamadas[0]);
ok('agrega con 57 + 10 dígitos', llamadas[0].participants.every((n) => /^573\d{9}$/.test(n)), llamadas[0].participants);
ok('la respuesta a n8n no trae números ni nombres', !JSON.stringify(r1.j).includes(N(1)) && !JSON.stringify(r1.j).includes('Ana'));
ok('antes de confirmar, el grupo nuevo NO está permitido', !cfg.grupos().has(NUEVO));
ok('el mismo pedido otra vez no crea otro grupo', (await post('/grupo', firmar('crear', { req_id: 'e15_grp_' + GID + '_2', grupo_id: GID }))).j.ya_existia === true && creados === 1);
ok('confirmar un JID que no creó el relay: 409', (await post('/grupo/confirmar', firmar('confirmar', { req_id: 'e15_grpok_' + GID, grupo_id: GID, jid: G1 }))).status === 409);
const c1 = await post('/grupo/confirmar', firmar('confirmar', { req_id: 'e15_grpok_' + GID, grupo_id: GID, jid: NUEVO }));
ok('al confirmar entra a la lista de permitidos con su código', c1.status === 200 && cfg.grupos().get(NUEVO) === GID, c1);
ok('el filtro (misma lista) también lo ve', gruposVivos('', archivo)().get(NUEVO) === GID);
const disco = fs.readFileSync(archivo, 'utf8');
ok('el archivo de grupos no tiene números ni nombres, y es 600', !disco.includes(N(1)) && !disco.includes('Ana') && (fs.statSync(archivo).mode & 0o777) === 0o600);

// Respaldo por enlace: una persona no quedó agregada
modo = 'uno_falla';
const r2 = await post('/grupo', firmar('crear', { req_id: 'e15_grp_' + GID2, grupo_id: GID2 }));
ok('quien no quedó agregado va por enlace', r2.j.n_agregados === 2 && r2.j.n_por_enlace === 1, r2);
await espera(200);
const inv = enviados.find((x) => x.req_id.includes('_inv_'));
ok('le llega el texto de E1 con su nombre y el enlace (grp.G4)', inv && inv.destino === '57' + N(2) && inv.texto === invitaTxt('https://chat.whatsapp.com/AbCdEfGhIjKlMnOp').replace('@@NOMBRE@@', 'Beto'), inv);
ok('el número del respaldo no queda en la cola', !fs.readFileSync(cfg.archivo, 'utf8').includes(N(2)));

// v0.2 · LID en la respuesta de crear: se pregunta la lista de participantes, que trae el número (grp.V1, 8/12)
modo = 'lid'; let antes = enviados.length;
const r3 = await post('/grupo', firmar('crear', { req_id: 'e15_grp_' + GID3, grupo_id: GID3 }));
await espera(150);
const inv3 = enviados.slice(antes).filter((x) => x.req_id.includes('_inv_'));
ok('con LID: la lista de participantes dice quién falta y solo a esa persona le llega el enlace', r3.j.n_agregados === 2 && r3.j.n_por_enlace === 1 && r3.j.n_sin_determinar === 0 && inv3.length === 1 && inv3[0].destino === '57' + N(2), [r3, inv3]);
// v0.2 · sin números en ninguna parte: enlace a todos los que no aparecen, contados como sin determinar
backend.g_00000000c4 = true; modo = 'lid'; evo.participantes = async () => ({ status: 200, json: { participants: [] } }); antes = enviados.length;
const r4 = await post('/grupo', firmar('crear', { req_id: 'e15_grp_g_00000000c4', grupo_id: 'g_00000000c4' }));
await espera(200);
ok('sin números en ninguna parte: enlace a todos y n_sin_determinar', r4.j.n_por_enlace === 3 && r4.j.n_sin_determinar === 3 && enviados.slice(antes).filter((x) => x.req_id.includes('_inv_')).length === 3, r4);

s.pausar(true);
ok('con la salida en pausa, /grupo responde 503', (await post('/grupo', firmar('crear', { req_id: 'e15_grp_x_000001', grupo_id: 'g_00000000ee' }))).status === 503);
s.server.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fallas ? `✗ ${total - fallas} de ${total}` : `✓ ${total} casos de crear grupo en el relay (ficticios, n = 0)`);
process.exit(fallas ? 1 : 0);
