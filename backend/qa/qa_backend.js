// QA de punta a punta del backend · correr: node backend/qa/qa_backend.js con una hoja en memoria (Apps Script simulado)
const vm = require('vm'), fs = require('fs');
const SHEETS = {};
function mkSheet(name) {
  const sh = { name, rows: [], frozen: 0 };
  sh.getLastRow = () => sh.rows.length;
  sh.getLastColumn = () => sh.rows.reduce((m, r) => Math.max(m, r.length), 0);
  sh.appendRow = (r) => { sh.rows.push(r.slice()); };
  sh.setFrozenRows = (n) => { sh.frozen = n; };
  sh.deleteRow = (n) => { sh.rows.splice(n - 1, 1); };
  sh.deleteRows = (n, k) => { sh.rows.splice(n - 1, k); };
  sh.getDataRange = () => ({ getValues: () => sh.rows.map(r => { const w = sh.getLastColumn(); const o = r.slice(); while (o.length < w) o.push(''); return o; }) });
  sh.getRange = (r, c, nr, nc) => ({
    getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = sh.rows[r - 1 + i] || []; const o = []; for (let j = 0; j < (nc || 1); j++) o.push(row[c - 1 + j] === undefined ? '' : row[c - 1 + j]); out.push(o); } return out; },
    setValue: (v) => { while (sh.rows.length < r) sh.rows.push([]); sh.rows[r - 1][c - 1] = v; },
    setValues: (vals) => { vals.forEach((vr, i) => { while (sh.rows.length < r + i) sh.rows.push([]); vr.forEach((v, j) => { sh.rows[r - 1 + i][c - 1 + j] = v; }); }); },
    clearContent: () => { for (let i = 0; i < (nr || 1); i++) for (let j = 0; j < (nc || 1); j++) if (sh.rows[r - 1 + i]) sh.rows[r - 1 + i][c - 1 + j] = ''; }
  });
  sh.copyTo = () => ({ setName: () => {} }); sh.setName = () => sh;
  return sh;
}
const ss = { getSheetByName: n => SHEETS[n] || null, insertSheet: n => (SHEETS[n] = mkSheet(n)), getName: () => 'QA', getSheets: () => [mkSheet('x')], deleteSheet: () => {}, getUrl: () => 'https://qa/respaldo' };
const PROPS = { SHEET_ID: 'qa', ADMIN_KEY: 'admin-key-qa-1234567890', MOTOR_KEY: 'motor-key-qa-1234567890', GEMINI_API_KEY: 'x', GEMINI_MODEL: 'gemini', PRICE_IN_PER_M: '0.3', PRICE_OUT_PER_M: '2.5', AVISO_VERSION: 'v1-2026-10', RELAY_KEY: 'relay-key-qa-1234567890' };
const CACHE = {};
let uid = 0;
const ctx = {
  console, JSON, Date, Math, require,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in PROPS ? PROPS[k] : null) }) },
  SpreadsheetApp: { openById: () => ss, create: () => ss, getUi: () => { throw new Error('sin UI'); } },
  LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in CACHE ? CACHE[k] : null), put: (k, v) => { CACHE[k] = v; } }) },   // v2.9.3
  ContentService: { createTextOutput: t => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  Utilities: { getUuid: () => require('crypto').randomUUID(), formatDate: () => '2026-10-24 20:00' },
  Session: { getScriptTimeZone: () => 'America/Bogota' },
  Logger: { log: () => {} },
  UrlFetchApp: { fetch: () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ opciones: [{ titulo: 'Museo y café', ids: ['INV-01'], hora_salida: '15:00', presupuesto_aprox: '$20.000', por_que: 'tranqui' }] }) }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } }) }) }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname, '..', 'Codigo_Piloto.gs'), 'utf8'), ctx);
const post = d => JSON.parse(vm.runInContext('doPost', ctx)({ postData: { contents: JSON.stringify(d) } }).t);
const get = q => JSON.parse(vm.runInContext('doGet', ctx)({ parameter: q }).t);
const A = PROPS.ADMIN_KEY, M = PROPS.MOTOR_KEY;
const res = []; function chk(nombre, ok, det) { res.push([ok ? 'OK ' : 'FALLA', nombre, ok ? '' : String(JSON.stringify(det)).slice(0, 260)]); }

// inventario mínimo (14 columnas + extra) y montaje
vm.runInContext('sheet_("inventario")', ctx);
const invH = SHEETS.inventario.rows[0].concat(['macro_zona']);
SHEETS.inventario.rows[0] = invH;
SHEETS.inventario.rows.push(['INV-01', 'cultura', 'Museo', 'Centro', 'Cra 1', '0', '9-17', '2h', 'fácil', 'todos', 'web', '2026-10-20', 'activo', '', 'Centro']);
vm.runInContext('probarMontaje()', ctx);
chk('probarMontaje crea sesiones y usabilidad', !!SHEETS.sesiones && !!SHEETS.usabilidad, Object.keys(SHEETS));

const cons = { autoriza_datos: true, optin_whatsapp: true, mayor_18: true, consent_investigacion: true };
for (const exp of ['E1', 'E2']) {
  const org = post(Object.assign({ action: 'registrar', experimento: exp, modo: 'piloto', tipo_grupo: 'amigos', n_invitados: 3, planes_realizados_mes: 1, planes_fallidos_mes: 2, fatiga_previa: 4, disponibilidad: 'dias: sabado · franjas: tarde', origen: 'ig', nombre_pila: 'Org' + exp, whatsapp: '+57300100000' + (exp === 'E1' ? 1 : 2) }, cons));
  chk(exp + ' registrar organizador', org.ok && org.experimento === exp, org);
  const lbg = SHEETS.linea_base_grupo.rows.slice(-1)[0];
  chk(exp + ' línea base guarda disponibilidad y origen', lbg.indexOf('dias: sabado · franjas: tarde') >= 0 && lbg.indexOf('ig') >= 0 && lbg.indexOf(3) >= 0, lbg);
  const m1 = post(Object.assign({ action: 'registrar', codigo_invitacion: org.codigo_invitacion, nombre_pila: 'A', whatsapp: '+5730020000' + (exp === 'E1' ? 11 : 21) }, cons));
  const dup = post(Object.assign({ action: 'registrar', codigo_invitacion: org.codigo_invitacion, nombre_pila: 'A2', whatsapp: '+5730020000' + (exp === 'E1' ? 11 : 21) }, cons));
  chk(exp + ' mismo número no acepta dos veces (2.9.3: recibe su mismo enlace)', dup.ok && dup.ya_estaba && dup.pid === m1.pid, dup);
  const m2 = post(Object.assign({ action: 'registrar', codigo_invitacion: org.codigo_invitacion, nombre_pila: 'B', whatsapp: '+5730020000' + (exp === 'E1' ? 12 : 22) }, cons));
  chk(exp + ' miembros aceptan', m1.ok && m2.ok, [m1, m2]);
  const cr = post({ action: 'cerrar_reclutamiento', key: A, grupo_id: org.grupo_id });
  chk(exp + ' cerrar reclutamiento → activo', cr.ok && cr.estado === 'activo', cr);
  // sesión del mago
  const sIn = post({ action: 'sesion_mago', key: A, accion: 'in', mago: 'Jose', grupo_id: org.grupo_id, experimento: exp });
  chk(exp + ' mago in', sIn.ok && sIn.sesion_id, sIn);
  const vm1 = get({ view: 'mago', key: A });
  chk(exp + ' vista mago trae la sesión abierta', (vm1.sesiones_abiertas || []).some(s => s.sesion_id === sIn.sesion_id), vm1.sesiones_abiertas);
  for (const ronda of [1, 2]) {
    const cp = post({ action: 'crear_plan', key: A, grupo_id: org.grupo_id });
    chk(exp + ' plan ' + ronda + ' creado con ronda ' + ronda, cp.ok && cp.ronda === ronda, cp);
    const otro = post({ action: 'crear_plan', key: A, grupo_id: org.grupo_id });
    chk(exp + ' plan ' + ronda + ': no deja un segundo plan en curso', otro.error === 'plan_en_curso', otro);
    // mover sesión al plan (como hace la consola)
    post({ action: 'sesion_mago', key: A, accion: 'in', mago: 'Jose', plan_id: cp.plan_id, grupo_id: org.grupo_id, experimento: exp });
    const pia = post({ action: 'proponer_ia', key: exp === 'E2' ? M : A, plan_id: cp.plan_id });
    chk(exp + ' plan ' + ronda + ' proponer_ia' + (exp === 'E2' ? ' con MOTOR_KEY' : ''), pia.ok, pia);
    const pub = post({ action: 'publicar_plan', key: exp === 'E2' ? M : A, plan_id: cp.plan_id, opciones: [{ titulo: 'Museo y café', paradas: [{ id: 'INV-01', nombre: 'Museo', zona: 'Centro' }], hora_salida: '15:00' }] });
    chk(exp + ' plan ' + ronda + ' publicar', pub.ok, pub);
    for (const pid of [org.pid, m1.pid, m2.pid]) { const v = post({ action: 'votar', plan_id: cp.plan_id, pid, opcion: 0, veto: false }); if (!v.ok) chk(exp + ' votar', false, v); }
    const he = new Date(Date.now() - 3 * 36e5); const pad = n => String(n).padStart(2, '0');
    const heS = he.getFullYear() + '-' + pad(he.getMonth() + 1) + '-' + pad(he.getDate()) + ' ' + pad(he.getHours()) + ':' + pad(he.getMinutes());
    const cl = post({ action: 'cerrar_plan', key: exp === 'E2' ? M : A, plan_id: cp.plan_id, elegida: 0, hora_encuentro: heS, hora_salida: '14:30' });
    chk(exp + ' plan ' + ronda + ' cerrar con hora', cl.ok, cl);
    for (const pid of [org.pid, m1.pid, m2.pid]) post({ action: 'evento', key: exp === 'E2' ? M : A, plan_id: cp.plan_id, grupo_id: org.grupo_id, pid, tipo: 'checkpoint_llegada', canal: exp });
    const pl = get({ view: 'plan', pid: m1.pid, plan_id: cp.plan_id });
    chk(exp + ' plan ' + ronda + ' vista participante: cerrado, llegó, sin retro', pl.ok && pl.estado === 'cerrado' && pl.yo.llego && pl.yo.usabilidad === false, pl.yo);
    for (const [i, pid] of [org.pid, m1.pid, m2.pid].entries()) {
      const rr = post({ action: 'retro', plan_id: cp.plan_id, pid, satisfaccion_plan: 4, fatiga_post: 2, carga_organizador: 2, valor_final: 4, repetiria: 'si', confort_bot: 4, sentimiento: 'contento' });
      const ub = { action: 'usabilidad', plan_id: cp.plan_id, pid, junto_al_pulso: true, seq_activacion: 6, seq_interaccion: 5, seq_continuidad: 6, sus_omitido: false };
      for (let k = 1; k <= 10; k++) ub['sus_' + (k < 10 ? '0' + k : k)] = k % 2 ? 4 : 2;
      const u = post(ub);
      if (!rr.ok || !u.ok) chk(exp + ' retro + usabilidad', false, [rr, u]);
    }
    const urow = SHEETS.usabilidad.rows.slice(-1)[0], H = SHEETS.usabilidad.rows[0];
    chk(exp + ' plan ' + ronda + ' SEQ continuidad ' + (ronda === 2 ? 'guardada' : 'vacía'), (urow[H.indexOf('seq_continuidad')] === '') === (ronda === 1), urow[H.indexOf('seq_continuidad')]);
    chk(exp + ' plan ' + ronda + ' SUS = 75', urow[H.indexOf('sus_puntaje')] === 75, urow[H.indexOf('sus_puntaje')]);
    // 2.10.0: disposición a pagar para todo el parche, una fila por persona y plan
    const w0 = SHEETS.wtp.rows.length, HW = SHEETS.wtp.rows[0];
    const wo = post({ action: 'wtp', pid: org.pid, plan_id: cp.plan_id, suscripcion: 'si', quien_paga: 'organiza', parches: '2', muy_barato: 3000, barato: 8000, caro: 15000, muy_caro: 25000, preventa: true });
    const wm1 = post({ action: 'wtp', pid: m1.pid, plan_id: cp.plan_id, suscripcion: 'no', quien_paga: 'nadie', parches: '1', muy_barato: 1000, barato: 2000, caro: 3000, muy_caro: 4000, preventa: true });
    const wm2 = post({ action: 'wtp', pid: m2.pid, plan_id: cp.plan_id, suscripcion: 'tal_vez', quien_paga: 'cada_quien', parches: '3_mas' });
    const wdup = post({ action: 'wtp', pid: m2.pid, plan_id: cp.plan_id, suscripcion: 'si', quien_paga: 'organiza', parches: '1' });
    const fm1 = SHEETS.wtp.rows[w0 + 1];
    chk(exp + ' plan ' + ronda + ' 2.10.0 wtp de quien organiza y de los miembros', wo.ok && wm1.ok && wm2.ok && SHEETS.wtp.rows.length === w0 + 3, [wo, wm1, wm2]);
    chk(exp + ' plan ' + ronda + ' 2.10.0 si responde No, no se guardan precios ni preventa', fm1[HW.indexOf('suscripcion')] === 'no' && fm1[HW.indexOf('muy_barato')] === '' && fm1[HW.indexOf('preventa')] === false && fm1[HW.indexOf('rol')] === 'miembro' && fm1[HW.indexOf('plan_id')] === cp.plan_id, fm1);
    chk(exp + ' plan ' + ronda + ' 2.10.0 una fila por persona y plan (wtp_ya_enviada)', wdup.error === 'wtp_ya_enviada' && SHEETS.wtp.rows.length === w0 + 3, wdup);
    chk(exp + ' plan ' + ronda + ' 2.10.0 un plan de otro grupo se rechaza', post({ action: 'wtp', pid: org.pid, plan_id: 'otro', suscripcion: 'si' }).error === 'plan_no_existe', null);
  }
  // simula 25 minutos de sesión y cierra
  const sr = SHEETS.sesiones.rows, sh = sr[0]; const abierta = sr.filter((r, i) => i > 0 && r[sh.indexOf('estado')] === 'abierta').pop();
  abierta[sh.indexOf('inicio')] = new Date(Date.now() - 25 * 6e4);
  const sOff = post({ action: 'sesion_mago', key: A, accion: 'off', mago: 'Jose' });
  chk(exp + ' mago off suma minutos', sOff.ok && sOff.minutos >= 24.9, sOff);
}
const res1 = get({ view: 'resolver', key: M, grupo_id: SHEETS.grupos.rows[1][1], wa: '3001000001' });
chk('resolver con MOTOR_KEY devuelve solo pid y rol', res1.ok && res1.pid && !res1.nombre && !res1.whatsapp, res1);
chk('resolver sin clave queda bloqueado', get({ view: 'resolver', grupo_id: 'x', wa: '3001000001' }).error === 'no_autorizado', null);
chk('MOTOR_KEY no sirve para acciones del equipo', post({ action: 'registrar_cambio', key: M, experimento: 'E1', version: 'v2', descripcion: 'x' }).error === 'no_autorizado', null);
const op = SHEETS.operacion.rows, oh = op[0];
chk('operacion: minutos con causa «sesion»', op.slice(1).some(r => r[oh.indexOf('causa')] === 'sesion'), op.slice(1).map(r => r[oh.indexOf('causa')]));
chk('operacion del motor queda con actor «motor»', (post({ action: 'operacion', key: M, plan_id: SHEETS.planes.rows.slice(-1)[0][1], minutos: 3, causa: 'revision_motor' }).ok) && SHEETS.operacion.rows.slice(-1)[0][oh.indexOf('actor')] === 'motor', SHEETS.operacion.rows.slice(-1)[0]);
const pan = get({ view: 'panel', key: A });
['E1', 'E2'].forEach(x => {
  const e = pan.por_experimento[x], u = e.usabilidad;
  chk('panel ' + x + ': 2 grupos? 1 grupo y 2 planes cerrados', e.grupos === 1 && e.planes_cerrados === 2, [e.grupos, e.planes_cerrados]);
  chk('panel ' + x + ': SEQ y SUS por plan', u && u.por_ronda['1'] && u.por_ronda['2'] && u.total.sus_prom === 75 && u.total.seq_continuidad === 6, u && u.total);
  chk('panel ' + x + ': llegada 100 % y minutos humanos > 0', e.metrica_principal_llegaron_sobre_invitados === 1 && e.costo.minutos_humanos > 0, [e.metrica_principal_llegaron_sobre_invitados, e.costo.minutos_humanos]);
  chk('panel ' + x + ': Nivel 2 (repetirían) 6 de 6', e.todos.repetiria_si === 6 && e.todos.n === 6, e.todos);
});
chk('2.10.0 panel: precios de organizadores (n = 4) y resumen del parche por rol', pan.wtp_organizadores.length === 4 && pan.wtp_parche.organizador.n === 4 && pan.wtp_parche.miembro.n === 8
  && pan.wtp_parche.miembro.suscripcion.no === 4 && pan.wtp_parche.miembro.quien_paga.cada_quien === 4 && pan.wtp_parche.organizador.precios.length === 4 && pan.wtp_parche.miembro.precios.length === 0, pan.wtp_parche);

// 2.3.2: mensajes marcados y cierre automático de sesiones
const g2 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'piloto', tipo_grupo: 'amigos', n_invitados: 2, nombre_pila: 'Z', whatsapp: '+573009990001' }, cons));
const z2 = post(Object.assign({ action: 'registrar', codigo_invitacion: g2.codigo_invitacion, nombre_pila: 'Y', whatsapp: '+573009990002' }, cons));
post({ action: 'cerrar_reclutamiento', key: A, grupo_id: g2.grupo_id });
const pz = post({ action: 'crear_plan', key: A, grupo_id: g2.grupo_id });
const mk = post({ action: 'evento', key: A, plan_id: pz.plan_id, grupo_id: g2.grupo_id, pid: '', tipo: 'msg_opciones' });
const vz = get({ view: 'mago', key: A }).planes.filter(x => x.plan_id === pz.plan_id)[0];
chk('2.3.2 msg_opciones queda en mensajes del plan', mk.ok && vz.mensajes.msg_opciones && vz.mensajes.msg_opciones.length === 1, [mk, vz && vz.mensajes]);
chk('2.3.2 participante no puede marcar mensajes', post({ action: 'evento', plan_id: pz.plan_id, pid: z2.pid, tipo: 'msg_opciones' }).error === 'no_autorizado', null);
const sa = post({ action: 'sesion_mago', key: A, accion: 'in', mago: 'Kate', plan_id: pz.plan_id, grupo_id: g2.grupo_id });
const srs = SHEETS.sesiones.rows, sH = srs[0]; srs.filter(r => r[sH.indexOf('sesion_id')] === sa.sesion_id)[0][sH.indexOf('inicio')] = new Date(Date.now() - 5 * 36e5);
const opAntes = SHEETS.operacion.rows.length, vm2 = get({ view: 'mago', key: A });
chk('2.3.2 sesión de más de 4 h se cierra sola sin minutos', !vm2.sesiones_abiertas.some(x => x.sesion_id === sa.sesion_id) && vm2.sesiones_por_revisar.some(x => x.sesion_id === sa.sesion_id) && SHEETS.operacion.rows.length === opAntes, vm2.sesiones_por_revisar);
const om = post({ action: 'operacion', key: A, plan_id: pz.plan_id, minutos: 35, causa: 'sesion', sesion_id: sa.sesion_id });
chk('2.3.2 minutos manuales completan la sesión cerrada sola', om.ok && !get({ view: 'mago', key: A }).sesiones_por_revisar.some(x => x.sesion_id === sa.sesion_id), om);

// 2.4.0: decisión por ronda, más opciones sin plan caído, modo prueba sin reloj, nombre del grupo, avisos, indicación y 3 opciones
const correos = []; ctx.MailApp = { sendEmail: (to, a, b) => correos.push([to, a, b]), getRemainingDailyQuota: () => 100 }; PROPS.NOTIFICAR_A = 'equipo@qa';
const g4 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 2, nombre_grupo: 'Parche en la tarde', disponibilidad: 'dias: viernes, sabado · franjas: tarde', nombre_pila: 'Paula', whatsapp: '+573009990011' }, cons));
const y4 = post(Object.assign({ action: 'registrar', codigo_invitacion: g4.codigo_invitacion, nombre_pila: 'Kate', whatsapp: '+573009990012' }, cons));
chk('2.4.0 avisos por correo: inscripción y «ya aceptaron todos», sin nombres ni números', correos.length === 2 && correos.every(c => c[0] === 'equipo@qa' && !/Paula|Kate|300999/.test(c[1] + c[2])), correos);
post({ action: 'cerrar_reclutamiento', key: A, grupo_id: g4.grupo_id });
const vg4 = get({ view: 'mago', key: A }).grupos.filter(x => x.grupo_id === g4.grupo_id)[0];
chk('2.4.0 nombre del grupo y disponibilidad en la vista del mago', vg4 && vg4.nombre === 'Parche en la tarde' && /viernes/.test(vg4.disponibilidad), vg4);
const p4 = post({ action: 'crear_plan', key: A, grupo_id: g4.grupo_id });
let llamadas = 0, ultimoPrompt = '';
const resp = ops => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ opciones: ops }) }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }) });
const fetchViejo = ctx.UrlFetchApp.fetch;
ctx.UrlFetchApp.fetch = (u, o) => { llamadas++; ultimoPrompt = JSON.parse(o.payload).contents[0].parts[0].text;
  return llamadas === 1 ? resp([{ tipo: 'exacta', titulo: 'Museo', paradas_ids: ['INV-01'] }])
    : resp([{ tipo: 'exacta', titulo: 'Museo', paradas_ids: ['INV-01'] }, { tipo: 'intermedia', titulo: 'Museo y café', paradas_ids: ['INV-01', 'NO-EXISTE'] }, { tipo: 'diferente', titulo: 'Otra', paradas_ids: ['INV-02'] }]); };
SHEETS.inventario.rows.push(['INV-02', 'comida', 'Galería', 'Alameda', 'Cl 8', '20000', '10-20', '2h', 'fácil', 'todos', 'web', '2026-10-20', 'activo', '', 'Sur']);
const ia4 = post({ action: 'proponer_ia', key: A, plan_id: p4.plan_id, restricciones: '[6:41 p. m.] Kate: mmm pizza o tapas' });
chk('2.4.0 Gemini: pide otra vez si trae menos de 3 y recibe la disponibilidad', llamadas === 2 && /EXACTAMENTE 3/.test(ultimoPrompt) && /viernes, sabado/.test(ultimoPrompt) && ia4.ok, [llamadas, ia4]);
chk('2.4.0 Gemini: sin opciones repetidas y paradas con dirección para Maps', ia4.opciones.length === 2 && ia4.opciones[1].paradas[0].direccion === 'Cl 8' && ia4.opciones[1].tipo === 'diferente', ia4.opciones);
post({ action: 'publicar_plan', key: A, plan_id: p4.plan_id });
const re4 = post({ action: 'reabrir_opciones', key: A, plan_id: p4.plan_id, resultado: 'ninguna', decision: { votaron: 2, total: 2, votos: [0, 0], ninguna: 2 } });
const pl4 = get({ view: 'mago', key: A }).planes.filter(x => x.plan_id === p4.plan_id)[0];
chk('2.4.0 «Pedir más opciones»: vuelve a borrador sin caer y deja la ronda', re4.ok && re4.ronda_votacion === 1 && pl4.estado === 'borrador' && pl4.decisiones.length === 1 && pl4.decisiones[0].resultado === 'ninguna', [re4, pl4 && pl4.estado, pl4 && pl4.decisiones]);
ctx.UrlFetchApp.fetch = () => resp([{ tipo: 'exacta', titulo: 'A', paradas_ids: ['INV-01'] }, { tipo: 'intermedia', titulo: 'B', paradas_ids: ['INV-02'] }, { tipo: 'diferente', titulo: 'C', paradas_ids: ['INV-01', 'INV-02'] }]);
post({ action: 'proponer_ia', key: A, plan_id: p4.plan_id, restricciones: 'x' }); post({ action: 'publicar_plan', key: A, plan_id: p4.plan_id });
const futuro = new Date(Date.now() + 26 * 36e5), fx = futuro.getFullYear() + '-' + String(futuro.getMonth() + 1).padStart(2, '0') + '-' + String(futuro.getDate()).padStart(2, '0') + ' 19:00';
const c4 = post({ action: 'cerrar_plan', key: A, plan_id: p4.plan_id, elegida: 1, hora_encuentro: fx, hora_salida: '6:00 p. m.', decision: { votaron: 2, total: 2, votos: [1, 2, 0], cualquiera: 0, ninguna: 0 } });
const pl4b = get({ view: 'mago', key: A }).planes.filter(x => x.plan_id === p4.plan_id)[0];
chk('2.4.0 cerrar con la decisión de la ronda 2 (votos por opción, sin votos por persona)', c4.ok && pl4b.decisiones.length === 2 && String(pl4b.decisiones[1].resultado) === '1' && pl4b.decisiones[1].votos_opciones === '[1,2,0]' && Object.keys(pl4b.votos_por_pid).length === 0, pl4b && pl4b.decisiones);
const r4 = post({ action: 'retro', plan_id: p4.plan_id, pid: y4.pid, satisfaccion_plan: 4 });
const u4 = post({ action: 'usabilidad', plan_id: p4.plan_id, pid: y4.pid, seq_activacion: 6, seq_interaccion: 6, sus_omitido: true });
chk('2.4.0 modo prueba sin reloj: pulso y usabilidad antes del encuentro', r4.ok && u4.ok, [r4, u4]);
chk('2.4.0 en modo piloto el pulso sigue esperando el encuentro', (() => { const gx = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'piloto', tipo_grupo: 'pareja', n_invitados: 2, nombre_pila: 'Q', whatsapp: '+573009990021' }, cons)); const yx = post(Object.assign({ action: 'registrar', codigo_invitacion: gx.codigo_invitacion, nombre_pila: 'W', whatsapp: '+573009990022' }, cons));
  post({ action: 'cerrar_reclutamiento', key: A, grupo_id: gx.grupo_id }); const px = post({ action: 'crear_plan', key: A, grupo_id: gx.grupo_id }); post({ action: 'proponer_ia', key: A, plan_id: px.plan_id, restricciones: 'x' }); post({ action: 'publicar_plan', key: A, plan_id: px.plan_id });
  post({ action: 'cerrar_plan', key: A, plan_id: px.plan_id, elegida: 0, hora_encuentro: fx }); return post({ action: 'retro', plan_id: px.plan_id, pid: yx.pid }).error === 'retro_antes_del_plan'; })(), null);
ctx.UrlFetchApp.fetch = (u, o) => { ultimoPrompt = JSON.parse(o.payload).contents[0].parts[0].text; return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hola, chicas' }] } }], usageMetadata: {} }) }; };
const rd = post({ action: 'redactar_ia', key: A, plan_id: p4.plan_id, paso: '/recordatorio', tono: 'plan tranqui', datos: 'base', indicacion: 'es un grupo de chicas' });
chk('2.4.0 «Ajustar con Gemini» usa la indicación del mago', rd.ok && /indicación del equipo.*grupo de chicas/.test(ultimoPrompt) && /jerga regional/i.test(ultimoPrompt) && ultimoPrompt.indexOf('indicación') < ultimoPrompt.indexOf('Tono:'), ultimoPrompt.slice(0, 200));
// v2.7.0 · pulso del mago y medición de la consola
const sus10 = {}; for (let i = 1; i <= 10; i++) sus10['sus_' + String(i).padStart(2, '0')] = i % 2 ? 4 : 2;
const pm = post(Object.assign({ action: 'pulso_mago', key: A, plan_id: p4.plan_id, mago: 'Juan José', consola_version: '2.7.0', tlx_mental: 40, tlx_fisica: 5, tlx_temporal: 30, tlx_desempeno: 20, tlx_esfuerzo: 35, tlx_frustracion: 10 }, sus10));
chk('2.7.0 pulso del mago: SUS 75 y TLX sin ponderar', pm.ok && pm.sus_puntaje === 75 && pm.tlx_raw === 23.3, pm);
chk('2.7.0 pulso del mago: incompleto o sin llave se rechaza', post({ action: 'pulso_mago', key: A, plan_id: p4.plan_id, sus_01: 3 }).error === 'faltan_respuestas' && post(Object.assign({ action: 'pulso_mago', key: 'x', plan_id: p4.plan_id }, sus10)).error === 'no_autorizado', null);
const mc = post({ action: 'medicion_consola', key: A, plan_id: p4.plan_id, mago: 'Juan José', consola_version: '2.7.0', filas: [{ etapa: 'proponer', segundos: 312, toques: 14, scroll: 2400 }, { etapa: 'inventada', segundos: 9 }, { etapa: 'decidir', segundos: 0, toques: 0 }] });
chk('2.7.0 medición de la consola: solo etapas válidas y con datos', mc.ok && mc.filas === 1, mc);
const pnC = get({ view: 'panel', key: A });
chk('2.7.0 panel resume la consola por condición', pnC.ok && pnC.por_experimento && pnC.por_experimento.E1 && pnC.por_experimento.E1.consola && 'por_etapa' in pnC.por_experimento.E1.consola, pnC.por_experimento && pnC.por_experimento.E1 && pnC.por_experimento.E1.consola);
// v2.7.1 · el motor reabre opciones solo en E1.5
{ const fx0 = ctx.UrlFetchApp.fetch; ctx.UrlFetchApp.fetch = () => resp([{ tipo: 'exacta', titulo: 'A', paradas_ids: ['INV-01'] }, { tipo: 'intermedia', titulo: 'B', paradas_ids: ['INV-02'] }, { tipo: 'diferente', titulo: 'C', paradas_ids: ['INV-01', 'INV-02'] }]);
  const ge = post(Object.assign({ action: 'registrar', experimento: 'E2', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 2, nombre_pila: 'M', whatsapp: '+573009990031' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: ge.codigo_invitacion, nombre_pila: 'N', whatsapp: '+573009990032' }, cons));
  post({ action: 'cerrar_reclutamiento', key: A, grupo_id: ge.grupo_id }); const pe = post({ action: 'crear_plan', key: A, grupo_id: ge.grupo_id });
  post({ action: 'proponer_ia', key: A, plan_id: pe.plan_id, restricciones: 'x' }); post({ action: 'publicar_plan', key: A, plan_id: pe.plan_id });
  const rm = post({ action: 'reabrir_opciones', key: M, plan_id: pe.plan_id, decision: { votaron: 2, total: 2, votos: [0, 0, 0], ninguna: 2 }, resultado: 'ninguna' });
  chk('2.7.1 el motor reabre opciones en E1.5 (ronda guardada, sin caer)', rm.ok && rm.ronda_votacion === 1, rm);
  const g1 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 2, nombre_pila: 'O', whatsapp: '+573009990033' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: g1.codigo_invitacion, nombre_pila: 'P', whatsapp: '+573009990034' }, cons));
  post({ action: 'cerrar_reclutamiento', key: A, grupo_id: g1.grupo_id }); const p1e = post({ action: 'crear_plan', key: A, grupo_id: g1.grupo_id });
  post({ action: 'proponer_ia', key: A, plan_id: p1e.plan_id, restricciones: 'x' }); post({ action: 'publicar_plan', key: A, plan_id: p1e.plan_id });
  const r1e = post({ action: 'reabrir_opciones', key: M, plan_id: p1e.plan_id });
  chk('2.7.1 el motor no reabre planes de E1', r1e.error === 'solo_e15', r1e);
  ctx.UrlFetchApp.fetch = fx0; }
ctx.UrlFetchApp.fetch = fetchViejo; delete PROPS.NOTIFICAR_A;

// 2.8.0 (ola A): aviso por cada aceptación, hora de aceptación, fechas concretas
{ const c8 = []; ctx.MailApp = { sendEmail: (to, a, b) => c8.push([to, a, b]), getRemainingDailyQuota: () => 100 }; PROPS.NOTIFICAR_A = 'equipo@qa,monitor@qa';
  const o8 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 3, nombre_grupo: 'Ocho', disponibilidad: 'dias: sabado · franjas: tarde · fechas: 2026/11/28, 2026/12/05', nombre_pila: 'Luz', whatsapp: '+573009990041' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: o8.codigo_invitacion, nombre_pila: 'Mar', whatsapp: '+573009990042' }, cons));
  chk('2.8.0 aviso por cada aceptación (2 de 3), a varios correos, sin nombres ni números', c8.length === 2 && /2 de 3/.test(c8[1][1] + c8[1][2]) && c8[1][0] === 'equipo@qa,monitor@qa' && !/Luz|Mar\b|300999/.test(c8[1][1] + c8[1][2]), c8);
  post(Object.assign({ action: 'registrar', codigo_invitacion: o8.codigo_invitacion, nombre_pila: 'Sol', whatsapp: '+573009990043' }, cons));
  chk('2.8.0 con la última aceptación llega solo «ya aceptaron todos»', c8.length === 3 && /aceptaron todos/.test(c8[2][1]), c8.map(c => c[1]));
  PROPS.AVISO_POR_ACEPTACION = 'no';
  const q8 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 3, nombre_pila: 'Ra', whatsapp: '+573009990044' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: q8.codigo_invitacion, nombre_pila: 'Re', whatsapp: '+573009990045' }, cons));
  chk('2.8.0 AVISO_POR_ACEPTACION = no apaga el aviso por aceptación', c8.length === 4, c8.map(c => c[1]));
  delete PROPS.AVISO_POR_ACEPTACION;
  const v8 = get({ view: 'mago', key: A }).grupos.filter(x => x.grupo_id === o8.grupo_id)[0];
  chk('2.8.0 la vista del mago trae la hora de aceptación y las fechas intactas', v8 && v8.miembros.every(m => m.ts) && /fechas: 2026\/11\/28, 2026\/12\/05/.test(v8.disponibilidad), v8 && v8.disponibilidad);
  post({ action: 'cerrar_reclutamiento', key: A, grupo_id: o8.grupo_id }); const pl8 = post({ action: 'crear_plan', key: A, grupo_id: o8.grupo_id });
  let pr8 = ''; const fx8 = ctx.UrlFetchApp.fetch; ctx.UrlFetchApp.fetch = (u, o) => { pr8 = JSON.parse(o.payload).contents[0].parts[0].text; return resp([{ tipo: 'exacta', titulo: 'A', paradas_ids: ['INV-01'] }, { tipo: 'intermedia', titulo: 'B', paradas_ids: ['INV-02'] }, { tipo: 'diferente', titulo: 'C', paradas_ids: ['INV-03'] }]); };
  post({ action: 'proponer_ia', key: A, plan_id: pl8.plan_id, restricciones: 'x', fechas: 'sábado 28 de noviembre' });
  chk('2.8.0 Gemini recibe la fecha concreta del plan', /Fecha\(s\) concreta\(s\) del plan: sábado 28 de noviembre/.test(pr8) && /fechas: 2026\/11\/28/.test(pr8), pr8.slice(0, 120));
  ctx.UrlFetchApp.fetch = fx8; delete PROPS.NOTIFICAR_A; }

// 2.8.1 (auditoría E2E): datos sensibles, títulos cortos y marca de la encuesta del mago
{ const s1 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 2, nombre_pila: 'Lu', whatsapp: '+573009990051', preferencias: 'Algo tranqui en el oeste. Ana es diabética y no toma, su cel es 3157778899' }, cons));
  const r1 = SHEETS.preferencias.rows.filter(r => r[1] === s1.pid).map(r => r[3]).join('');
  chk('2.8.1 la frase con un dato de salud no llega a la hoja; el resto sí', !/diab/i.test(r1) && /\[dato sensible omitido\]/.test(r1) && /tranqui en el oeste/.test(r1) && !/3157778899/.test(r1), r1);
  post(Object.assign({ action: 'registrar', codigo_invitacion: s1.codigo_invitacion, nombre_pila: 'Cristian', whatsapp: '+573009990052', preferencias: 'No toma alcohol; Cristian no puede caminar mucho' }, cons));
  const r2 = SHEETS.preferencias.rows.slice(-1)[0][3];
  chk('2.8.1 «no toma alcohol» y un nombre como Cristian se conservan', r2 === 'No toma alcohol; Cristian no puede caminar mucho', r2);
  chk('2.8.1 religión y política también se omiten', vm.runInContext('quitarSensibles_', ctx)('Uno es evangélico, otra es petrista. Plan tranqui') === '[dato sensible omitido]. Plan tranqui', vm.runInContext('quitarSensibles_', ctx)('Uno es evangélico, otra es petrista. Plan tranqui'));
  chk('2.8.1 título de Gemini cortado en palabra completa (≤ 30)', vm.runInContext('tituloCorto_', ctx)('Atardecer panorámico con hamburguesas en la azotea del barrio') === 'Atardecer panorámico', vm.runInContext('tituloCorto_', ctx)('Atardecer panorámico con hamburguesas en la azotea del barrio'));
  post({ action: 'cerrar_reclutamiento', key: A, grupo_id: s1.grupo_id }); const ps1 = post({ action: 'crear_plan', key: A, grupo_id: s1.grupo_id });
  const sus = {}; for (let i = 1; i <= 10; i++) sus['sus_' + String(i).padStart(2, '0')] = 3; const tlx = { tlx_mental: 50, tlx_fisica: 10, tlx_temporal: 40, tlx_desempeno: 20, tlx_esfuerzo: 50, tlx_frustracion: 10 };
  post(Object.assign({ action: 'pulso_mago', key: A, plan_id: ps1.plan_id, mago: 'QA' }, sus, tlx));
  const vp = get({ view: 'mago', key: A }).planes.filter(x => x.plan_id === ps1.plan_id)[0];
  chk('2.8.1 la vista del mago dice si ya hay encuesta del mago por plan', vp && vp.pulso_mago === true && get({ view: 'mago', key: A }).planes.filter(x => x.plan_id !== ps1.plan_id).every(x => x.pulso_mago === false || x.pulso_mago === true), vp && vp.pulso_mago); }

// 2.9.0: cupo de la landing y lista de espera
{ chk('2.9.0 ?view=cupo pública: cerrado por defecto', (() => { const c = get({ view: 'cupo' }); return c.ok && c.abierto === false && Object.keys(c).length === 2; })(), get({ view: 'cupo' }));
  PROPS.CUPO_ABIERTO = 'si'; chk('2.9.0 CUPO_ABIERTO=si abre la inscripción desde la landing', get({ view: 'cupo' }).abierto === true, get({ view: 'cupo' })); delete PROPS.CUPO_ABIERTO;
  const c9 = []; ctx.MailApp = { sendEmail: (to, a, b) => c9.push([to, a, b]), getRemainingDailyQuota: () => 100 }; PROPS.NOTIFICAR_A = 'equipo@qa';
  const sinA = post({ action: 'lista_espera', nombre_pila: 'Vale', whatsapp: '3001112233', mayor_18: true });
  const malT = post({ action: 'lista_espera', nombre_pila: 'Vale', whatsapp: '12345', autoriza_datos: true, mayor_18: true });
  const e1 = post({ action: 'lista_espera', nombre_pila: 'Vale', whatsapp: '+57 300 111 2233', tamano_grupo: 4, origen: 'qr-totem<script>', autoriza_datos: true, mayor_18: true });
  const e2 = post({ action: 'lista_espera', nombre_pila: 'Vale otra vez', whatsapp: '3001112233', autoriza_datos: true, mayor_18: true });
  const fila = SHEETS.lista_espera.rows.slice(-1)[0], H = SHEETS.lista_espera.rows[0];
  chk('2.9.0 lista de espera: exige autorización y un celular válido', sinA.error === 'faltan_autorizaciones' && malT.error === 'whatsapp_invalido', [sinA, malT]);
  chk('2.9.0 lista de espera: guarda +57, origen limpio y estado; un número no se anota dos veces', e1.ok && e2.ok && e2.ya_estaba && SHEETS.lista_espera.rows.length === 2 && fila[H.indexOf('whatsapp')] === '+573001112233' && fila[H.indexOf('origen')] === 'qr-totemscript' && fila[H.indexOf('estado')] === 'en_espera', fila);
  const eUS = post({ action: 'lista_espera', nombre_pila: 'Sam', whatsapp: '+1 415 555 2671', autoriza_datos: true, mayor_18: true });
  const eUS2 = post({ action: 'lista_espera', nombre_pila: 'Sam', whatsapp: '0014155552671', autoriza_datos: true, mayor_18: true });
  const eSinMas = post({ action: 'lista_espera', nombre_pila: 'Sam', whatsapp: '4155552671', autoriza_datos: true, mayor_18: true });
  const eCorto = post({ action: 'lista_espera', nombre_pila: 'Sam', whatsapp: '+1 555', autoriza_datos: true, mayor_18: true });
  chk('2.13.0 lista de espera con indicativo: +1 se guarda tal cual, 00 equivale a +, sin + sigue siendo Colombia, muy corto no', eUS.ok && !eUS.ya_estaba && SHEETS.lista_espera.rows.slice(-1)[0][H.indexOf('whatsapp')] === '+14155552671' && eUS2.ya_estaba && !eSinMas.ok && eSinMas.error === 'whatsapp_invalido' && !eCorto.ok, { eUS, eUS2, eSinMas, eCorto });
  SHEETS.lista_espera.rows.pop(); c9.splice(1);   // deja la hoja y los avisos como los esperan las pruebas siguientes
  chk('2.9.0 el aviso al equipo no lleva ni el nombre ni el número', c9.length === 1 && /qr-totem/.test(c9[0][2]) && !/Vale|300111|2233/.test(c9[0][1] + c9[0][2]), c9); }

// 2.13.0: feedback abierto (piloto/opina.html) y modo prueba dentro del panel
{ const sinA = post({ action: 'feedback_abierto', repetiria: 'si', mayor_18: true });
  const vac = post({ action: 'feedback_abierto', autoriza_datos: true, mayor_18: true, que_sirvio: '   ' });
  const bot = post({ action: 'feedback_abierto', web: 'http://spam', repetiria: 'si', autoriza_datos: true, mayor_18: true });
  const f1 = post({ action: 'feedback_abierto', rol: 'organiza', repetiria: 'tal_vez', que_sirvio: 'Me escriben a ana@x.co o al 300 123 4567', que_cambiaria: 'Más opciones', origen: 'qr<b>', autoriza_datos: true, mayor_18: true });
  const f2 = post({ action: 'feedback_abierto', rol: 'hacker', repetiria: 'quizas', que_cambiaria: 'Nada', autoriza_datos: true, mayor_18: true });
  const sus10 = {}; [5, 1, 5, 1, 5, 1, 5, 1, 5, 1].forEach((v, i) => { sus10['sus_' + (i < 9 ? '0' + (i + 1) : (i + 1))] = v; });
  const medio = post({ action: 'feedback_abierto', seq_activacion: 6, sus_01: 4, sus_02: 2, autoriza_datos: true, mayor_18: true });
  const f3 = post(Object.assign({ action: 'feedback_abierto', seq_activacion: 6, seq_interaccion: 9, seq_continuidad: 'na', autoriza_datos: true, mayor_18: true }, sus10));
  const f4 = post({ action: 'feedback_abierto', seq_interaccion: 3, sus_omitido: true, sus_01: 5, autoriza_datos: true, mayor_18: true });
  const FH = SHEETS.feedback_abierto.rows[0], fr = SHEETS.feedback_abierto.rows.slice(1), u = fr[0];
  chk('2.13.0 feedback abierto: exige autorización y algo de contenido; el campo trampa no guarda', sinA.error === 'faltan_autorizaciones' && vac.error === 'feedback_vacio' && bot.ok && fr.length === 4, [sinA, vac, bot, fr.length]);
  chk('2.13.0 feedback abierto: SEQ 1–7 (fuera de rango o «na» queda vacío), SUS completo con puntaje u omitido; un SUS a medias no se guarda', medio.error === 'usabilidad_incompleta' && f3.ok && f4.ok && fr[2][FH.indexOf('seq_activacion')] === 6 && fr[2][FH.indexOf('seq_interaccion')] === '' && fr[2][FH.indexOf('seq_continuidad')] === '' && fr[2][FH.indexOf('sus_puntaje')] === 100 && fr[3][FH.indexOf('sus_omitido')] === true && fr[3][FH.indexOf('sus_01')] === '' && fr[3][FH.indexOf('sus_puntaje')] === '', [medio, fr[2], fr[3]]);
  chk('2.13.0 feedback abierto: limpia correos y teléfonos, valida rol y respuesta, origen limpio', f1.ok && f2.ok && !/ana@|3001234567|300 123/.test(u[FH.indexOf('que_sirvio')]) && u[FH.indexOf('origen')] === 'qrb' && fr[1][FH.indexOf('rol')] === '' && fr[1][FH.indexOf('repetiria')] === '', fr);
  const pn = get({ view: 'panel', key: A });
  chk('2.13.0 el panel cuenta el feedback abierto aparte y lista los grupos de prueba incluidos', pn.ok && pn.feedback_abierto.n === 4 && pn.feedback_abierto.repetiria.tal_vez === 1 && pn.feedback_abierto.sus_puntaje.n === 1 && pn.feedback_abierto.seq_interaccion.media === 3 && typeof pn.grupos_prueba === 'number' && Array.isArray(pn.grupos_prueba_ids) && pn.grupos_prueba_ids.length === pn.grupos_prueba, [pn.feedback_abierto, pn.grupos_prueba]); }

// 2.9.1: «escoge tu disponibilidad» para todo el parche
{ const o9 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 3, nombre_grupo: 'Nueve', fatiga_previa: 3, disponibilidad: 'dias: sabado, domingo · franjas: tarde · fechas: 2026/11/29, 2026/11/30', nombre_pila: 'Ana', whatsapp: '+573009990051' }, cons));
  const inv9 = get({ view: 'invitacion', inv: o9.codigo_invitacion });
  chk('2.9.1 la invitación trae las fechas de quien organiza y nada personal', inv9.ok && JSON.stringify(inv9.fechas) === JSON.stringify(['2026/11/29', '2026/11/30']) && !/Ana|300999|amigos|Nueve/.test(JSON.stringify(inv9)), inv9);
  const m9 = post(Object.assign({ action: 'registrar', codigo_invitacion: o9.codigo_invitacion, fatiga_previa: 2, disponibilidad: 'dias: domingo · franjas: tarde, noche · fechas: 2026/11/30, 2026/12/06', nombre_pila: 'Beto', whatsapp: '+573009990052' }, cons));
  const m9b = post(Object.assign({ action: 'registrar', codigo_invitacion: o9.codigo_invitacion, disponibilidad: 'dias: sabado · franjas: noche · fechas: 2026/11/29 llámame al 3001234567', nombre_pila: 'Caro', whatsapp: '+573009990053' }, cons));
  const H = SHEETS.linea_base.rows[0], filas = SHEETS.linea_base.rows.filter(r => [m9.pid, m9b.pid].indexOf(r[H.indexOf('pid')]) >= 0);
  chk('2.9.1 linea_base guarda la disponibilidad de cada miembro (aunque no marque la fatiga) y borra teléfonos', m9.ok && m9b.ok && filas.length === 2 && /2026\/12\/06/.test(filas[0][H.indexOf('disponibilidad')]) && /\[número\]/.test(filas[1][H.indexOf('disponibilidad')]) && !/3001234567/.test(filas[1][H.indexOf('disponibilidad')]), filas);
  const vg9 = get({ view: 'mago', key: A }).grupos.find(g => g.grupo_id === o9.grupo_id);
  chk('2.9.1 la vista del mago trae la disponibilidad de cada persona', vg9 && vg9.miembros.length === 3 && vg9.miembros.every(m => /fechas: /.test(m.disponibilidad)) && /fechas: 2026\/11\/29, 2026\/11\/30/.test(vg9.disponibilidad), vg9 && vg9.miembros.map(m => m.disponibilidad));
  const rv = post({ action: 'revocar', pid: m9.pid });
  chk('2.9.1 revocar el consentimiento borra también su disponibilidad', SHEETS.linea_base.rows.every(r => r[H.indexOf('pid')] !== m9.pid), rv); }

// 2.9.2: términos sensibles afinados con Néstor (sin falsos positivos)
{ const q = vm.runInContext('quitarSensibles_', ctx), es = vm.runInContext('esSensible_', ctx);
  const inocentes = ['Mi amiga es enfermera', 'Trabajo en la rama judicial', 'Soy operador de cámara', 'Tenemos política de no llegar tarde', 'Somos de Jamundí'];
  chk('2.9.2 frases inocentes ya no se marcan como sensibles', inocentes.every(x => !es(x)), inocentes.filter(x => es(x)));
  const sensibles = ['Está enfermo', 'A ella la operaron hace poco', 'Es judía', 'No hablamos de partido político', 'Uno es de derecha', 'Tiene una enfermedad'];
  chk('2.9.2 siguen marcadas las que sí lo son', sensibles.every(x => es(x)), sensibles.filter(x => !es(x)));
  chk('2.9.2 se omite la frase sensible y se conserva el resto', q('Mi amiga es enfermera. Uno está enfermo, plan tranqui') === 'Mi amiga es enfermera. [dato sensible omitido], plan tranqui' || /enfermera/.test(q('Mi amiga es enfermera. Uno está enfermo, plan tranqui')) && /omitido/.test(q('Mi amiga es enfermera. Uno está enfermo, plan tranqui')), q('Mi amiga es enfermera. Uno está enfermo, plan tranqui')); }

// 2.9.3: reintentos sin duplicados
{ const base = Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 3, nombre_grupo: 'Reintento', disponibilidad: 'dias: sabado · franjas: tarde', nombre_pila: 'Rita', whatsapp: '+573009990061' }, cons);
  const nG = SHEETS.grupos.rows.length;
  const r1 = post(Object.assign({ req_id: 'req-aaaa-0001' }, base)), r2 = post(Object.assign({ req_id: 'req-aaaa-0001' }, base));
  chk('2.9.3 el mismo req_id devuelve la misma respuesta sin escribir otra vez', r1.ok && r2.ok && r2.repetido && r2.grupo_id === r1.grupo_id && SHEETS.grupos.rows.length === nG + 1, [r1, r2, SHEETS.grupos.rows.length - nG]);
  const r3 = post(Object.assign({ req_id: 'req-bbbb-0002' }, base));
  chk('2.9.3 quien organiza que reintenta con otro req_id recibe su mismo grupo', r3.ok && r3.ya_estaba && r3.grupo_id === r1.grupo_id && r3.codigo_invitacion === r1.codigo_invitacion && SHEETS.grupos.rows.length === nG + 1, r3);
  const m1 = post(Object.assign({ action: 'registrar', codigo_invitacion: r1.codigo_invitacion, nombre_pila: 'Sol', whatsapp: '+573009990062' }, cons));
  const m2 = post(Object.assign({ action: 'registrar', codigo_invitacion: r1.codigo_invitacion, nombre_pila: 'Sol', whatsapp: '3009990062' }, cons));
  chk('2.9.3 quien ya aceptó recibe su enlace personal, sin duplicarse', m1.ok && m2.ok && m2.ya_estaba && m2.pid === m1.pid && SHEETS.participantes.rows.filter(r => r[SHEETS.participantes.rows[0].indexOf('grupo_id')] === r1.grupo_id).length === 2, [m1, m2]);
  const nO = SHEETS.operacion.rows.length, op = { action: 'operacion', key: A, grupo_id: r1.grupo_id, actor: 'mago', minutos: 5, causa: 'coordinacion', req_id: 'req-cccc-0003' };
  post(op); const o2 = post(op); post(Object.assign({}, op, { req_id: 'req-cccc-0004' }));
  chk('2.9.3 los minutos manuales no se duplican al reintentar, pero sí cuentan con otro req_id', o2.repetido && SHEETS.operacion.rows.length === nO + 2, SHEETS.operacion.rows.length - nO);
  const sinRq = post(Object.assign({}, op, { req_id: undefined }));
  chk('2.9.3 sin req_id todo funciona como antes', sinRq.ok && SHEETS.operacion.rows.length === nO + 3, sinRq);
  const mc = post({ action: 'medicion_consola', key: A, grupo_id: r1.grupo_id, mago: 'QA', consola_version: 't', fallos_red: 3, fallos_timeout: 1, filas: [{ etapa: 'grupo', segundos: 30, toques: 4 }, { etapa: 'proponer', segundos: 10, toques: 2 }] });
  const HM = SHEETS.medicion_consola.rows[0], fm = SHEETS.medicion_consola.rows.slice(-2);
  chk('2.9.3 la medición guarda los fallos de red una sola vez por envío', mc.ok && fm[0][HM.indexOf('fallos_red')] === 3 && fm[0][HM.indexOf('fallos_timeout')] === 1 && fm[1][HM.indexOf('fallos_red')] === '', fm); }

// 2.5.0: ubicaciones e inventario liviano
const ub = vm.runInContext('revisarUbicaciones_', ctx)([{ id: 'A', direccion: 'Cl 5', latitud: 34516, longitud: -765320 }, { id: 'B', direccion: '', latitud: 3.45, longitud: -76.53 }, { id: 'C', direccion: 'Cra 1', latitud: 4.6, longitud: -74.1 }, { id: 'D', direccion: 'Cra 2', latitud: '', longitud: '' }]);
chk('2.5.0 probarMontaje: ubicaciones (regional, fuera de Cali, sin dirección, sin coordenadas)', /3 de 4 con dirección/.test(ub) && /1 con coordenadas leídas/.test(ub) && /1 con coordenadas fuera de Cali \(p\. ej\. C\)/.test(ub) && /1 sin coordenadas/.test(ub), ub);
const liv = get({ view: 'mago', key: A, inv: '0' });
chk('2.5.0 ?view=mago&inv=0 no envía el inventario y sí cuántos hay', liv.ok && liv.inventario === null && liv.n_inventario >= 1 && Array.isArray(liv.grupos), [liv.inventario, liv.n_inventario]);

// v2.11.0 · backend del motor (pendiente 37): view=motor, crear_plan y cerrar_reclutamiento con MOTOR_KEY, miembros_relay con RELAY_KEY
{
  const R = PROPS.RELAY_KEY;
  const o3 = post(Object.assign({ action: 'registrar', experimento: 'E2', modo: 'piloto', tipo_grupo: 'familia', n_invitados: 3, disponibilidad: 'fechas: 2026/12/05, 2026/12/06', nombre_grupo: 'Parche QA', nombre_pila: 'OrgMotor', whatsapp: '+573009990001' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: o3.codigo_invitacion, nombre_pila: 'MiembroUno', whatsapp: '+573009990002' }, cons));
  const g3 = o3.grupo_id;
  const vm1 = get({ view: 'motor', key: M, grupo_id: g3 }), gm = (vm1.grupos || [])[0] || {};
  chk('2.11.0 view=motor con MOTOR_KEY: grupo reclutando con conteos, código y tipo_grupo', vm1.ok && gm.estado === 'reclutando' && gm.n_consentidos === 2 && gm.n_invitados === 3 && gm.codigo_invitacion === o3.codigo_invitacion && gm.tipo_grupo === 'familia' && gm.miembros.length === 2 && !!gm.t_ultima_aceptacion, gm);
  const txt = JSON.stringify(get({ view: 'motor', key: M }));
  chk('2.11.0 view=motor sin nombres ni números', !/OrgMotor|MiembroUno|Parche QA|99900|3001000|nombre_pila|whatsapp/.test(txt), txt.slice(0, 200));
  chk('2.11.0 view=motor solo trae grupos E1.5', get({ view: 'motor', key: M }).grupos.every(g => SHEETS.grupos.rows.find(r => r[1] === g.grupo_id)[2] === 'E2'), null);
  chk('2.11.0 view=motor sin llave no responde', get({ view: 'motor' }).error === 'no_autorizado' && get({ view: 'motor', key: R }).error === 'no_autorizado', null);
  const cr1 = post({ action: 'cerrar_reclutamiento', key: M, grupo_id: g3 });
  chk('2.11.0 el motor no cierra un grupo incompleto y no lo excluye', cr1.error === 'faltan_personas' && get({ view: 'motor', key: M, grupo_id: g3 }).grupos[0].estado === 'reclutando', cr1);
  post(Object.assign({ action: 'registrar', codigo_invitacion: o3.codigo_invitacion, nombre_pila: 'MiembroDos', whatsapp: '+573009990003' }, cons));
  const cr2 = post({ action: 'cerrar_reclutamiento', key: M, grupo_id: g3 }), cr3 = post({ action: 'cerrar_reclutamiento', key: M, grupo_id: g3 });
  chk('2.11.0 el motor cierra el grupo completo (y repetir no cambia nada)', cr2.ok && cr2.estado === 'activo' && cr3.ok && cr3.ya_estaba, [cr2, cr3]);
  const gE1 = SHEETS.grupos.rows.find(r => r[2] === 'E1')[1];
  chk('2.11.0 el motor no cierra reclutamiento ni crea planes en E1', post({ action: 'cerrar_reclutamiento', key: M, grupo_id: gE1 }).error === 'solo_e15' && post({ action: 'crear_plan', key: M, grupo_id: gE1 }).error === 'solo_e15', null);
  const cp = post({ action: 'crear_plan', key: M, grupo_id: g3, req_id: 'qa-crear-plan-0001' }), cpR = post({ action: 'crear_plan', key: M, grupo_id: g3, req_id: 'qa-crear-plan-0001' });
  chk('2.11.0 el motor crea el plan en E1.5 (reintento con el mismo req_id no duplica)', cp.ok && cp.plan_id && cpR.repetido && cpR.plan_id === cp.plan_id, [cp, cpR]);
  const pm = get({ view: 'motor', key: M, grupo_id: g3 }).planes.find(p => p.plan_id === cp.plan_id) || {};
  chk('2.11.0 view=motor trae el plan con estado, n_llegaron y n_en_casa', pm.estado === 'borrador' && pm.n_llegaron === 0 && pm.n_en_casa === 0 && Array.isArray(pm.retro_pids) && pm.pulso_mago === false, pm);
  const ev = post({ action: 'evento', key: M, grupo_id: g3, tipo: 'grupo_creado', req_id: 'qa-grupo-creado-01' }), evh = SHEETS.eventos.rows[0];
  chk('2.11.0 evento grupo_creado del motor queda con canal E2 y sin pid', ev.ok && SHEETS.eventos.rows.slice(-1)[0][evh.indexOf('tipo')] === 'grupo_creado' && SHEETS.eventos.rows.slice(-1)[0][evh.indexOf('canal')] === 'E2', SHEETS.eventos.rows.slice(-1)[0]);
  chk('2.11.0 el motor no registra eventos en grupos de E1', post({ action: 'evento', key: M, grupo_id: gE1, tipo: 'recordatorio_org' }).error === 'solo_e15', null);
  const mr = get({ view: 'miembros_relay', key: R, grupo_id: g3 });
  chk('2.11.0 miembros_relay con RELAY_KEY: números y nombre de pila del grupo activo', mr.ok && mr.miembros.length === 3 && mr.miembros.every(x => /^\+?57300999000\d$/.test(x.whatsapp.replace(/\s/g, '')) && x.nombre_pila && x.pid) && mr.nombre === 'Parche QA', mr);
  chk('2.11.0 miembros_relay no responde con MOTOR_KEY ni ADMIN_KEY', get({ view: 'miembros_relay', key: M, grupo_id: g3 }).error === 'no_autorizado' && get({ view: 'miembros_relay', key: A, grupo_id: g3 }).error === 'vista_desconocida', null);
  chk('2.11.0 miembros_relay no sirve para E1 ni para grupos reclutando', get({ view: 'miembros_relay', key: R, grupo_id: gE1 }).error === 'solo_e15', null);
  const o4 = post(Object.assign({ action: 'registrar', experimento: 'E2', modo: 'piloto', tipo_grupo: 'amigos', n_invitados: 3, nombre_pila: 'OrgCuatro', whatsapp: '+573009990011' }, cons));
  const mr4 = get({ view: 'miembros_relay', key: R, grupo_id: o4.grupo_id });
  chk('2.12.0 miembros_relay en reclutando: solo quien organiza (D8, aceptación sola)', mr4.ok && mr4.reclutando === true && mr4.miembros.length === 1 && mr4.miembros[0].rol === 'organizador' && /^\+?573009990011$/.test(mr4.miembros[0].whatsapp), mr4);
  const r4 = SHEETS.grupos.rows.find(r => r[1] === o4.grupo_id), gh = SHEETS.grupos.rows[0];
  const antesEstado = r4[gh.indexOf('estado')]; r4[gh.indexOf('estado')] = 'excluido';
  chk('2.12.0 miembros_relay no responde para un grupo excluido', get({ view: 'miembros_relay', key: R, grupo_id: o4.grupo_id }).error === 'grupo_no_elegible:excluido', null);
  r4[gh.indexOf('estado')] = antesEstado;
  PROPS.RELAY_KEY = M;
  chk('2.11.0 RELAY_KEY igual a MOTOR_KEY no vale', get({ view: 'miembros_relay', key: M, grupo_id: g3 }).error === 'no_autorizado', null);
  PROPS.RELAY_KEY = R;
}

// 2.14.0 (grp.G5): parche de E1.5 completo → aviso a n8n con solo el código; E1 y parches incompletos no avisan
{ const fx = ctx.UrlFetchApp.fetch, hooks = [], c14 = []; ctx.MailApp = { sendEmail: (to, a, b) => c14.push([a, b]), getRemainingDailyQuota: () => 100 }; PROPS.NOTIFICAR_A = 'equipo@qa';
  ctx.UrlFetchApp.fetch = (u, o) => { if (/hook-qa/.test(u)) { hooks.push([u, o]); return { getResponseCode: () => 200, getContentText: () => '{}' }; } return fx(u, o); };
  PROPS.MOTOR_HOOK_URL = 'https://n8n.qa/webhook/hook-qa'; PROPS.MOTOR_HOOK_KEY = 'hook-key-qa-1234567890';
  const h1 = post(Object.assign({ action: 'registrar', experimento: 'E2', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 3, nombre_pila: 'Hana', whatsapp: '+573009990071' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: h1.codigo_invitacion, nombre_pila: 'Hugo', whatsapp: '+573009990072' }, cons));
  chk('2.14.0 parche E1.5 incompleto (2 de 3) no avisa al motor', hooks.length === 0, hooks.length);
  post(Object.assign({ action: 'registrar', codigo_invitacion: h1.codigo_invitacion, nombre_pila: 'Hilda', whatsapp: '+573009990073' }, cons));
  const b14 = hooks[0] && JSON.parse(hooks[0][1].payload);
  chk('2.14.0 parche E1.5 completo avisa una vez al motor con solo el código y la cabecera', hooks.length === 1 && b14.grupo_id === h1.grupo_id && Object.keys(b14).sort().join() === 'evento,grupo_id' && hooks[0][1].headers['X-Sintonia-Hook'] === PROPS.MOTOR_HOOK_KEY && !/Hana|Hugo|Hilda|300999/.test(hooks[0][1].payload), hooks.map(h => h[1].payload));
  chk('2.14.0 el correo de «ya aceptaron todos» dice que el motor está creando el grupo', /motor ya está creando/.test(c14[c14.length - 1][1]), c14.map(c => c[1]));
  const e14 = post(Object.assign({ action: 'registrar', experimento: 'E1', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 2, nombre_pila: 'Ines', whatsapp: '+573009990074' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: e14.codigo_invitacion, nombre_pila: 'Ivan', whatsapp: '+573009990075' }, cons));
  chk('2.14.0 un parche de E1 completo no avisa al motor', hooks.length === 1, hooks.length);
  ctx.UrlFetchApp.fetch = (u, o) => { if (/hook-qa/.test(u)) throw new Error('caido'); return fx(u, o); };
  const h2 = post(Object.assign({ action: 'registrar', experimento: 'E2', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 2, nombre_pila: 'Jaz', whatsapp: '+573009990076' }, cons));
  const y2 = post(Object.assign({ action: 'registrar', codigo_invitacion: h2.codigo_invitacion, nombre_pila: 'Jon', whatsapp: '+573009990077' }, cons));
  chk('2.14.0 si n8n no responde, la aceptación igual queda y el correo pide el formulario', y2.ok && /no recibió el aviso \(error\)/.test(c14[c14.length - 1][1]), [y2, c14[c14.length - 1]]);
  PROPS.MOTOR_HOOK_KEY = PROPS.MOTOR_KEY;
  const h3 = post(Object.assign({ action: 'registrar', experimento: 'E2', modo: 'prueba', tipo_grupo: 'amigos', n_invitados: 2, nombre_pila: 'Kai', whatsapp: '+573009990078' }, cons));
  post(Object.assign({ action: 'registrar', codigo_invitacion: h3.codigo_invitacion, nombre_pila: 'Kim', whatsapp: '+573009990079' }, cons));
  chk('2.14.0 MOTOR_HOOK_KEY igual a MOTOR_KEY no se usa', /hook_mal_configurado/.test(c14[c14.length - 1][1]), c14[c14.length - 1]);
  ctx.UrlFetchApp.fetch = fx; delete PROPS.MOTOR_HOOK_URL; delete PROPS.MOTOR_HOOK_KEY; delete PROPS.NOTIFICAR_A;
}

// 2.14.1 (pendiente 74): candado de 30 s, Gemini fuera del candado y respuesta «ocupado»
{ let held = false, falla = false, fetchConLock = null; const esperas = [];
  const lk0 = ctx.LockService.getScriptLock, fx = ctx.UrlFetchApp.fetch;
  ctx.LockService.getScriptLock = () => ({ waitLock: ms => { esperas.push(ms); if (falla) throw new Error('Lock timeout'); held = true; }, releaseLock: () => { held = false; } });
  const tres = () => resp([{ tipo: 'exacta', titulo: 'A', paradas_ids: ['INV-01'] }, { tipo: 'intermedia', titulo: 'B', paradas_ids: ['INV-02'] }, { tipo: 'diferente', titulo: 'C', paradas_ids: ['INV-01', 'INV-02'] }]);
  ctx.UrlFetchApp.fetch = () => { fetchConLock = held; return tres(); };
  const r1 = post({ action: 'proponer_ia', key: A, plan_id: p4.plan_id, restricciones: 'x' });
  chk('2.14.1 proponer_ia llama a Gemini sin el candado y lo espera 30 s', r1.ok && fetchConLock === false && esperas.length >= 2 && esperas.every(m => m === 30000), { r1, fetchConLock, esperas });
  const P = SHEETS.planes, ie = P.rows[0].indexOf('estado'), fila = P.rows.find(r => r[P.rows[0].indexOf('plan_id')] === p4.plan_id), antes = fila[ie];
  ctx.UrlFetchApp.fetch = () => { fila[ie] = 'cancelado'; return tres(); };
  const r2 = post({ action: 'proponer_ia', key: A, plan_id: p4.plan_id, restricciones: 'x' });
  chk('2.14.1 si el plan cambió mientras Gemini respondía, no escribe', !r2.ok && r2.error === 'plan_cambio' && fila[ie] === 'cancelado', r2);
  fila[ie] = antes;
  falla = true; const r3 = post({ action: 'feedback_abierto', texto: 'hola' });
  chk('2.14.1 candado vencido responde «ocupado» y pide reintentar', r3.ok === false && r3.error === 'ocupado' && r3.reintentar === true, r3);
  falla = false; ctx.UrlFetchApp.fetch = () => { falla = true; return tres(); };
  const r4 = post({ action: 'proponer_ia', key: A, plan_id: p4.plan_id, restricciones: 'x' });
  chk('2.14.1 si el candado no vuelve después de Gemini, responde «ocupado»', r4.error === 'ocupado' && r4.reintentar === true, r4);
  falla = false; ctx.LockService.getScriptLock = lk0; ctx.UrlFetchApp.fetch = fx; }

// 2.14.3 · encuesta de cierre pública (retro.html sin enlace personal)
{ const susOk = {}; for (let i = 1; i <= 10; i++) susOk['sus_' + (i < 10 ? '0' + i : i)] = 4;
  const base = { action: 'retro_publica', autoriza_datos: true, mayor_18: true };
  const sinA = post({ action: 'retro_publica', repetiria: 'si', mayor_18: true });
  const bot = post(Object.assign({ web: 'http://spam', repetiria: 'si' }, base));
  const vac = post(Object.assign({ comentario: '   ' }, base));
  const medio = post(Object.assign({ confort_bot: 4, sus_01: 4 }, base));
  const n0 = (SHEETS.retro_publica ? SHEETS.retro_publica.rows.length : 0);
  const r1 = post(Object.assign({ rol: 'organizador', fatiga_post: 2, carga_organizador: 5, satisfaccion_plan: 4, sentimiento: 'contento', seq_activacion: 6, seq_interaccion: 9,
    confort_bot: 5, repetiria: 'tal_vez', suscripcion: 'si', quien_paga: 'organiza', parches: '2', muy_barato: 3000, barato: 8000, caro: 15000, muy_caro: 25000, preventa: true,
    que_agregaria: 'Escríbanme a ana@x.co', comentario: 'Bien', origen: 'qr<b>' }, susOk, base));
  const r2 = post(Object.assign({ rol: 'hacker', carga_organizador: 5, suscripcion: 'no', muy_barato: 3000, preventa: true, sus_omitido: true, sus_01: 5, repetiria: 'no' }, base));
  const H = SHEETS.retro_publica.rows[0], fr = SHEETS.retro_publica.rows.slice(1), c = k => H.indexOf(k), u = fr[fr.length - 2], v = fr[fr.length - 1];
  chk('2.14.3 retro pública: sin autorizaciones no guarda; el campo trampa no guarda; vacía o SUS a medias se rechazan',
    !sinA.ok && sinA.error === 'faltan_autorizaciones' && bot.ok && vac.error === 'feedback_vacio' && medio.error === 'usabilidad_incompleta' && n0 === SHEETS.retro_publica.rows.length - 2, { sinA, bot, vac, medio, n0, n: fr.length });
  chk('2.14.3 retro pública guarda la encuesta completa en una fila (SEQ fuera de rango vacío, SUS 50, precios, sin correos)',
    r1.ok && u[c('rol')] === 'organizador' && u[c('carga_organizador')] === 5 && u[c('seq_activacion')] === 6 && u[c('seq_interaccion')] === '' && u[c('sus_puntaje')] === 50 &&
    u[c('confort_bot')] === 5 && u[c('suscripcion')] === 'si' && u[c('caro')] === 15000 && u[c('preventa')] === true && String(u[c('que_agregaria')]).indexOf('@') < 0 && u[c('origen')] === 'qrb', u);
  chk('2.14.3 retro pública: rol inválido sin carga, «No la pagaría» sin precios ni preventa, SUS omitido',
    r2.ok && v[c('rol')] === '' && v[c('carga_organizador')] === '' && v[c('muy_barato')] === '' && v[c('preventa')] === false && v[c('sus_omitido')] === true && v[c('sus_puntaje')] === '', v); }

// 2.14.4 · precio en el feedback abierto (piloto/opina.html), en la misma fila
{ const base = { action: 'feedback_abierto', autoriza_datos: true, mayor_18: true };
  const FH = SHEETS.feedback_abierto.rows[0], c = k => FH.indexOf(k), n0 = SHEETS.feedback_abierto.rows.length;
  const p1 = post(Object.assign({ rol: 'organiza', repetiria: 'si', suscripcion: 'tal_vez', quien_paga: 'dividimos', parches: '3_mas', muy_barato: '2000', barato: 6000, caro: 12000, muy_caro: 20000, preventa: true }, base));
  const p2 = post(Object.assign({ repetiria: 'no', suscripcion: 'no', quien_paga: 'nadie', parches: '1', muy_barato: 3000, barato: 5000, caro: 9000, muy_caro: 15000, preventa: true }, base));
  const p3 = post(Object.assign({ suscripcion: 'si' }, base));
  const p4 = post(Object.assign({ que_sirvio: 'Rápido', suscripcion: 'quizas', quien_paga: 'el_jefe', parches: '7', muy_barato: 'mil' }, base));
  const fr = SHEETS.feedback_abierto.rows.slice(n0), [a, b, d, e] = fr;
  chk('2.14.4 feedback abierto: las 8 columnas de precio van al final del esquema (no corren las filas que ya hay)',
    FH.slice(-8).join('|') === 'suscripcion|quien_paga|parches|muy_barato|barato|caro|muy_caro|preventa' && FH.indexOf('aviso_version') === FH.length - 9, FH.slice(-9));
  chk('2.14.4 feedback abierto guarda el precio en la misma fila (Sí o Tal vez: precios y preventa)',
    p1.ok && fr.length === 4 && a[c('suscripcion')] === 'tal_vez' && a[c('quien_paga')] === 'dividimos' && a[c('parches')] === '3_mas' && a[c('muy_barato')] === 2000 && a[c('muy_caro')] === 20000 && a[c('preventa')] === true && a[c('repetiria')] === 'si', a);
  chk('2.14.4 feedback abierto: «No» la pagaría, sin precios ni preventa; quién paga y parches sí',
    p2.ok && b[c('suscripcion')] === 'no' && ['muy_barato', 'barato', 'caro', 'muy_caro'].every(k => b[c(k)] === '') && b[c('preventa')] === false && b[c('quien_paga')] === 'nadie' && b[c('parches')] === '1', b);
  chk('2.14.4 feedback abierto: solo el precio ya cuenta como contenido; valores fuera de lista quedan vacíos',
    p3.ok && d[c('suscripcion')] === 'si' && d[c('preventa')] === false && p4.ok && e[c('suscripcion')] === '' && e[c('quien_paga')] === '' && e[c('parches')] === '' && e[c('muy_barato')] === '', [d, e]); }

const opPre = SHEETS.operacion.rows.length, sesPre = SHEETS.sesiones.rows.length;
const lim = post({ action: 'limpiar_registros', key: A, confirmar: 'EMPEZAR PILOTO' });
chk('2.7.2 Empezar piloto real conserva minutos y sesiones del mago', lim.ok && opPre > 2 && sesPre > 2 && SHEETS.operacion.rows.length === opPre && SHEETS.sesiones.rows.length === sesPre && !('operacion' in lim.borradas), [opPre, sesPre, SHEETS.operacion.rows.length, SHEETS.sesiones.rows.length]);
chk('2.9.0 Empezar piloto real conserva la lista de espera', SHEETS.lista_espera.rows.length === 2, SHEETS.lista_espera.rows.length);
chk('Empezar piloto real limpia (incluye usabilidad y decisiones)', lim.ok && SHEETS.usabilidad.rows.length <= 2 && SHEETS.inventario.rows.length === 3 && SHEETS.decisiones.rows.length <= 2, lim.borradas);
console.log(res.map(r => r.join(' · ')).join('\n'));
console.log('\n' + res.filter(r => r[0] === 'OK ').length + ' de ' + res.length + ' OK');
const vmL = get({ view: 'mago', key: A }), pnL = get({ view: 'panel', key: A });
console.log('POST-LIMPIEZA grupos:', JSON.stringify(vmL.grupos), 'planes:', (vmL.planes || []).length, 'panel ok:', pnL.ok);
