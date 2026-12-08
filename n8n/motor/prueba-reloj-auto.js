#!/usr/bin/env node
// Pruebas sin red de n8n/motor/reloj-auto.js (opción A de n8n/CAPACIDAD.md: el reloj se prende al crear un grupo y se apaga
// sin trabajo pendiente). Datos ficticios (n = 0, verificación técnica). Uso: node n8n/motor/prueba-reloj-auto.js
const assert = require('assert');
const R = require('./reloj-auto.js');

let ok = 0;
function caso(nombre, fn) {
  try { fn(); ok++; console.log('  ✓', nombre); }
  catch (e) { console.error('  ✗', nombre, '\n   ', e.message); process.exitCode = 1; }
}
const AHORA = Date.parse('2026-12-20T15:00:00Z');
const H = 3600e3;
const iso = (ms) => new Date(ms).toISOString();
const ON = { reloj_auto: 'true', recorrido_grupos: '', aceptacion: 'false' };
const decidir = (planes, grupos, cfg) => R.decidir({ planes, grupos: grupos || [], ahora: AHORA, cfg: Object.assign({}, ON, cfg || {}) });

console.log('reloj-auto.js · decidir');
caso('sin planes ni grupos recientes: se apaga', () => {
  const r = decidir([], []);
  assert.strictEqual(r.apagar, true); assert.strictEqual(r.motivo, 'sin_trabajo');
});
caso('con reloj_auto distinto de true nunca se apaga (lo de hoy)', () => {
  assert.strictEqual(decidir([], [], { reloj_auto: 'false' }).apagar, false);
  assert.strictEqual(R.decidir({ planes: [], grupos: [], ahora: AHORA, cfg: {} }).motivo, 'reloj_auto_apagado');
});
caso('un plan votando lo mantiene prendido', () => {
  const r = decidir([{ plan_id: 'pl_1', estado: 'votando' }]);
  assert.strictEqual(r.apagar, false); assert.strictEqual(r.motivo, 'planes_abiertos'); assert.strictEqual(r.abiertos, 1);
});
caso('plan cerrado sin /retro y con encuentro hace 10 h: prendido', () => {
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'cerrado', hora_encuentro: iso(AHORA - 10 * H) }]).apagar, false);
});
caso('plan cerrado con /retro enviado: terminó', () => {
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'cerrado', hora_encuentro: iso(AHORA - 10 * H), retro_enviado: iso(AHORA - H) }]).apagar, true);
});
caso('plan cerrado sin /retro, encuentro hace más de 48 h: ya no lo espera', () => {
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'cerrado', hora_encuentro: iso(AHORA - 49 * H) }]).apagar, true);
});
caso('v0.2 · plan «confirmado» (estado real de e15_planes) con /retro enviado: terminó', () => {
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'confirmado', hora_encuentro: iso(AHORA - 10 * H), retro_enviado: iso(AHORA - H) }]).apagar, true);
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'confirmado', hora_encuentro: iso(AHORA - 10 * H) }]).apagar, false);
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'confirmado', hora_encuentro: iso(AHORA - 49 * H) }]).apagar, true);
});
caso('plan cerrado sin hora: prendido una semana desde la confirmación', () => {
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'cerrado', t_confirmado: iso(AHORA - 3 * 24 * H) }]).apagar, false);
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'cerrado', t_confirmado: iso(AHORA - 8 * 24 * H) }]).apagar, true);
});
caso('plan caído no cuenta', () => {
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'caido' }]).apagar, true);
});
caso('estado desconocido o vacío: prendido (ante la duda, prendido)', () => {
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: '' }]).apagar, false);
  assert.strictEqual(decidir([{ plan_id: 'pl_1', estado: 'en_revision' }]).apagar, false);
});
caso('filas sin plan_id se ignoran', () => {
  assert.strictEqual(decidir([{ estado: 'votando' }]).apagar, true);
});
caso('grupo creado hace menos de 6 h: prendido aunque no haya plan todavía', () => {
  const r = decidir([], [{ grupo_id: 'g_0000000001', t_creado: iso(AHORA - 2 * H) }]);
  assert.strictEqual(r.apagar, false); assert.strictEqual(r.motivo, 'grupo_reciente');
  assert.strictEqual(decidir([], [{ grupo_id: 'g_0000000001', t_creado: iso(AHORA - 7 * H) }]).apagar, true);
});
caso('recorrido acelerado en curso: prendido', () => {
  assert.strictEqual(decidir([], [], { recorrido_grupos: 'g_0000000001' }).motivo, 'recorrido_en_curso');
});
caso('recordatorios de aceptación encendidos: prendido', () => {
  assert.strictEqual(decidir([], [], { aceptacion: 'true' }).motivo, 'aceptacion_activa');
});
caso('si no llegaron las tablas: prendido', () => {
  assert.strictEqual(R.decidir({ planes: null, grupos: [], ahora: AHORA, cfg: ON }).motivo, 'sin_datos');
});

console.log('reloj-auto.js · API de n8n');
caso('versión publicada sale de activeVersionId', () => {
  assert.strictEqual(R.versionPublicada(200, { activeVersionId: 'v_123' }), 'v_123');
  assert.strictEqual(R.versionPublicada(200, JSON.stringify({ activeVersion: { versionId: 'v_9' } })), 'v_9');
});
caso('sin versión publicada o con error: vacío', () => {
  assert.strictEqual(R.versionPublicada(200, { activeVersionId: null }), '');
  assert.strictEqual(R.versionPublicada(401, { activeVersionId: 'v_1' }), '');
});
caso('prender o apagar: 200 y 409 (ya estaba) son ok; lo demás no', () => {
  assert.deepStrictEqual(R.leerCambio(200, 'prender'), { ok: true, accion: 'prender', ya_estaba: false });
  assert.strictEqual(R.leerCambio(409, 'prender').ya_estaba, true);
  assert.deepStrictEqual(R.leerCambio(403, 'apagar'), { ok: false, accion: 'apagar', motivo: 'api_403' });
});

caso('prender: si el reloj ya está publicado, no hace nada', () => {
  assert.deepStrictEqual(R.pedidoPrender(200, { active: true }, []), { prender: false, motivo: 'ya_prendido' });
});
caso('prender: apagado y con versión guardada, publica esa versión', () => {
  assert.deepStrictEqual(R.pedidoPrender(200, { active: false }, [{ clave: 'reloj_version', valor: 'v_7' }]), { prender: true, versionId: 'v_7' });
});
caso('prender: apagado y sin versión guardada, error (no publica el borrador)', () => {
  assert.deepStrictEqual(R.pedidoPrender(200, { active: false }, []), { prender: false, error: 'sin_version_guardada' });
});
caso('prender: si no se pudo leer el reloj, error', () => {
  assert.deepStrictEqual(R.pedidoPrender(401, {}, [{ clave: 'reloj_version', valor: 'v_7' }]), { prender: false, error: 'api_401' });
});

console.log('flujos generados (sw-reloj, sw-crear-grupo)');
const fs = require('fs'), path = require('path'), vm = require('vm');
const flujo = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'flujos', f + '.json'), 'utf8'));
const RELOJ = flujo('sw-reloj'), CREAR = flujo('sw-crear-grupo');
caso('todos los nodos Code compilan', () => {
  [RELOJ, CREAR].forEach((d) => d.nodes.filter((n) => n.type === 'n8n-nodes-base.code').forEach((n) => {
    try { new vm.Script('(async function(){\n' + n.parameters.jsCode + '\n})'); }
    catch (e) { throw new Error(d.name + ' · ' + n.name + ': ' + e.message); }
  }));
});

const nodo = (d, n) => d.nodes.find((x) => x.name === n);
const va = (d, a, b, salida) => (((d.connections[a] || {}).main || [])[salida || 0] || []).some((x) => x.node === b);
const cfg = (d) => Object.fromEntries(nodo(d, 'Config').parameters.assignments.assignments.map((a) => [a.name, a.value]));
caso('Reloj: Config trae reloj_auto apagado, la API y los márgenes', () => {
  const c = cfg(RELOJ);
  assert.strictEqual(c.reloj_auto, 'false'); assert.ok('n8n_api_base' in c); assert.ok(c.reloj_id);
  assert.strictEqual(c.gracia_h, '6'); assert.strictEqual(c.cola_h, '48');
});
caso('Reloj: al final de la vuelta pasa por «¿Apagado automático?»', () => {
  assert.ok(va(RELOJ, '¿Crear grupo?', '¿Apagado automático?', 1)); assert.ok(va(RELOJ, 'SW · Crear grupo', '¿Apagado automático?'));
});
caso('Reloj: decide con las dos tablas y solo apaga después de guardar la versión', () => {
  assert.ok(va(RELOJ, '¿Apagado automático?', 'Planes (reloj-auto)'));
  assert.ok(va(RELOJ, 'Planes (reloj-auto)', 'Grupos (reloj-auto)'));
  assert.ok(va(RELOJ, 'Grupos (reloj-auto)', 'Decidir apagado (reloj-auto.js)'));
  assert.ok(va(RELOJ, 'Decidir apagado (reloj-auto.js)', '¿Apagar?'));
  assert.ok(va(RELOJ, '¿Apagar?', 'Leer reloj (API)'));
  assert.ok(va(RELOJ, 'Leer reloj (API)', 'Versión publicada (reloj-auto.js)'));
  assert.ok(va(RELOJ, 'Versión publicada (reloj-auto.js)', 'Guardar versión'));
  assert.ok(va(RELOJ, 'Guardar versión', 'Apagar reloj (API)'));
  assert.ok(va(RELOJ, 'Apagar reloj (API)', 'Revisar apagado (reloj-auto.js)'));
  assert.ok(/RELOJ_AUTO/.test(nodo(RELOJ, 'Decidir apagado (reloj-auto.js)').parameters.jsCode));
  assert.ok(/\/deactivate/.test(nodo(RELOJ, 'Apagar reloj (API)').parameters.url));
});
caso('Crear grupo: al llegar el aviso del backend, revisa y prende el reloj', () => {
  const cr = Object.fromEntries(nodo(CREAR, 'Config del reloj').parameters.assignments.assignments.map((a) => [a.name, a.value]));
  assert.ok('n8n_api_base' in cr && cr.reloj_id);
  assert.ok(va(CREAR, 'Backend: parche completo', 'Config del reloj')); assert.ok(va(CREAR, 'Config del reloj', 'Leer reloj (API)'));
  assert.ok(va(CREAR, 'Backend: parche completo', 'Normalizar entrada'));   // la creación del grupo sigue igual
  assert.ok(va(CREAR, 'Leer reloj (API)', 'Versión guardada del reloj'));
  assert.ok(va(CREAR, 'Versión guardada del reloj', 'Pedido para prender (reloj-auto.js)'));
  assert.ok(va(CREAR, 'Pedido para prender (reloj-auto.js)', 'Prender reloj (API)'));
  assert.ok(va(CREAR, 'Prender reloj (API)', 'Revisar prendido (reloj-auto.js)'));
  assert.ok(/\/activate/.test(nodo(CREAR, 'Prender reloj (API)').parameters.url));
});
caso('las llamadas a la API usan la credencial de n8n (sin claves en el JSON)', () => {
  [nodo(RELOJ, 'Leer reloj (API)'), nodo(RELOJ, 'Apagar reloj (API)'), nodo(CREAR, 'Leer reloj (API)'), nodo(CREAR, 'Prender reloj (API)')].forEach((n) => {
    assert.strictEqual(n.credentials.httpHeaderAuth.name, 'Sintonia n8n API');
  });
});

console.log('\n' + ok + ' casos' + (process.exitCode ? ' (con fallas)' : ''));
