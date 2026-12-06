// Sintonía · relay de salida · pruebas B3 contra el contenedor real (6/12/2026; T6–T11 de ../SPEC.md §8). Sin jid ni claves en la salida.
// Uso en el servidor: docker run --rm --network <red> --env-file <salida/.env> -v <carpeta del relay>:/app:ro node:20-alpine node /app/pruebas/prueba-b3-servidor.js
// Manda 6 mensajes de prueba al grupo «Monitoria - Sintonía» y deja la salida en pausa.
const e = process.env, F = require(e.FIRMA_JS || '/app/firma.js'), S = e.SALIDA || 'http://sintonia-salida:8791';
const dorm = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (ruta, body, tok) => fetch(S + ruta, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : '{}' })
  .then(async (r) => [r.status, (await r.json().catch(() => ({}))).motivo || '']);
const salud = () => fetch(S + '/salud').then((r) => r.json());
const res = [];
const ok = (t, got, want) => { const b = want.includes(String(got)); res.push(t); console.log((b ? '✓ ' : '✗ ') + t + ' → ' + got + (b ? '' : ' (esperado ' + want.join(' o ') + ')')); };
(async () => {
  const gs = await fetch(`${e.EVOLUTION_URL}/group/fetchAllGroups/${e.INSTANCIA}?getParticipants=false`, { headers: { apikey: e.EVOLUTION_KEY } }).then((r) => r.json());
  const g = (Array.isArray(gs) ? gs : []).find((x) => x.subject === 'Monitoria - Sintonía');
  if (!g) return console.log('PARO: no encuentro el grupo «Monitoria - Sintonía»');
  const run = 'b3t' + Date.now().toString(36);
  const msj = (n, texto) => { const m = { req_id: run + '-' + n, grupo: g.id, tipo: 'texto', texto, paso: 'prueba_b3' }; m.firma = F.firmar(m, e.FIRMA_CLAVE); return m; };
  ok('reanudar', (await post('/reanudar', null, e.RELAY_ADMIN))[0], ['200']);
  ok('token malo → 401', (await post('/out', msj('x0', 'nada'), 'malo'))[0], ['401']);
  const sf = msj('x1', 'Prueba sin firma'); delete sf.firma;
  ok('T7 sin firma', (await post('/out', sf, e.RELAY_TOKEN)).join(' '), ['422 sin_aprobacion']);
  const al = msj('x2', 'Texto firmado'); al.texto = 'Texto cambiado después de firmar';
  ok('T7 firma alterada', (await post('/out', al, e.RELAY_TOKEN)).join(' '), ['422 firma_firma_alterada']);
  const otra = msj('x3', 'Firmado con otra clave'); otra.firma = F.firmar({ ...otra, firma: undefined }, 'x'.repeat(40));
  ok('T7 otra clave', (await post('/out', otra, e.RELAY_TOKEN)).join(' '), ['422 firma_firma_alterada']);
  ok('T6 corchetes', (await post('/out', msj('x4', 'Nos vemos en [dirección]'), e.RELAY_TOKEN)).join(' '), ['422 corchetes']);
  const a = msj('t10', '🧪 Prueba del relay (equipo) · T10: este mensaje sale una sola vez');
  ok('T10 primero', (await post('/out', a, e.RELAY_TOKEN)).join(' '), ['202 en_cola']);
  ok('T10 repetido', (await post('/out', a, e.RELAY_TOKEN)).join(' '), ['409 repetido']);
  for (const i of [1, 2, 3]) ok('T8 ' + i + '/3', (await post('/out', msj('t8-' + i, `Prueba del relay (equipo) · T8: ${i} de 3, en orden`), e.RELAY_TOKEN)).join(' '), ['202 en_cola']);
  for (let i = 0; i < 40 && (await salud()).en_cola > 0; i++) await dorm(1000);
  ok('T8 cola vacía después de enviar', (await salud()).en_cola, ['0']);
  const [p1, p2] = await Promise.all([1, 2].map((i) => post('/out', msj('t9-' + i, `Prueba del relay (equipo) · T9: ${i} de 2, el 2 sale después de reanudar`), e.RELAY_TOKEN)));
  ok('T9 pausa', (await post('/pausa', null, e.RELAY_ADMIN))[0], ['200']);
  ok('T9 encolar 1', p1.join(' '), ['202 en_cola']); ok('T9 encolar 2', p2.join(' '), ['202 en_cola']);
  ok('T9 /out en pausa', (await post('/out', msj('t9b', 'no debe entrar'), e.RELAY_TOKEN)).join(' '), ['503 pausado']);
  await dorm(8000);
  const enPausa = (await salud()).en_cola;
  ok('T9 sigue en cola tras 8 s de pausa', enPausa >= 1 ? 'sí' : 'no', ['sí']);
  ok('T9 reanudar', (await post('/reanudar', null, e.RELAY_ADMIN))[0], ['200']);
  for (let i = 0; i < 40 && (await salud()).en_cola > 0; i++) await dorm(1000);
  ok('T9 cola vacía al reanudar', (await salud()).en_cola, ['0']);
  ok('pausa final', (await post('/pausa', null, e.RELAY_ADMIN))[0], ['200']);
  const m = await fetch(S + '/metricas', { headers: { authorization: 'Bearer ' + e.RELAY_ADMIN } }).then((r) => r.json());
  console.log('métricas:', JSON.stringify(m.cuenta));
  console.log('salud:', JSON.stringify(await salud()));
})().catch((x) => console.log('error:', x.message));
