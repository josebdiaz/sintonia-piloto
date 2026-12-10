/**
 * Sintonía · Piloto v2.14.4 — backend en Google Apps Script
 * E1 (WhatsApp + mago) y E1.5 (WhatsApp automatizado). Historial de versiones: CHANGELOG.md del repositorio.
 *
 * Desplegar: pegar este archivo completo, correr probarMontaje() si hay hojas o columnas nuevas, e Implementar → «Nueva versión».
 * Zona horaria del proyecto: America/Bogota (la hora_encuentro se interpreta en esa zona).
 *
 * Seguridad
 *   - Las escrituras de participantes (POST) son abiertas; las acciones del equipo exigen ADMIN_KEY (MOTOR_KEY para el motor E1.5).
 *   - Las lecturas con datos (mago, panel) exigen ADMIN_KEY. La vista pública del plan solo muestra opciones y conteos.
 *   - El motor lee view=motor (solo E1.5, sin nombres ni números). Solo el relay lee números: view=miembros_relay con RELAY_KEY.
 *   - Nombre de pila y WhatsApp van solo en 'contactos'; el resto usa ids seudónimos.
 *   - Las preferencias con datos sensibles se guardan sin esa frase (TERMINOS_SENSIBLES_).
 *
 * Reglas del piloto (I1–I9): línea base por grupo · denominador n_invitados · minutos humanos · versionado de cambios ·
 *   carga del organizador solo de quien organiza · la IA elige del inventario verificado · modo prueba dentro del análisis y marcado (dec. 4/12) ·
 *   sin flujo individual · un grupo con un retiro o sin consentimiento completo queda desestimado.
 *
 * Propiedades del script
 *   SHEET_ID, ADMIN_KEY, MOTOR_KEY, RELAY_KEY (relay de E1.5; distinta de las otras dos), GEMINI_API_KEY, GEMINI_MODEL, PRICE_IN_PER_M, PRICE_OUT_PER_M (USD por millón de tokens)
 *   AVISO_VERSION (hoy v2-2026-11) · TOLERANCIA_MIN (llegada a tiempo; 15 por defecto) · COSTO_HORA_HUMANA_COP (opcional)
 *   NOTIFICAR_A (correos del equipo, separados por coma) · AVISO_POR_ACEPTACION («no» lo apaga) · CUPO_ABIERTO («si»/«no»; «no» por defecto)
 */

var PROMPT_VERSION = 'p2-2026-11';
var MAX_GRUPO = 8;

/* ============================== Esquema ============================== */

var SHEETS = {
  participantes:    ['ts','pid','grupo_id','rol','experimento','autoriza_datos','optin_whatsapp','mayor_18','consent_investigacion','aviso_version','estado','consent_metodo'],
  contactos:        ['ts','pid','nombre_pila','whatsapp'],
  grupos:           ['ts','grupo_id','experimento','modo','organizador_pid','codigo_invitacion','tipo_grupo','tamano_grupo','n_invitados','estado','motivo','version','nombre'],
  linea_base_grupo: ['ts','grupo_id','tipo_grupo','tamano_grupo','planes_realizados_mes','planes_fallidos_mes','quien_organiza','fatiga_previa_org','disponibilidad','origen'],
  linea_base:       ['ts','pid','grupo_id','fatiga_previa','disponibilidad'],   // + disponibilidad de cada persona
  preferencias:     ['ts','pid','grupo_id','resumen'],
  inventario:       ['id','categoria','nombre','zona','direccion','costo_aprox','horario','duracion','acceso','apto_para','fuente','verificado_el','estado','telefono_para_llamar'],
  planes:           ['ts','plan_id','grupo_id','experimento','ronda','version','estado','opciones_json','elegida','t_propuesto','t_publicado','t_cerrado','hora_encuentro','n_invitados','n_consentidos','n_apuntados','n_asistentes','causa_caida','nota','failover'],
  votos:            ['ts','plan_id','pid','opcion','veto'],
  eventos:          ['ts','plan_id','grupo_id','pid','tipo','canal','nota'],
  operacion:        ['ts','plan_id','grupo_id','experimento','actor','minutos','causa','nota'],
  cambios:          ['ts','experimento','version','descripcion','registrado_por'],
  bitacora:         ['ts','accion','detalle','respaldo_url','registrado_por'],   // reinicios de la hoja
  tokens:           ['ts','plan_id','grupo_id','uso','modelo','prompt_version','tokens_in','tokens_out','costo_usd'],
  retro:            ['ts','plan_id','pid','rol','fatiga_post','carga_organizador','satisfaccion_plan','valor_final','repetiria','confort_bot','sentimiento_autodeclarado','que_agregaria','comentario'],
  wtp:              ['ts','pid','grupo_id','muy_barato','barato','caro','muy_caro','preventa','plan_id','rol','suscripcion','quien_paga','parches'],   // + plan_id, rol y 3 preguntas
  // usabilidad (fuera de I4). SEQ 1–7 por momento; SUS 1–5 × 10 → sus_puntaje 0–100. toma: con_pulso | diferida
  usabilidad:       ['ts','plan_id','pid','grupo_id','rol','experimento','ronda','toma','dias_desde_encuentro','seq_activacion','seq_interaccion','seq_continuidad',
                     'sus_01','sus_02','sus_03','sus_04','sus_05','sus_06','sus_07','sus_08','sus_09','sus_10','sus_puntaje','sus_omitido'],
  // mago in / mago off. Una fila por sesión; al cerrarla se suma a 'operacion' con causa 'sesion'
  sesiones:         ['ts','sesion_id','experimento','grupo_id','plan_id','mago','inicio','fin','minutos','estado'],
  // una fila por ronda de votación (no por persona). resultado: índice de la opción ganadora, 'ninguna' o 'mas_opciones'
  decisiones:       ['ts','plan_id','grupo_id','experimento','ronda_votacion','resultado','votaron','total','votos_opciones','cualquiera','ninguna','nota'],
  // carga y usabilidad de la consola para quien opera (después de cada plan). TLX sin ponderar: promedio de 6 escalas 0–100
  pulso_mago:       ['ts','plan_id','grupo_id','experimento','ronda','mago','consola_version','sus_01','sus_02','sus_03','sus_04','sus_05','sus_06','sus_07','sus_08','sus_09','sus_10','sus_puntaje',
                     'tlx_mental','tlx_fisica','tlx_temporal','tlx_desempeno','tlx_esfuerzo','tlx_frustracion','tlx_raw','comentario'],
  // lo que mide la propia consola, por etapa del mapa (grupo, proponer, decidir, dia, cierre)
  medicion_consola: ['ts','plan_id','grupo_id','experimento','mago','consola_version','etapa','segundos_activos','toques','scroll_px','fallos_red','fallos_timeout'],   // + fallos
  // quien escanea el QR cuando el piloto no tiene cupo. Datos de contacto con autorización; nada de respuestas de investigación
  lista_espera:     ['ts','espera_id','nombre_pila','whatsapp','tamano_grupo','origen','autoriza_datos','mayor_18','aviso_version','estado'],
  // 2.13.0 · feedback abierto (piloto/opina.html): enlace público, sin pid ni grupo. Fuente aparte de E1/E1.5; sin nombres ni números
  feedback_abierto: ['ts','feedback_id','rol','repetiria','que_sirvio','que_cambiaria','seq_activacion','seq_interaccion','seq_continuidad',
                     'sus_01','sus_02','sus_03','sus_04','sus_05','sus_06','sus_07','sus_08','sus_09','sus_10','sus_puntaje','sus_omitido','origen','mayor_18','autoriza_datos','aviso_version',
                     // 2.14.4 · precio de opina.html, al final para no correr las filas que ya hay (probarMontaje agrega los encabezados)
                     'suscripcion','quien_paga','parches','muy_barato','barato','caro','muy_caro','preventa'],
  // 2.14.3 · encuesta de cierre pública (piloto/retro.html sin enlace personal): la misma encuesta, sin pid ni grupo. Fuente aparte de E1/E1.5
  retro_publica:    ['ts','respuesta_id','rol','fatiga_post','carga_organizador','satisfaccion_plan','sentimiento','seq_activacion','seq_interaccion',
                     'confort_bot','repetiria','sus_01','sus_02','sus_03','sus_04','sus_05','sus_06','sus_07','sus_08','sus_09','sus_10','sus_puntaje','sus_omitido',
                     'suscripcion','quien_paga','parches','muy_barato','barato','caro','muy_caro','preventa','que_agregaria','comentario',
                     'origen','mayor_18','autoriza_datos','aviso_version']
};

var TIPOS_GRUPO  = ['amigos','familia','pareja','trabajo','otro'];
var TIPOS_EVENTO = ['activacion','recordatorio','me_apunto','no_puedo','salida_sugerida','checkpoint_llegada','llego_casa','cuenta','mensaje_mago','plan_caido','salir','cambio_canal',
  'msg_ingreso','msg_opciones','msg_confirmado','msg_retro',
  'msg_evento','msg_hoy','msg_checkpoint','msg_todos','msg_en_casa',
  'grupo_creado','invitacion_enviada','recordatorio_org'];   // v2.11.0: creación del grupo y recordatorio de aceptación en E1.5 (sin números)   // más mensajes del recorrido del mago   // mensajes del mago marcados como enviados (para el recorrido de la consola)
var EVENTOS_PARTICIPANTE = ['me_apunto', 'no_puedo', 'checkpoint_llegada', 'llego_casa', 'salir'];   // lo único que un participante registra por sí mismo
var ACTORES      = ['mago','soporte','tecnico','motor'];   // motor = n8n
var CAUSAS       = ['sesion','coordinacion','redactar_mensaje','resolver_duda','cambio_plan','recordatorio','falla_tecnica','seguridad','otro'];
var CAUSAS_CAIDA = ['trafico','lluvia','agenda','costo','desinteres','imprevisto','otro'];   // S9 y capa 2; sin causas de salud (dato sensible)

/* ============================== Utilidades ============================== */

function prop_(k, def) { var v = PropertiesService.getScriptProperties().getProperty(k); return (v === null || v === '') ? def : v; }
/* velocidad: la hoja, cada pestaña y sus filas se leen una sola vez por consulta. Cualquier escritura descarta la copia de esa pestaña. */
var MEMO_ = { ss: null, sh: {}, rows: {} };
function memoReset_() { MEMO_ = { ss: null, sh: {}, rows: {} }; }
function memoSoltar_(name) { if (name) delete MEMO_.rows[name]; else MEMO_.rows = {}; }
function ss_() { return MEMO_.ss || (MEMO_.ss = SpreadsheetApp.openById(prop_('SHEET_ID'))); }
function sheet_(name) {
  if (MEMO_.sh[name]) return MEMO_.sh[name];
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(SHEETS[name]); sh.setFrozenRows(1); }
  else if (sh.getLastRow() === 0) { sh.appendRow(SHEETS[name]); sh.setFrozenRows(1); }
  MEMO_.sh[name] = sh;
  return sh;
}
/** Compara el encabezado de cada hoja con el esquema. Si la hoja no tiene datos, lo reescribe; si tiene datos, solo avisa. */
function revisarEncabezados_() {
  var avisos = [];
  Object.keys(SHEETS).forEach(function (n) {
    var sh = sheet_(n), want = SHEETS[n], have = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].filter(function (x) { return x !== ''; });
    if (have.join('|') === want.join('|')) return;
    if (n === 'inventario' && want.every(function (c) { return have.indexOf(c) >= 0; })) { avisos.push('ℹ️ inventario: las ' + want.length + ' columnas del código están (en otro orden' + (have.length > want.length ? ', con ' + (have.length - want.length) + ' extra' : '') + '). El código lee por nombre y nunca escribe en esta hoja.'); return; }
    if (have.length > want.length && have.slice(0, want.length).join('|') === want.join('|')) { avisos.push('ℹ️ ' + n + ': ' + (have.length - want.length) + ' columnas extra al final (se conservan; el código lee por nombre)'); return; }   // inventario ampliado
    if (have.length < want.length && want.slice(0, have.length).join('|') === have.join('|')) {   // solo faltan columnas nuevas al final
      sh.getRange(1, have.length + 1, 1, want.length - have.length).setValues([want.slice(have.length)]); avisos.push('🔧 ' + n + ': columnas nuevas agregadas al final'); return; }
    if (sh.getLastRow() <= 1) { sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), want.length)).clearContent(); sh.getRange(1, 1, 1, want.length).setValues([want]); avisos.push('🔧 ' + n + ': encabezado actualizado'); }
    else avisos.push('❌ ' + n + ': el encabezado no coincide y ya hay datos. Borra esas filas de prueba o la hoja y vuelve a correr probarMontaje.');
  });
  memoSoltar_();
  return avisos;
}
function append_(name, obj) {
  memoSoltar_(name);
  sheet_(name).appendRow(SHEETS[name].map(function (c) { return c === 'ts' ? new Date() : (obj[c] === undefined ? '' : obj[c]); }));
}
function rows_(name) {
  if (MEMO_.rows[name]) return MEMO_.rows[name].map(function (o) { return Object.assign({}, o); });
  var v = sheet_(name).getDataRange().getValues(), h = v[0], out = [];
  for (var i = 1; i < v.length; i++) { if (v[i].every(function (x) { return x === '' || x === null; })) continue;   // ignora la fila vacía que deja «Empezar piloto real»
    var o = {}; for (var j = 0; j < h.length; j++) o[h[j]] = v[i][j]; o._row = i + 1; out.push(o); }
  MEMO_.rows[name] = out;
  return out.map(function (o) { return Object.assign({}, o); });
}
function updateRow_(name, rowNum, patch) {
  memoSoltar_(name);
  var sh = sheet_(name), cols = SHEETS[name];
  Object.keys(patch).forEach(function (k) { var c = cols.indexOf(k); if (c >= 0) sh.getRange(rowNum, c + 1).setValue(patch[k]); });
}
function deleteWhere_(name, fn) {   // borra de abajo hacia arriba para no correr índices
  var r = rows_(name).filter(fn).map(function (x) { return x._row; }).sort(function (a, b) { return b - a; });
  memoSoltar_(name);
  r.forEach(function (n) { sheet_(name).deleteRow(n); });
  return r.length;
}
function id_(p) { return p + '_' + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function code_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase(); }
function str_(v, max) { return String(v === undefined || v === null ? '' : v).slice(0, max || 500); }
function int_(v) { var n = parseInt(v, 10); return isNaN(n) ? '' : n; }
function bool_(v) { return v === true || v === 'true' || v === 1 || v === '1'; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/** correo al equipo (propiedad NOTIFICAR_A). Nunca lleva nombres ni números de participantes. */
var NOTIFICAR_A_POR_DEFECTO = '';   // correo(s) del equipo, separados por coma. La propiedad NOTIFICAR_A, si existe, manda sobre esto.
function notificarA_() { return prop_('NOTIFICAR_A', NOTIFICAR_A_POR_DEFECTO); }
function avisarEquipo_(asunto, cuerpo) {
  var to = notificarA_(); if (!to || typeof MailApp === 'undefined') return;
  try { MailApp.sendEmail(to, asunto, cuerpo); } catch (x) { Logger.log('aviso no enviado: ' + x); }
}
function isAdmin_(k) { var a = prop_('ADMIN_KEY', ''); return a !== '' && String(k || '') === a; }
function isMotor_(k) { var m = prop_('MOTOR_KEY', ''); return m !== '' && String(k || '') === m; }
/** v2.11.0 · llave del relay (grp.G3). No vale si coincide con ADMIN_KEY o MOTOR_KEY: n8n nunca debe poder leer números. */
function isRelay_(k) { var r = prop_('RELAY_KEY', ''); return r !== '' && r !== prop_('ADMIN_KEY', '') && r !== prop_('MOTOR_KEY', '') && String(k || '') === r; }
var MOTOR_ACCIONES = ['evento', 'operacion', 'proponer_ia', 'publicar_plan', 'cerrar_plan', 'redactar_ia', 'reabrir_opciones', 'crear_plan', 'cerrar_reclutamiento'];   // v2.11.0: + crear_plan y cerrar_reclutamiento (solo E1.5, con guarda)   // + reabrir_opciones (ronda 2 en E1.5)   // lo único que el motor puede hacer con MOTOR_KEY
function findOne_(name, key, val) { var r = rows_(name); for (var i = 0; i < r.length; i++) if (String(r[i][key]) === String(val)) return r[i]; return null; }
function activos_(gid) { return rows_('participantes').filter(function (p) { return p.grupo_id === gid && p.estado === 'activo'; }); }
/** ¿ese celular ya está activo en el grupo? Compara los últimos 10 dígitos (se guarda como +57…). */
function telEnGrupo_(gid, tel) {
  var act = {}; activos_(gid).forEach(function (p) { act[p.pid] = true; });
  var t = String(tel).replace(/\D/g, '').slice(-10);
  return rows_('contactos').some(function (c) { return act[c.pid] && String(c.whatsapp).replace(/\D/g, '').slice(-10) === t; });
}
function escala_(v) { var n = int_(v); return (n !== '' && n >= 1 && n <= 5) ? n : ''; }   // escalas 1–5; fuera de rango queda vacío
/** términos que delatan datos sensibles (salud, religión, política, orientación sexual). Se compara sin tildes y por inicio de palabra.
 *  El alcohol y la comida no están: «no toma», «vegetariano» o «sin alcohol» son restricciones del plan. Debe coincidir con S.SENSIBLE (sintonia.js). */
var TERMINOS_SENSIBLES_ = ['diabet', 'hipertens', 'cancer', 'vih', 'sida', 'epilep', 'asma', 'depresi', 'ansiedad', 'bipolar', 'esquizofren', 'autis', 'tdah',
  'embaraz', 'enfermedad', 'enfermo ', 'enferma ', 'enfermos ', 'enfermas ', 'diagnost', 'medicament', 'pastilla', 'terapia', 'psiquiatr', 'psicolog', 'alergi', 'alergic', 'celiac', 'cirugi', 'operado ', 'operada ', 'me operaron', 'lo operaron', 'la operaron', 'discapacid',
  'religi', 'catolic', 'cristiano', 'cristiana', 'evangel', 'adventist', 'judio', 'judia', 'judaism', 'musulman', 'testigo de jehov', 'mormon', 'ateo', 'atea',
  'partido politic', 'ideologia politic', 'opinion politic', 'politica partidista', 'politicamente', 'izquierdista', 'derechista', 'de izquierda ', 'de derecha ', 'petrist', 'uribist', 'partido liberal', 'partido conservador', 'pacto historico', 'centro democratico',
  'gay', 'lesbi', 'bisexual', 'homosex', 'orientacion sexual', 'lgbt', 'trans'];
function sinTildes_(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function esSensible_(frase) { var t = ' ' + sinTildes_(frase).replace(/[^a-z0-9ñ ]/g, ' ') + ' '; return TERMINOS_SENSIBLES_.some(function (k) { return t.indexOf(' ' + k) >= 0 && (k !== 'trans' || / trans /.test(t)); }); }
/** la frase (entre comas, puntos o saltos de línea) que mencione un dato sensible se reemplaza; el resto de la preferencia se conserva. */
function quitarSensibles_(s) {
  var partes = String(s).split(/([.,;:!?\n]+)/), out = [], omitida = false;
  partes.forEach(function (x) { if (/^[.,;:!?\n]+$/.test(x)) { out.push(x); return; } if (x.trim() && esSensible_(x)) { if (!omitida) out.push(' [dato sensible omitido]'); omitida = true; } else { out.push(x); omitida = false; } });
  return out.join('').replace(/\s+([.,;:])/g, '$1').replace(/[,;:]+\s*([.!?])/g, '$1').replace(/([.,;:])\1+/g, '$1').trim();
}
/** Minimización: las preferencias no deben traer correos, teléfonos ni documentos. */
function limpiar_(s) {
  return String(s).replace(/[^\s@]+@[^\s@]+/g, '[correo]')
    .replace(/\+?\d[\d\s.-]{5,}\d/g, function (m) { return m.replace(/\D/g, '').length >= 7 ? '[número]' : m; });   // 7+ dígitos = teléfono o documento; precios como 50.000 se conservan
}
/** 'YYYY-MM-DD HH:mm' o ISO → Date (zona del proyecto). Devuelve '' si no es válida. */
function fecha_(v) { if (!v) return ''; var d = new Date(String(v).trim().replace(' ', 'T')); return isNaN(d.getTime()) ? '' : d; }

/* ============================== POST ============================== */

/** v2.14.1 (pendiente 74): el candado de doPost se espera hasta 30 s y se suelta mientras se espera a Gemini. */
var ESPERA_CANDADO_MS = 30000;
var LOCK_ = null;
function tomarCandado_(lock) { try { lock.waitLock(ESPERA_CANDADO_MS); return true; } catch (x) { return false; } }
/** corre fn sin el candado (una llamada larga que no escribe, como Gemini) y lo vuelve a tomar antes de seguir.
 *  Al volver, la memoria de hojas se descarta: quien llama debe releer lo que vaya a escribir. */
function sinCandado_(fn) {
  if (!LOCK_) return fn();
  try { SpreadsheetApp.flush(); } catch (x) {}
  LOCK_.releaseLock();
  try { return fn(); }
  finally { if (!tomarCandado_(LOCK_)) throw new Error('ocupado'); memoReset_(); }
}
var OCUPADO_ = { ok: false, error: 'ocupado', reintentar: true };

function doPost(e) {
  memoReset_();
  var lock = LockService.getScriptLock();
  LOCK_ = lock;
  try {
    if (!tomarCandado_(lock)) return json_(OCUPADO_);   // antes: 10 s y el texto de Apps Script
    var d = JSON.parse(e.postData.contents || '{}');
    var H = {
      registrar: registrar_, cerrar_reclutamiento: cerrarReclutamiento_, crear_plan: crearPlan_,
      proponer_ia: proponerIA_, publicar_plan: publicarPlan_, votar: votar_, cerrar_plan: cerrarPlan_, marcar_caido: marcarCaido_, corregir_plan: corregirPlan_, marcar_failover: marcarFailover_,
      evento: evento_, operacion: operacion_, registrar_cambio: registrarCambio_, redactar_ia: redactarIA_,
      retro: retro_, wtp: wtp_, usabilidad: usabilidad_, revocar: revocar_, sesion_mago: sesionMago_, limpiar_registros: limpiarRegistros_,
      reabrir_opciones: reabrirOpciones_,
      pulso_mago: pulsoMago_, medicion_consola: medicionConsola_,
      lista_espera: listaEspera_, feedback_abierto: feedbackAbierto_, retro_publica: retroPublica_
    };
    var a = String(d.action || '');
    if (!H[a]) return json_({ ok: false, error: 'accion_desconocida' });
    if (isMotor_(d.key) && MOTOR_ACCIONES.indexOf(a) >= 0) { d.key = prop_('ADMIN_KEY', ''); d.por_motor = true; }   // el motor actúa solo en su lista
    // un reintento con el mismo req_id devuelve la respuesta ya dada, sin escribir otra vez
    var rq = IDEMPOTENTES_.indexOf(a) >= 0 && /^[\w-]{8,80}$/.test(String(d.req_id || '')) ? 'rq_' + a + '_' + d.req_id : '', cache = null;
    if (rq) { try { cache = CacheService.getScriptCache(); var ya = cache.get(rq); if (ya) { var o = JSON.parse(ya); o.repetido = true; return json_(o); } } catch (x) { cache = null; } }
    var res = H[a](d);
    if (rq && cache && res && res.ok) { try { var txt = JSON.stringify(res); if (txt.length < 90000) cache.put(rq, txt, 600); } catch (x) {} }
    return json_(res);
  } catch (err) {
    if (err && err.message === 'ocupado') return json_(OCUPADO_);
    return json_({ ok: false, error: String(err) });
  } finally { LOCK_ = null; try { lock.releaseLock(); } catch (x) {} }
}

/** acciones que escriben y que un reintento podría duplicar. */
var IDEMPOTENTES_ = ['registrar', 'operacion', 'lista_espera', 'feedback_abierto', 'retro_publica', 'wtp', 'pulso_mago', 'evento', 'sesion_mago', 'medicion_consola', 'cerrar_plan', 'publicar_plan', 'crear_plan', 'reabrir_opciones'];
/** el pid activo de ese número en el grupo, o ''. */
function pidTelEnGrupo_(gid, tel) {
  var act = {}; activos_(gid).forEach(function (p) { act[p.pid] = true; });
  var t = String(tel).replace(/\D/g, '').slice(-10), c = rows_('contactos').filter(function (c) { return act[c.pid] && String(c.whatsapp).replace(/\D/g, '').slice(-10) === t; })[0];
  return c ? c.pid : '';
}
/** el grupo que este número acaba de inscribir (menos de 60 min, todavía reclutando), para no crear otro al reintentar. */
function grupoRecienteDe_(tel) {
  var t = String(tel).replace(/\D/g, '').slice(-10); if (t.length < 10) return null;
  var limite = Date.now() - 60 * 6e4, pidsTel = {};
  rows_('contactos').forEach(function (c) { if (String(c.whatsapp).replace(/\D/g, '').slice(-10) === t) pidsTel[c.pid] = true; });
  var org = rows_('participantes').filter(function (p) { return pidsTel[p.pid] && p.rol === 'organizador' && p.estado === 'activo' && new Date(p.ts).getTime() >= limite; }).pop();
  if (!org) return null;
  var g = findOne_('grupos', 'grupo_id', org.grupo_id);
  return g && g.estado === 'reclutando' ? { pid: org.pid, g: g } : null;
}

/** Registro con consentimiento individual. El organizador crea el grupo y declara la línea base POR GRUPO (I1, I2). */
function registrar_(d) {
  if (!(bool_(d.autoriza_datos) && bool_(d.optin_whatsapp) && bool_(d.mayor_18) && bool_(d.consent_investigacion)))
    return { ok: false, error: 'faltan_autorizaciones' };
  var pid = id_('p'), grupo, rol;
  if (!d.codigo_invitacion) {
    var previo = grupoRecienteDe_(d.whatsapp);   // reintento de la misma inscripción
    if (previo) return { ok: true, ya_estaba: true, pid: previo.pid, rol: 'organizador', grupo_id: previo.g.grupo_id, experimento: previo.g.experimento, codigo_invitacion: previo.g.codigo_invitacion };
    rol = 'organizador';
    var tipo = TIPOS_GRUPO.indexOf(String(d.tipo_grupo)) >= 0 ? String(d.tipo_grupo) : '';
    var nInv = int_(d.n_invitados);
    if (!tipo) return { ok: false, error: 'falta_tipo_grupo' };
    if (nInv === '' || nInv < 2 || nInv > MAX_GRUPO) return { ok: false, error: 'n_invitados_invalido' };   // incluye al organizador
    var gid = id_('g'), inv = code_();
    grupo = { grupo_id: gid, experimento: d.experimento === 'E2' ? 'E2' : 'E1', codigo_invitacion: inv };
    append_('grupos', { grupo_id: gid, experimento: grupo.experimento, modo: d.modo === 'prueba' ? 'prueba' : 'piloto',
      organizador_pid: pid, codigo_invitacion: inv, tipo_grupo: tipo, tamano_grupo: int_(d.tamano_grupo) === '' ? nInv : int_(d.tamano_grupo), n_invitados: nInv,
      estado: 'reclutando', version: 'v1', nombre: limpiar_(str_(d.nombre_grupo, 25)) });
    avisarEquipo_('Sintonía · grupo nuevo inscrito (' + (grupo.experimento === 'E2' ? 'E1.5' : 'E1') + (d.modo === 'prueba' ? ' · prueba' : '') + ')',
      'Se inscribió el grupo «' + (limpiar_(str_(d.nombre_grupo, 25)) || tipo) + '» (' + tipo + ', ' + nInv + ' personas). Abre la consola del mago: https://sintonia.my/piloto/mago.html');
    append_('linea_base_grupo', { grupo_id: gid, tipo_grupo: tipo, tamano_grupo: int_(d.tamano_grupo) === '' ? nInv : int_(d.tamano_grupo),
      planes_realizados_mes: int_(d.planes_realizados_mes), planes_fallidos_mes: int_(d.planes_fallidos_mes),
      quien_organiza: limpiar_(str_(d.quien_organiza, 40)), fatiga_previa_org: int_(d.fatiga_previa),
      disponibilidad: limpiar_(str_(d.disponibilidad, 300)), origen: str_(d.origen, 20).replace(/[^\w-]/g, '') });   // origen = campaña del enlace (p. ej. ig)
  } else {
    rol = 'miembro';
    var g = findOne_('grupos', 'codigo_invitacion', str_(d.codigo_invitacion, 20).toUpperCase());
    if (!g) return { ok: false, error: 'invitacion_invalida' };
    var yaPid0 = str_(d.whatsapp, 20).replace(/\D/g, '') ? pidTelEnGrupo_(g.grupo_id, str_(d.whatsapp, 20).replace(/\D/g, '')) : '';   // antes que «lleno» o «cerrado»
    if (yaPid0) return { ok: true, ya_estaba: true, pid: yaPid0, rol: 'miembro', grupo_id: g.grupo_id, experimento: g.experimento };
    if (g.estado !== 'reclutando') return { ok: false, error: 'reclutamiento_cerrado' };
    if (activos_(g.grupo_id).length >= Math.min(MAX_GRUPO, Number(g.n_invitados) || MAX_GRUPO)) return { ok: false, error: 'grupo_lleno' };
    grupo = { grupo_id: g.grupo_id, experimento: g.experimento, codigo_invitacion: g.codigo_invitacion };
    var tel = str_(d.whatsapp, 20).replace(/\D/g, '');
    var yaPid = tel ? pidTelEnGrupo_(g.grupo_id, tel) : '';   // una persona = un consentimiento (I9) · v2.9.3: se le devuelve su enlace
    if (yaPid) return { ok: true, ya_estaba: true, pid: yaPid, rol: 'miembro', grupo_id: g.grupo_id, experimento: g.experimento };
  }
  append_('participantes', { pid: pid, grupo_id: grupo.grupo_id, rol: rol, experimento: grupo.experimento,
    autoriza_datos: true, optin_whatsapp: true, mayor_18: true, consent_investigacion: true,
    aviso_version: prop_('AVISO_VERSION', 'v1'), estado: 'activo',
    consent_metodo: d.consent_metodo === 'boton_todo' ? 'boton_todo' : 'individual' });   // queda registro de si usó "Marcar todo"
  append_('contactos', { pid: pid, nombre_pila: str_(d.nombre_pila, 40), whatsapp: str_(d.whatsapp, 20).replace(/[^\d+]/g, '') });
  if (rol === 'miembro') {   // aviso cuando aceptan todos · v2.8.0: y por cada aceptación nueva (se apaga con AVISO_POR_ACEPTACION = no)
    var gg = findOne_('grupos', 'grupo_id', grupo.grupo_id), van = gg ? activos_(gg.grupo_id).length : 0, nombreG = gg ? (gg.nombre || gg.tipo_grupo) : '';
    if (gg && van < Number(gg.n_invitados) && String(prop_('AVISO_POR_ACEPTACION', 'si')).toLowerCase() !== 'no')
      avisarEquipo_('Sintonía · aceptó 1 persona más (' + van + ' de ' + gg.n_invitados + ')', 'Aceptó 1 persona más en «' + nombreG + '»: ' + van + ' de ' + gg.n_invitados + '. Consola del mago: https://sintonia.my/piloto/mago.html');
    if (gg && van >= Number(gg.n_invitados)) {
      var hook = gg.experimento === 'E2' ? avisarMotorParche_(gg.grupo_id) : '';   // v2.14.0 · grp.G5: E1.5 crea el grupo sin esperar a nadie
      avisarEquipo_('Sintonía · ya aceptaron todos', 'Ya aceptaron todas las personas del grupo «' + (gg.nombre || gg.tipo_grupo) + '». ' +
        (hook === 'ok' ? 'El motor ya está creando el grupo de WhatsApp; revisa que lleguen todos.' :
         gg.experimento === 'E2' ? 'El motor no recibió el aviso (' + (hook || 'sin_hook') + '): crea el grupo con el formulario de SW · Crear grupo.' :
         'Cierra el reclutamiento y crea el grupo de WhatsApp: https://sintonia.my/piloto/mago.html'));
    }
  }
  var dispo = limpiar_(str_(d.disponibilidad, 300));   // la disponibilidad de cada persona, no solo la de quien organiza
  if (int_(d.fatiga_previa) !== '' || dispo) append_('linea_base', { pid: pid, grupo_id: grupo.grupo_id, fatiga_previa: int_(d.fatiga_previa), disponibilidad: dispo });
  if (d.preferencias) append_('preferencias', { pid: pid, grupo_id: grupo.grupo_id, resumen: quitarSensibles_(limpiar_(str_(d.preferencias, 400))) });   // + datos sensibles
  return { ok: true, pid: pid, rol: rol, grupo_id: grupo.grupo_id, experimento: grupo.experimento,
    codigo_invitacion: rol === 'organizador' ? grupo.codigo_invitacion : undefined };
}

/** v2.14.0 · grp.G5 (dec. José, 7/12): cuando un parche de E1.5 queda completo, avisa a n8n (SW · Crear grupo) para que cree el grupo
 *  de WhatsApp sin que nadie intervenga. Solo viaja el código del parche: sin nombres ni números. MOTOR_HOOK_URL (webhook de n8n) y
 *  MOTOR_HOOK_KEY (cabecera X-Sintonia-Hook, distinta de las otras llaves) van en las propiedades del script. Si falla, el correo al
 *  equipo lo dice y el grupo se crea con el formulario: el registro de la persona nunca falla por esto. */
function avisarMotorParche_(gid) {
  var url = prop_('MOTOR_HOOK_URL', ''), key = prop_('MOTOR_HOOK_KEY', '');
  if (!url || !key) return 'sin_hook';
  if (!/^https:\/\//.test(url) || key === prop_('ADMIN_KEY', '') || key === prop_('MOTOR_KEY', '') || key === prop_('RELAY_KEY', '')) return 'hook_mal_configurado';
  try { SpreadsheetApp.flush(); } catch (e0) {}   // que n8n ya vea la última aceptación cuando lea view=motor
  try {
    var r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: { 'X-Sintonia-Hook': key },
      payload: JSON.stringify({ grupo_id: gid, evento: 'parche_completo' }), muteHttpExceptions: true, followRedirects: false });
    var c = r.getResponseCode();
    return c >= 200 && c < 300 ? 'ok' : 'http_' + c;
  } catch (e) { return 'error'; }
}

/** I9: el grupo entra al piloto solo si TODOS los invitados dieron consentimiento; si no, queda desestimado. */
function cerrarReclutamiento_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var g = findOne_('grupos', 'grupo_id', d.grupo_id); if (!g) return { ok: false, error: 'grupo_no_existe' };
  var n = activos_(g.grupo_id).length, inv = Number(g.n_invitados);
  if (d.por_motor) {   // v2.11.0 (grp.G2): el motor solo cierra un grupo de E1.5 completo; nunca excluye
    if (g.experimento !== 'E2') return { ok: false, error: 'solo_e15' };
    if (g.estado === 'activo') return { ok: true, estado: 'activo', ya_estaba: true, consentidos: n, invitados: inv };
    if (g.estado !== 'reclutando') return { ok: false, error: 'grupo_no_elegible:' + g.estado };
    if (n < inv) return { ok: false, error: 'faltan_personas', consentidos: n, invitados: inv };
  }
  if (n < inv) { updateRow_('grupos', g._row, { estado: 'excluido', motivo: 'consentimiento_incompleto ' + n + '/' + inv }); return { ok: true, estado: 'excluido', consentidos: n, invitados: inv }; }
  updateRow_('grupos', g._row, { estado: 'activo', motivo: '' });
  return { ok: true, estado: 'activo', consentidos: n, invitados: inv };
}

function crearPlan_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var g = findOne_('grupos', 'grupo_id', d.grupo_id); if (!g) return { ok: false, error: 'grupo_no_existe' };
  if (d.por_motor && g.experimento !== 'E2') return { ok: false, error: 'solo_e15' };   // v2.11.0: el motor no crea planes de E1
  if (g.estado !== 'activo') return { ok: false, error: 'grupo_no_elegible:' + g.estado };
  var delGrupo = rows_('planes').filter(function (p) { return p.grupo_id === g.grupo_id; });
  var enCurso = delGrupo.filter(function (p) { return ['borrador', 'en_revision', 'votando'].indexOf(p.estado) >= 0; })[0];
  if (enCurso) return { ok: false, error: 'plan_en_curso', plan_id: enCurso.plan_id };   // un plan a la vez por grupo
  var ronda = delGrupo.length + 1;
  var pl = id_('pl');
  append_('planes', { plan_id: pl, grupo_id: g.grupo_id, experimento: g.experimento, ronda: ronda, version: g.version || 'v1',
    estado: 'borrador', n_invitados: Number(g.n_invitados), n_consentidos: activos_(g.grupo_id).length });
  return { ok: true, plan_id: pl, ronda: ronda, version: g.version || 'v1' };
}

/* solo cuenta como activo lo marcado «activo». Antes, un estado vacío contaba como activo (1000 filas sin verificar entraban a las propuestas). */
function esActivo_(i) { return String(i.estado || '').trim().toLowerCase() === 'activo'; }
function inventarioPendiente_() { return rows_('inventario').filter(function (i) { return i.id !== '' && !esActivo_(i); }); }
function inventarioActivo_() { return rows_('inventario').filter(function (i) { return esActivo_(i) && i.id !== ''; }); }

/** velocidad: antes de llamar a Gemini se filtra el inventario activo con lo que pidió el grupo (zona, franja y presupuesto)
 *  y se envían como máximo 50 lugares, en vez de los 1000. Si un filtro deja menos de 15, se afloja (primero zona, luego franja, luego costo).
 *  Las ids que devuelve Gemini se siguen validando contra TODO el inventario activo. */
function preFiltro_(inv, texto) {
  var q = String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  var sin = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var zonas = ['norte', 'sur', 'oeste', 'este', 'centro', 'oriente'].filter(function (z) { return new RegExp('\\b' + z + '\\b').test(q); });
  var franjas = ['manana', 'tarde', 'noche'].filter(function (f) { return q.indexOf(f) >= 0; });
  var m = q.match(/(?:max(?:imo)?\.?|hasta|tope)\s*\$?\s*([\d.]+)/), tope = m ? Number(m[1].replace(/\./g, '')) : 0;
  if (tope && tope < 1000) tope = tope * 1000;   // «máx. 40» → 40.000
  var fZona = function (i) { var z = sin(i.macro_zona) + ' ' + sin(i.zona); return zonas.some(function (x) { return z.indexOf(x) >= 0; }); };
  var fFranja = function (i) { var f = sin(i.franja_horaria) + ' ' + sin(i.horario); return !f.trim() || franjas.some(function (x) { return f.indexOf(x) >= 0; }); };
  var fCosto = function (i) { var c = Number(String(i.costo_min_cop || '').replace(/[^\d]/g, '')); return !c || c <= tope; };
  var capas = [zonas.length ? fZona : null, franjas.length ? fFranja : null, tope ? fCosto : null];
  var sel = inv;
  for (var k = 0; k <= capas.length; k++) {
    var activas = capas.slice(k).filter(Boolean);
    sel = inv.filter(function (i) { return activas.every(function (fn) { return fn(i); }); });
    if (sel.length >= 15 || !activas.length) break;
  }
  if (sel.length < 15) sel = inv;
  for (var j = sel.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), x = sel[j]; sel[j] = sel[r]; sel[r] = x; }   // variedad entre planes
  return sel.slice(0, 50);
}

/** I6: Gemini SOLO elige y compone desde el inventario verificado; los ids que no existan se descartan. */
function proponerIA_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  var inv = inventarioActivo_(); if (!inv.length) return { ok: false, error: 'inventario_vacio' };
  var cand = preFiltro_(inv, String(d.restricciones || '') + ' ' + rows_('preferencias').filter(function (r) { return r.grupo_id === p.grupo_id; }).map(function (r) { return r.resumen; }).join(' '));
  var invTxt = cand.map(function (i) { return [i.id, i.categoria, i.nombre, i.zona, i.costo_aprox, i.horario, i.franja_horaria || '', i.duracion, i.apto_para].join(' | '); }).join('\n');
  var prefs = rows_('preferencias').filter(function (r) { return r.grupo_id === p.grupo_id; }).map(function (r) { return '- ' + r.resumen; }).join('\n') || '- (sin preferencias declaradas)';
  var lb = findOne_('linea_base_grupo', 'grupo_id', p.grupo_id), dispo = lb && lb.disponibilidad ? String(lb.disponibilidad) : 'sin dato';
  var prompt =
    'Eres Sintonía, «el +1 de confianza» del parche, que coordina planes de grupos que ya existen en Cali, Colombia. Tu única tarea es proponer planes.\n' +
    'Arma EXACTAMENTE 3 opciones USANDO SOLO lugares del INVENTARIO (por id). Prohibido inventar lugares, eventos, precios u horarios.\n' +
    'Las 3 opciones deben ser distintas entre sí y no repetir lugares: (A) "exacta": la que cumple todo lo que pidió el grupo; ' +
    '(B) "intermedia": cumple lo principal y cambia una cosa; (C) "diferente": saca al grupo de la rutina sin romper sus restricciones de presupuesto, zona ni horario.\n' +
    'Reglas: (1) que nadie del grupo quede incómodo (least misery): respeta presupuesto, energía y restricciones; ' +
    '(2) 1 o 2 paradas cercanas entre sí, la mejor al final; (3) sugiere la hora de salida pensando en trancones de hora pico y lluvia en Cali; ' +
    '(4) español de Colombia, tono cercano; sin datos personales; ' +
    '(5) "titulo": máximo 30 caracteres, sin emojis (va como opción de una encuesta de WhatsApp); ' +
    '"por_que": una frase, máximo 120 caracteres, sobre qué van a hacer.\n\n' +
    'Disponibilidad del grupo (días y franjas que marcó quien organiza): ' + str_(dispo, 200) + '\n' +
    (d.fechas ? 'Fecha(s) concreta(s) del plan: ' + str_(d.fechas, 200) + '. Cada lugar tiene que estar abierto ese día de la semana y en esa franja (mira su horario).\n' : '') +
    'Lo que dijeron para este plan (puede ser el chat pegado): ' + str_(d.restricciones, 1500) + '\n' +
    'Preferencias del grupo (resumidas):\n' + prefs + '\n\n' +
    'INVENTARIO (id | categoría | nombre | zona | costo | horario | franja | duración | apto para):\n' + invTxt + '\n\n' +
    'Responde SOLO JSON: {"opciones":[{"tipo":"exacta|intermedia|diferente","titulo":"","paradas_ids":["INV-01"],"hora_salida":"","presupuesto_aprox":"","por_que":""}]}';
  var byId = {}; inv.forEach(function (i) { byId[i.id] = i; });
  var descartadas = 0, r = null, ops = [], usos = { in: 0, out: 0, costo_usd: 0 };
  for (var intento = 0; intento < 2 && ops.length < 3; intento++) {   // si devuelve menos de 3, se pide una vez más
    r = gemini_(intento ? prompt + '\nOJO: la respuesta anterior trajo menos de 3 opciones válidas. Devuelve 3, con ids del inventario.' : prompt, true, p.plan_id, p.grupo_id, 'propuesta');
    if (!r.ok) return r;
    usos.in += r.usage.in; usos.out += r.usage.out; usos.costo_usd += r.usage.costo_usd;
    var crudo; try { crudo = JSON.parse(r.text).opciones || []; } catch (x) { if (intento) return { ok: false, error: 'respuesta_no_json', raw: r.text }; continue; }
    var vistos = {};
    ops = crudo.slice(0, 3).map(function (o) {
      var ids = (o.paradas_ids || []).filter(function (x) { if (byId[x]) return true; descartadas++; return false; }).slice(0, 2);
      return { tipo: ['exacta', 'intermedia', 'diferente'].indexOf(String(o.tipo)) >= 0 ? String(o.tipo) : '', titulo: tituloCorto_(o.titulo), hora_salida: str_(o.hora_salida, 40), presupuesto_aprox: str_(o.presupuesto_aprox, 40), por_que: str_(o.por_que, 200),
        paradas: ids.map(function (x) { return parada_(byId[x]); }) };
    }).filter(function (o) { var k = o.paradas.map(function (q) { return q.id; }).join('+'); if (!o.paradas.length || vistos[k]) return false; vistos[k] = 1; return true; });
  }
  var p2 = findOne_('planes', 'plan_id', p.plan_id);   // v2.14.1: Gemini corrió sin candado; se relee el plan antes de escribir
  if (!p2 || p2.estado !== p.estado) return { ok: false, error: 'plan_cambio' };
  updateRow_('planes', p2._row, { estado: 'en_revision', opciones_json: JSON.stringify(ops), t_propuesto: new Date() });
  return { ok: true, opciones: ops, ids_descartados: descartadas, tokens: usos };
}

/** título de hasta 30 caracteres, cortado en la última palabra completa (va en la encuesta de WhatsApp). */
function tituloCorto_(t) { t = str_(t, 120).trim(); if (t.length <= 30) return t; var c = t.slice(0, 31), k = c.lastIndexOf(' '); return (k > 10 ? c.slice(0, k) : t.slice(0, 30)).replace(/[\s,;:·—-]+$/, '').replace(/\s+(con|de|del|en|y|a|al|la|el|los|las|para|por|o)$/i, ''); }
/** lo que se guarda de cada parada (sirve para el mensaje, la ubicación del evento y el enlace de Google Maps). */
function parada_(i) { return { id: i.id, nombre: i.nombre, zona: i.zona, macro_zona: i.macro_zona || '', direccion: i.direccion || '', latitud: i.latitud || '', longitud: i.longitud || '', costo_aprox: i.costo_aprox, horario: i.horario }; }

/** Humano en el loop: el mago revisa o edita antes de publicar. */
function publicarPlan_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  var ops = Array.isArray(d.opciones) ? d.opciones.slice(0, 3) : JSON.parse(p.opciones_json || '[]');
  if (!ops.length) return { ok: false, error: 'sin_opciones' };
  updateRow_('planes', p._row, { estado: 'votando', opciones_json: JSON.stringify(ops), t_publicado: new Date() });
  append_('eventos', { plan_id: p.plan_id, grupo_id: p.grupo_id, tipo: 'activacion', canal: p.experimento, nota: 'plan publicado' });
  return { ok: true };
}

function miembroValido_(pid, gid) { var m = findOne_('participantes', 'pid', pid); return m && m.grupo_id === gid && m.estado === 'activo'; }

function votar_(d) {
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p || p.estado !== 'votando') return { ok: false, error: 'plan_no_votable' };
  if (!miembroValido_(d.pid, p.grupo_id)) return { ok: false, error: 'no_miembro' };
  var ya = rows_('votos').filter(function (v) { return v.plan_id === p.plan_id && v.pid === d.pid; });
  if (ya.length) updateRow_('votos', ya[0]._row, { opcion: int_(d.opcion), veto: bool_(d.veto) });
  else append_('votos', { plan_id: p.plan_id, pid: d.pid, opcion: int_(d.opcion), veto: bool_(d.veto) });
  return { ok: true };
}

function cerrarPlan_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  if (p.estado === 'cerrado' || p.estado === 'caido') return { ok: false, error: 'plan_ya_cerrado' };   // no pisa t_cerrado ni la opción elegida (usar corregir_plan)
  var caido = bool_(d.caido), hora = fecha_(d.hora_encuentro);
  var causa = CAUSAS_CAIDA.indexOf(String(d.causa_caida)) >= 0 ? String(d.causa_caida) : '';
  if (caido && !causa) return { ok: false, error: 'falta_causa_caida', opciones: CAUSAS_CAIDA };
  if (!caido && !hora) return { ok: false, error: 'falta_hora_encuentro', formato: 'YYYY-MM-DD HH:mm' };   // capa 2: sin hora no se mide la puntualidad
  var patch = { estado: caido ? 'caido' : 'cerrado', elegida: int_(d.elegida), t_cerrado: new Date(),
    hora_encuentro: hora, causa_caida: caido ? causa : '', nota: str_(d.nota, 300) };
  if (!caido && d.hora_salida !== undefined) patch.opciones_json = conSalida_(p.opciones_json, int_(d.elegida), d.hora_salida);   // la salida queda coherente con el encuentro
  if (!caido && d.decision) decision_(p, d.decision, int_(d.elegida));
  updateRow_('planes', p._row, patch);
  return { ok: true };
}

/** Se registra la decisión de cada ronda, no el voto de cada persona (minimización y menos minutos del mago).
 *  dec = { votaron, total, votos: [n por opción], cualquiera, ninguna, nota }. resultado: índice ganador, 'ninguna' o 'mas_opciones'. */
function decision_(p, dec, resultado) {
  dec = dec || {};
  var previas = rows_('decisiones').filter(function (x) { return x.plan_id === p.plan_id; }).length;
  var n = function (v) { var k = int_(v); return k === '' || k < 0 ? '' : Math.min(k, 99); };
  append_('decisiones', { plan_id: p.plan_id, grupo_id: p.grupo_id, experimento: p.experimento, ronda_votacion: previas + 1, resultado: resultado,
    votaron: n(dec.votaron), total: n(dec.total) === '' ? (Number(p.n_consentidos) || '') : n(dec.total),
    votos_opciones: JSON.stringify((Array.isArray(dec.votos) ? dec.votos : []).slice(0, 3).map(n)), cualquiera: n(dec.cualquiera), ninguna: n(dec.ninguna), nota: str_(dec.nota, 200) });
  return previas + 1;
}

/** «Pedir más opciones» durante la votación: queda la decisión de la ronda y el plan vuelve a borrador (no se marca como caído). */
function reabrirOpciones_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  if (p.estado !== 'votando' && p.estado !== 'en_revision') return { ok: false, error: 'plan_no_reabrible' };
  if (d.por_motor && p.experimento !== 'E2') return { ok: false, error: 'solo_e15' };   // el motor no toca planes de E1
  var ronda = p.estado === 'votando' ? decision_(p, d.decision, d.resultado === 'ninguna' ? 'ninguna' : 'mas_opciones') : 0;
  updateRow_('planes', p._row, { estado: 'borrador', opciones_json: '', nota: str_((p.nota ? p.nota + ' · ' : '') + 'más opciones' + (ronda ? ' (ronda ' + ronda + ')' : ''), 300) });
  append_('eventos', { plan_id: p.plan_id, grupo_id: p.grupo_id, tipo: 'activacion', canal: p.experimento, nota: 'más opciones' });
  return { ok: true, ronda_votacion: ronda };
}

function conSalida_(json, i, salida) {
  var ops = []; try { ops = JSON.parse(json || '[]'); } catch (x) {}
  if (ops[i]) ops[i].hora_salida = str_(salida, 40);
  return JSON.stringify(ops);
}

/** corrige la hora del encuentro (y la salida) de un plan ya cerrado sin tocar t_cerrado ni la opción elegida. */
function corregirPlan_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  if (p.estado !== 'cerrado') return { ok: false, error: 'plan_no_cerrado' };
  var hora = fecha_(d.hora_encuentro); if (!hora) return { ok: false, error: 'falta_hora_encuentro', formato: 'YYYY-MM-DD HH:mm' };
  var antes = p.hora_encuentro ? Utilities.formatDate(new Date(p.hora_encuentro), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm') : 'sin hora';
  var patch = { hora_encuentro: hora, nota: str_((p.nota ? p.nota + ' · ' : '') + 'hora corregida (antes ' + antes + ')', 300) };
  if (d.hora_salida !== undefined) patch.opciones_json = conSalida_(p.opciones_json, Number(p.elegida) || 0, d.hora_salida);
  updateRow_('planes', p._row, patch);
  return { ok: true };
}

/** Un plan cerrado que se cae después (p. ej. llueve el sábado) se marca con su causa sin perder la hora. */
function marcarCaido_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  var causa = CAUSAS_CAIDA.indexOf(String(d.causa_caida)) >= 0 ? String(d.causa_caida) : '';
  if (!causa) return { ok: false, error: 'falta_causa_caida', opciones: CAUSAS_CAIDA };
  updateRow_('planes', p._row, { estado: 'caido', causa_caida: causa, nota: str_(d.nota || p.nota, 300) });
  append_('eventos', { plan_id: p.plan_id, grupo_id: p.grupo_id, tipo: 'plan_caido', canal: p.experimento, nota: causa });
  return { ok: true };
}

/** si un plan tuvo que cambiar de canal (p. ej. WhatsApp bloqueado y el grupo siguió por la web), queda marcado
 *  y el panel lo reporta aparte: no entra en la comparación E1/E2. */
function marcarFailover_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  var hacia = ['web', 'mago'].indexOf(String(d.hacia)) >= 0 ? String(d.hacia) : 'web';   // web (contingencia de WhatsApp) o mago (el motor de E1.5 falló)
  updateRow_('planes', p._row, { failover: p.experimento + '>' + hacia });
  append_('eventos', { plan_id: p.plan_id, grupo_id: p.grupo_id, tipo: 'cambio_canal', canal: hacia, nota: str_(d.motivo, 200) });
  return { ok: true, failover: p.experimento + '>' + hacia };
}

function evento_(d) {
  var tipo = str_(d.tipo, 40);
  if (TIPOS_EVENTO.indexOf(tipo) < 0) return { ok: false, error: 'tipo_invalido' };
  var p = d.plan_id ? findOne_('planes', 'plan_id', d.plan_id) : null;
  var gid = p ? p.grupo_id : str_(d.grupo_id, 20);
  if (!isAdmin_(d.key) && !miembroValido_(d.pid, gid)) return { ok: false, error: 'no_miembro' };
  if (!isAdmin_(d.key) && EVENTOS_PARTICIPANTE.indexOf(tipo) < 0) return { ok: false, error: 'no_autorizado' };
  if (d.por_motor && gid) { var gm = findOne_('grupos', 'grupo_id', gid); if (gm && gm.experimento !== 'E2') return { ok: false, error: 'solo_e15' }; }   // v2.11.0
  append_('eventos', { plan_id: p ? p.plan_id : '', grupo_id: gid, pid: str_(d.pid, 20), tipo: tipo, canal: p ? p.experimento : (d.por_motor ? 'E2' : str_(d.canal, 4)), nota: str_(d.nota, 300) });
  if (p && (tipo === 'me_apunto' || tipo === 'no_puedo' || tipo === 'checkpoint_llegada')) recontar_(p);
  return { ok: true };
}

/** cuenta el ÚLTIMO estado de cada persona ("no puedo" anula un "me apunto"); quien llega cuenta como apuntado. */
function recontar_(p) {
  var ev = rows_('eventos').filter(function (e) { return e.plan_id === p.plan_id && e.pid !== ''; })
    .sort(function (x, y) { return new Date(x.ts) - new Date(y.ts); });
  var a = {}, l = {};
  ev.forEach(function (e) {
    if (e.tipo === 'me_apunto') a[e.pid] = true;
    if (e.tipo === 'no_puedo') a[e.pid] = false;
    if (e.tipo === 'checkpoint_llegada') { l[e.pid] = true; a[e.pid] = true; }
  });
  var cuenta = function (o) { return Object.keys(o).filter(function (k) { return o[k]; }).length; };
  updateRow_('planes', p._row, { n_apuntados: cuenta(a), n_asistentes: cuenta(l) });
}

/** I3: minutos de trabajo humano por plan, con su causa. */
function operacion_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = d.plan_id ? findOne_('planes', 'plan_id', d.plan_id) : null;
  var actor = d.por_motor ? 'motor' : (ACTORES.indexOf(String(d.actor)) >= 0 ? String(d.actor) : 'mago');
  var causa = CAUSAS.indexOf(String(d.causa)) >= 0 ? String(d.causa) : 'otro';
  var min = int_(d.minutos); if (min === '' || min < 0 || min > 600) return { ok: false, error: 'minutos_invalidos' };
  append_('operacion', { plan_id: p ? p.plan_id : '', grupo_id: p ? p.grupo_id : str_(d.grupo_id, 20), experimento: p ? p.experimento : str_(d.experimento, 4),
    actor: actor, minutos: min, causa: causa, nota: str_(d.nota, 300) });
  if (d.sesion_id) rows_('sesiones').forEach(function (r) { if (r.sesion_id === d.sesion_id && r.estado === 'cerrada_auto') updateRow_('sesiones', r._row, { minutos: min, estado: 'cerrada_a_mano' }); });
  return { ok: true };
}

/** I4: change log. Prerregistra la única mejora permitida entre W1 y W2 por condición y sube la versión de sus grupos. */
function registrarCambio_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var exp = d.experimento === 'E2' ? 'E2' : 'E1', ver = str_(d.version, 10);
  if (!ver || !d.descripcion) return { ok: false, error: 'faltan_datos' };
  var previos = rows_('cambios').filter(function (c) { return c.experimento === exp; }).length;
  append_('cambios', { experimento: exp, version: ver, descripcion: str_(d.descripcion, 600), registrado_por: str_(d.por, 40) });
  rows_('grupos').forEach(function (g) { if (g.experimento === exp) updateRow_('grupos', g._row, { version: ver }); });   // 2.13.0: también los de prueba (cuentan)
  return { ok: true, cambios_en_condicion: previos + 1, alerta: previos >= 1 ? 'Ya hay un cambio registrado en esta condición: el protocolo permite solo uno entre W1 y W2' : '' };
}

function redactarIA_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = d.plan_id ? findOne_('planes', 'plan_id', d.plan_id) : null;
  var prompt =
    'Eres Sintonía, «el +1 de confianza» de un grupo de amigos. Redacta UN mensaje de WhatsApp (máx. 60 palabras) para el paso: ' + str_(d.paso, 40) + '.\n' +
    (d.indicacion ? 'LO MÁS IMPORTANTE · indicación del equipo, aplícala tal cual si no contradice las reglas: ' + str_(d.indicacion, 200) + '\n' : '') +   // v2.7.3: la indicación manda
    'Tono: ' + str_(d.tono || 'plan tranqui', 40) + '. Español neutro de Colombia, cercano, sin culpa ni presión, máximo un emoji. ' +
    'No uses jerga regional ni caleña (nada de «parce», «mor», «ve», «oís», «pues») salvo que la indicación lo pida.\n' +
    'Datos del plan: ' + str_(d.datos || (p ? p.opciones_json : ''), 900) + '\n' +
    'Usa solo los lugares y horarios de los datos; no inventes nada ni pidas datos personales. Responde solo con el texto.';
  var r = gemini_(prompt, false, p ? p.plan_id : '', p ? p.grupo_id : '', 'mensaje:' + str_(d.paso, 30));
  return r.ok ? { ok: true, texto: r.text, tokens: r.usage } : r;
}

/** I5: la carga del organizador solo cuenta si quien responde es el organizador. */
function retro_(d) {
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  var m = findOne_('participantes', 'pid', d.pid);
  if (!m || m.grupo_id !== p.grupo_id || m.estado !== 'activo') return { ok: false, error: 'no_miembro' };
  if (rows_('retro').some(function (r) { return r.plan_id === p.plan_id && r.pid === d.pid; })) return { ok: false, error: 'retro_ya_enviada' };
  if (p.estado !== 'cerrado') return { ok: false, error: 'plan_no_cerrado' };
  var he = p.hora_encuentro ? new Date(p.hora_encuentro) : null;
  var gp = findOne_('grupos', 'grupo_id', p.grupo_id) || {};   // en modo prueba no hay reloj
  if (gp.modo !== 'prueba' && he && !isNaN(he.getTime()) && new Date() < he) return { ok: false, error: 'retro_antes_del_plan' };   // el pulso es sobre una salida que ya pasó   // una retro por persona y plan
  append_('retro', { plan_id: p.plan_id, pid: d.pid, rol: m.rol, fatiga_post: escala_(d.fatiga_post),
    carga_organizador: m.rol === 'organizador' ? escala_(d.carga_organizador) : '',
    satisfaccion_plan: escala_(d.satisfaccion_plan), valor_final: escala_(d.valor_final),
    repetiria: ['si', 'no', 'tal_vez'].indexOf(String(d.repetiria)) >= 0 ? String(d.repetiria) : '', confort_bot: escala_(d.confort_bot),
    sentimiento_autodeclarado: str_(d.sentimiento, 20), que_agregaria: limpiar_(str_(d.que_agregaria, 300)), comentario: limpiar_(str_(d.comentario, 600)) });
  return { ok: true };
}

/**
 * v2.2.6 · Usabilidad (sugerencia de Néstor). SEQ = Single Ease Question (1 muy difícil – 7 muy fácil), una por momento del modelo.
 * SUS = System Usability Scale (10 afirmaciones, 1–5). Puntaje: ítems impares (r − 1), pares (5 − r), suma × 2,5.
 * Fuera de I4: es medición en ambas condiciones, no un cambio del tratamiento. Una respuesta por persona y plan.
 */
function seq_(v) { var n = int_(v); return (n !== '' && n >= 1 && n <= 7) ? n : ''; }
/** pulso del mago y medición por etapa, para los planes de una condición */
function resumenConsola_(ids, mean) {
  var pm = rows_('pulso_mago').filter(function (r) { return ids.indexOf(r.plan_id) >= 0; });
  var mc = rows_('medicion_consola').filter(function (r) { return ids.indexOf(r.plan_id) >= 0; });
  var porEtapa = {};
  ETAPAS_CONSOLA.forEach(function (et) {
    var f = mc.filter(function (r) { return r.etapa === et; }), planesEt = {}; f.forEach(function (r) { planesEt[r.plan_id] = 1; });
    var np = Object.keys(planesEt).length, seg = f.reduce(function (s, r) { return s + (Number(r.segundos_activos) || 0); }, 0), tq = f.reduce(function (s, r) { return s + (Number(r.toques) || 0); }, 0);
    porEtapa[et] = { planes: np, minutos_activos_por_plan: np ? Math.round(seg / 60 / np * 10) / 10 : null, toques_por_plan: np ? Math.round(tq / np * 10) / 10 : null };
  });
  return { pulso_mago_n: pm.length, sus_mago_prom: mean(pm.map(function (r) { return r.sus_puntaje; })), tlx_raw_prom: mean(pm.map(function (r) { return r.tlx_raw; })),
    por_etapa: porEtapa, versiones: mc.reduce(function (o, r) { o[r.consola_version] = (o[r.consola_version] || 0) + 1; return o; }, {}) };
}
function susPuntaje_(r) {
  if (r.some(function (x) { return x === ''; })) return '';
  return r.reduce(function (s, x, i) { return s + (i % 2 === 0 ? x - 1 : 5 - x); }, 0) * 2.5;
}
/** Pulso de quien opera la consola: SUS + NASA-TLX sin ponderar, uno por plan y persona (el último reemplaza al anterior). */
var ETAPAS_CONSOLA = ['grupo', 'proponer', 'decidir', 'dia', 'cierre'];
function pulsoMago_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = d.plan_id ? findOne_('planes', 'plan_id', str_(d.plan_id, 40)) : null; if (!p) return { ok: false, error: 'plan_no_encontrado' };
  var sus = []; for (var i = 1; i <= 10; i++) { var v = int_(d['sus_' + (i < 10 ? '0' + i : i)]); sus.push(v === '' || v < 1 || v > 5 ? '' : v); }
  if (sus.some(function (x) { return x === ''; })) return { ok: false, error: 'faltan_respuestas' };
  var T = ['mental', 'fisica', 'temporal', 'desempeno', 'esfuerzo', 'frustracion'], tlx = {}, ok = true;
  T.forEach(function (k) { var v = int_(d['tlx_' + k]); if (v === '' || v < 0 || v > 100) ok = false; tlx['tlx_' + k] = v; });
  if (!ok) return { ok: false, error: 'faltan_respuestas' };
  var fila = { plan_id: p.plan_id, grupo_id: p.grupo_id, experimento: p.experimento, ronda: p.ronda, mago: str_(d.mago, 40) || 'mago', consola_version: str_(d.consola_version, 12),
    sus_puntaje: susPuntaje_(sus), tlx_raw: Math.round(T.reduce(function (s, k) { return s + tlx['tlx_' + k]; }, 0) / T.length * 10) / 10, comentario: limpiar_(str_(d.comentario, 300)) };
  sus.forEach(function (x, j) { fila['sus_' + (j < 9 ? '0' + (j + 1) : j + 1)] = x; });
  Object.keys(tlx).forEach(function (k) { fila[k] = tlx[k]; });
  append_('pulso_mago', fila);
  return { ok: true, sus_puntaje: fila.sus_puntaje, tlx_raw: fila.tlx_raw };
}
/** Medición de la consola por etapa (la envía la consola al cerrar la sesión de mago o al responder el pulso del mago). */
function medicionConsola_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var p = d.plan_id ? findOne_('planes', 'plan_id', str_(d.plan_id, 40)) : null;
  var g = p ? findOne_('grupos', 'grupo_id', p.grupo_id) : (d.grupo_id ? findOne_('grupos', 'grupo_id', str_(d.grupo_id, 40)) : null);
  if (!g) return { ok: false, error: 'grupo_no_encontrado' };
  var filas = Array.isArray(d.filas) ? d.filas.slice(0, 10) : [], n = 0, fr = Math.max(0, Math.min(1000, int_(d.fallos_red) || 0)), ft = Math.max(0, Math.min(1000, int_(d.fallos_timeout) || 0));
  filas.forEach(function (f) {
    var et = String(f && f.etapa || ''); if (ETAPAS_CONSOLA.indexOf(et) < 0) return;
    var sg = Math.max(0, Math.min(36000, Math.round(Number(f.segundos) || 0))), tq = Math.max(0, Math.min(5000, int_(f.toques) || 0)), sc = Math.max(0, Math.min(1e6, int_(f.scroll) || 0));
    if (!sg && !tq) return;
    append_('medicion_consola', { plan_id: p ? p.plan_id : '', grupo_id: g.grupo_id, experimento: p ? p.experimento : g.experimento, mago: str_(d.mago, 40) || 'mago',
      consola_version: str_(d.consola_version, 12), etapa: et, segundos_activos: sg, toques: tq, scroll_px: sc, fallos_red: n === 0 ? fr : '', fallos_timeout: n === 0 ? ft : '' });   // los fallos van en la primera fila del envío
    n++;
  });
  return { ok: true, filas: n };
}
function usabilidad_(d) {
  var p = findOne_('planes', 'plan_id', d.plan_id); if (!p) return { ok: false, error: 'plan_no_existe' };
  var m = findOne_('participantes', 'pid', d.pid);
  if (!m || m.grupo_id !== p.grupo_id || m.estado !== 'activo') return { ok: false, error: 'no_miembro' };
  if (p.estado !== 'cerrado') return { ok: false, error: 'plan_no_cerrado' };
  var he = p.hora_encuentro ? new Date(p.hora_encuentro) : null;
  var gp = findOne_('grupos', 'grupo_id', p.grupo_id) || {};   // en modo prueba no hay reloj
  if (gp.modo !== 'prueba' && he && !isNaN(he.getTime()) && new Date() < he) return { ok: false, error: 'retro_antes_del_plan' };
  if (rows_('usabilidad').some(function (r) { return r.plan_id === p.plan_id && r.pid === d.pid; })) return { ok: false, error: 'usabilidad_ya_enviada' };
  var ronda = Number(p.ronda) || 1;
  var sa = seq_(d.seq_activacion), si = seq_(d.seq_interaccion), sc = ronda >= 2 ? seq_(d.seq_continuidad) : '';   // 'na' o vacío → ''
  var omitido = bool_(d.sus_omitido), sus = [];
  for (var i = 1; i <= 10; i++) sus.push(omitido ? '' : escala_(d['sus_' + (i < 10 ? '0' + i : i)]));
  if (sa === '' || si === '' || (!omitido && sus.some(function (x) { return x === ''; }))) return { ok: false, error: 'usabilidad_incompleta' };
  var fila = { plan_id: p.plan_id, pid: d.pid, grupo_id: p.grupo_id, rol: m.rol, experimento: p.experimento, ronda: ronda,
    toma: bool_(d.junto_al_pulso) ? 'con_pulso' : 'diferida',
    dias_desde_encuentro: he && !isNaN(he.getTime()) ? Math.round((new Date() - he) / 864e5 * 10) / 10 : '',
    seq_activacion: sa, seq_interaccion: si, seq_continuidad: sc, sus_puntaje: omitido ? '' : susPuntaje_(sus), sus_omitido: omitido };
  sus.forEach(function (x, k) { fila['sus_' + (k < 9 ? '0' + (k + 1) : (k + 1))] = x; });
  append_('usabilidad', fila);
  return { ok: true, sus_puntaje: fila.sus_puntaje };
}

/** disposición a pagar de CADA persona del parche, por su parte (antes, I5: solo el organizador). Una fila por persona y plan. */
function wtp_(d) {
  var m = findOne_('participantes', 'pid', d.pid); if (!m || m.estado !== 'activo') return { ok: false, error: 'no_miembro' };
  var planId = str_(d.plan_id, 60);
  if (planId) { var p = findOne_('planes', 'plan_id', planId); if (!p || p.grupo_id !== m.grupo_id) return { ok: false, error: 'plan_no_existe' }; }
  if (planId && rows_('wtp').some(function (r) { return r.plan_id === planId && r.pid === d.pid; })) return { ok: false, error: 'wtp_ya_enviada' };
  var enumv = function (v, ok) { v = String(v === undefined || v === null ? '' : v); return ok.indexOf(v) >= 0 ? v : ''; };
  var suscripcion = enumv(d.suscripcion, ['si', 'tal_vez', 'no']);
  var conPrecio = suscripcion !== 'no';   // sin respuesta (frontend anterior) se guardan los precios como antes
  append_('wtp', { pid: d.pid, grupo_id: m.grupo_id, plan_id: planId, rol: m.rol, suscripcion: suscripcion,
    quien_paga: enumv(d.quien_paga, ['organiza', 'dividimos', 'cada_quien', 'nadie']), parches: enumv(d.parches, ['1', '2', '3_mas']),
    muy_barato: conPrecio ? int_(d.muy_barato) : '', barato: conPrecio ? int_(d.barato) : '', caro: conPrecio ? int_(d.caro) : '', muy_caro: conPrecio ? int_(d.muy_caro) : '',
    preventa: conPrecio && bool_(d.preventa) });
  return { ok: true };
}

/** Revocación: se suprimen TODOS los datos de esa persona y, por rigor (I9), el grupo queda desestimado. */
function revocar_(d) {
  var m = findOne_('participantes', 'pid', d.pid); if (!m) return { ok: false, error: 'no_existe' };
  var pid = m.pid, gid = m.grupo_id;
  ['contactos', 'votos', 'retro', 'wtp', 'usabilidad', 'linea_base', 'preferencias'].forEach(function (n) { deleteWhere_(n, function (r) { return r.pid === pid; }); });
  deleteWhere_('eventos', function (r) { return r.pid === pid; });
  if (m.rol === 'organizador') deleteWhere_('linea_base_grupo', function (r) { return r.grupo_id === gid; });   // la línea base del grupo la declaró el organizador (incluye su fatiga)
  updateRow_('participantes', findOne_('participantes', 'pid', pid)._row, { estado: 'revocado' });
  var g = findOne_('grupos', 'grupo_id', gid); if (g) updateRow_('grupos', g._row, { estado: 'excluido', motivo: 'retiro_de_un_miembro' });
  return { ok: true };
}

/* ============================== Gemini ============================== */

function gemini_(prompt, asJson, planId, grupoId, uso) {
  var key = prop_('GEMINI_API_KEY', ''); if (!key) return { ok: false, error: 'sin_gemini_key' };
  var model = prop_('GEMINI_MODEL', 'gemini-2.5-flash');
  var body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.6 } };
  if (asJson) body.generationConfig.responseMimeType = 'application/json';
  var res = sinCandado_(function () {   // v2.14.1: la espera a Gemini (≈ 45 s en proponer_ia) ya no bloquea las demás escrituras
    return UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
      { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
  });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'gemini_' + res.getResponseCode(), detail: res.getContentText().slice(0, 300) };
  var j = JSON.parse(res.getContentText());
  var c = (j.candidates || [])[0];
  var text = c && c.content && c.content.parts ? c.content.parts.map(function (p) { return p.text || ''; }).join('') : '';
  var u = j.usageMetadata || {}, tin = u.promptTokenCount || 0, tout = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
  var costo = tin / 1e6 * parseFloat(prop_('PRICE_IN_PER_M', '0')) + tout / 1e6 * parseFloat(prop_('PRICE_OUT_PER_M', '0'));
  append_('tokens', { plan_id: planId, grupo_id: grupoId, uso: uso, modelo: model, prompt_version: PROMPT_VERSION, tokens_in: tin, tokens_out: tout, costo_usd: Math.round(costo * 1e6) / 1e6 });
  return { ok: true, text: text, usage: { in: tin, out: tout, costo_usd: costo } };
}

/**
 * v2.3.0 · Mago in / mago off (Sync P7c). accion = 'in' | 'off'.
 * 'in' abre una sesión para el plan (o el grupo) que el mago está operando; si ese mago tenía otra abierta, la cierra antes.
 * 'off' la cierra: guarda fin y minutos, y suma una fila en 'operacion' (causa 'sesion') para que el costo humano por plan salga solo (I3).
 */
function sesionMago_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  var mago = str_(d.mago, 40) || 'mago', ahora = new Date();
  function cerrar(r, como) {
    var ini = new Date(r.inicio), min = isNaN(ini.getTime()) ? 0 : Math.round((ahora - ini) / 6e4 * 10) / 10;
    updateRow_('sesiones', r._row, { fin: ahora, minutos: min, estado: como });
    if (min > 0) append_('operacion', { plan_id: r.plan_id, grupo_id: r.grupo_id, experimento: r.experimento, actor: 'mago', minutos: min, causa: 'sesion', nota: r.sesion_id });
    return min;
  }
  var abiertas = rows_('sesiones').filter(function (r) { return r.estado === 'abierta' && r.mago === mago; });
  if (d.accion === 'in') {
    abiertas.forEach(function (r) { cerrar(r, 'cerrada_al_abrir_otra'); });
    var p = d.plan_id ? findOne_('planes', 'plan_id', d.plan_id) : null;
    var g = p ? findOne_('grupos', 'grupo_id', p.grupo_id) : (d.grupo_id ? findOne_('grupos', 'grupo_id', d.grupo_id) : null);
    var sid = id_('s');
    append_('sesiones', { sesion_id: sid, experimento: p ? p.experimento : (g ? g.experimento : str_(d.experimento, 4)), grupo_id: g ? g.grupo_id : '',
      plan_id: p ? p.plan_id : '', mago: mago, inicio: ahora, estado: 'abierta' });
    return { ok: true, sesion_id: sid, inicio: ahora.toISOString() };
  }
  if (d.accion === 'off') {
    var r = abiertas.filter(function (x) { return !d.sesion_id || x.sesion_id === d.sesion_id; }).pop();
    if (!r) return { ok: false, error: 'sin_sesion_abierta' };
    return { ok: true, sesion_id: r.sesion_id, minutos: cerrar(r, 'cerrada') };
  }
  return { ok: false, error: 'faltan_datos' };
}

/* ============================== GET ============================== */

function doGet(e) {
  memoReset_();
  var q = (e && e.parameter) || {};
  try {
    if (q.view === 'plan') return json_(vistaPlan_(q));
    if (q.view === 'invitacion') return json_(vistaInvitacion_(q));
    if (q.view === 'cupo') return json_({ ok: true, abierto: cupoAbierto_() });   // pública, sin datos
    if (q.view === 'resolver' && (isMotor_(q.key) || isAdmin_(q.key))) return json_(vistaResolver_(q));
    if (q.view === 'motor' && (isMotor_(q.key) || isAdmin_(q.key))) return json_(vistaMotor_(q));   // v2.11.0 · n8n.N27
    if (q.view === 'miembros_relay' && isRelay_(q.key)) return json_(vistaMiembrosRelay_(q));   // v2.11.0 · grp.G3
    if (!isAdmin_(q.key)) return json_({ ok: false, error: 'no_autorizado' });
    if (q.view === 'mago') return json_(vistaMago_(q));
    if (q.view === 'panel') return json_(vistaPanel_());
    return json_({ ok: false, error: 'vista_desconocida' });
  } catch (err) { return json_({ ok: false, error: String(err) }); }
}

/** para el motor. Número de WhatsApp → pid y rol de esa persona en el grupo activo. Nunca devuelve nombres ni otros números. */
function vistaResolver_(q) {
  var t = String(q.wa || '').replace(/\D/g, '').slice(-10); if (t.length < 7 || !q.grupo_id) return { ok: false, error: 'faltan_datos' };
  var act = {}; activos_(String(q.grupo_id)).forEach(function (p) { act[p.pid] = p.rol; });
  var c = rows_('contactos').filter(function (x) { return act[x.pid] && String(x.whatsapp).replace(/\D/g, '').slice(-10) === t; })[0];
  return c ? { ok: true, pid: c.pid, rol: act[c.pid] } : { ok: false, error: 'no_miembro' };
}

/** v2.11.0 · lo que lee el motor de E1.5 (n8n.N27). Solo grupos E2. Sin nombres, números, preferencias ni textos libres.
 *  ?grupo_id= limita a un grupo. Los miembros van por pid, con su rol y su disponibilidad (para el cruce de agendas). */
function vistaMotor_(q) {
  var gidQ = q && q.grupo_id ? String(q.grupo_id) : '';
  var gs = rows_('grupos').filter(function (g) { return g.experimento === 'E2' && (!gidQ || g.grupo_id === gidQ); });
  var ids = {}; gs.forEach(function (g) { ids[g.grupo_id] = 1; });
  var part = rows_('participantes').filter(function (p) { return ids[p.grupo_id] && p.estado === 'activo'; });
  var dispoP = {}; rows_('linea_base').forEach(function (b) { if (ids[b.grupo_id] && b.disponibilidad) dispoP[b.pid] = String(b.disponibilidad); });
  var lbs = {}; rows_('linea_base_grupo').forEach(function (b) { if (ids[b.grupo_id]) lbs[b.grupo_id] = b; });
  var t_ = function (v) { var d = v ? new Date(v) : null; return d && !isNaN(d.getTime()) ? d.toISOString() : ''; };
  var grupos = gs.map(function (g) {
    var mi = part.filter(function (p) { return p.grupo_id === g.grupo_id; });
    var ult = mi.reduce(function (m, p) { var t = new Date(p.ts).getTime(); return isNaN(t) ? m : Math.max(m, t); }, 0);
    return { grupo_id: g.grupo_id, modo: g.modo || 'piloto', estado: g.estado, tipo_grupo: g.tipo_grupo, version: g.version || 'v1',
      n_invitados: Number(g.n_invitados) || 0, n_consentidos: mi.length, t_ultima_aceptacion: ult ? new Date(ult).toISOString() : '',
      codigo_invitacion: g.estado === 'reclutando' ? g.codigo_invitacion : '',   // para el recordatorio de aceptación (acep.M1–M4)
      disponibilidad: String((lbs[g.grupo_id] || {}).disponibilidad || ''),
      miembros: mi.map(function (p) { return { pid: p.pid, rol: p.rol, disponibilidad: dispoP[p.pid] || '' }; }) };
  });
  var votos = rows_('votos'), evs = rows_('eventos'), rts = rows_('retro'), usb = rows_('usabilidad'), pmg = rows_('pulso_mago');
  var planes = rows_('planes').filter(function (p) { return ids[p.grupo_id]; }).map(function (p) {
    var o = { plan_id: p.plan_id, grupo_id: p.grupo_id, ronda: p.ronda, version: p.version, estado: p.estado, elegida: p.elegida === '' ? null : p.elegida,
      opciones: (function () { try { return JSON.parse(p.opciones_json || '[]'); } catch (x) { return []; } })(),
      hora_encuentro: t_(p.hora_encuentro), t_publicado: t_(p.t_publicado), t_cerrado: t_(p.t_cerrado), causa_caida: p.causa_caida || '', failover: p.failover || '',
      n_invitados: Number(p.n_invitados) || 0, n_consentidos: Number(p.n_consentidos) || 0, n_apuntados: Number(p.n_apuntados) || 0, n_llegaron: Number(p.n_asistentes) || 0 };
    o.conteo = {}; o.vetos = 0; o.votos_por_pid = {};
    votos.filter(function (v) { return v.plan_id === p.plan_id; }).forEach(function (v) {
      if (bool_(v.veto)) { o.vetos++; o.votos_por_pid[v.pid] = 'veto'; } else { o.conteo[v.opcion] = (o.conteo[v.opcion] || 0) + 1; o.votos_por_pid[v.pid] = v.opcion; } });
    o.estado_por_pid = {};
    evs.filter(function (e) { return e.plan_id === p.plan_id && e.pid !== ''; }).sort(function (a, b) { return new Date(a.ts) - new Date(b.ts); })
      .forEach(function (e) { var s = o.estado_por_pid[e.pid] || {}; if (e.tipo === 'me_apunto') s.apuntado = true; if (e.tipo === 'no_puedo') s.apuntado = false;
        if (e.tipo === 'checkpoint_llegada') { s.llego = true; s.apuntado = true; } if (e.tipo === 'llego_casa') s.casa = true; o.estado_por_pid[e.pid] = s; });
    o.n_en_casa = Object.keys(o.estado_por_pid).filter(function (k) { return o.estado_por_pid[k].casa; }).length;
    o.mensajes = {};
    evs.filter(function (e) { return e.plan_id === p.plan_id && e.pid === ''; }).forEach(function (e) { (o.mensajes[e.tipo] = o.mensajes[e.tipo] || []).push(t_(e.ts)); });
    o.retro_pids = rts.filter(function (r) { return r.plan_id === p.plan_id; }).map(function (r) { return r.pid; });
    o.usabilidad_pids = usb.filter(function (r) { return r.plan_id === p.plan_id; }).map(function (r) { return r.pid; });
    o.pulso_mago = pmg.some(function (x) { return x.plan_id === p.plan_id; });
    return o;
  });
  return { ok: true, v: 1, grupos: grupos, planes: planes };
}

/** v2.11.0 · solo para el relay (RELAY_KEY, grp.G3): crear el grupo de WhatsApp y el respaldo por enlace (grp.G1 = B, grp.G4 = a).
 *  Un grupo de E1.5 activo. Nunca devuelve preferencias, encuestas ni nada de la investigación.
 *  v2.12.0 (D8, dec. equipo 29/11: el recordatorio de aceptación sale solo, acep.M1–M4): en `reclutando` responde SOLO a quien
 *  organiza (la única persona a la que E1 le escribe en esa etapa) y marca `reclutando: true`. Así el relay no puede escribirle a nadie
 *  más del parche antes de que todos acepten. */
function vistaMiembrosRelay_(q) {
  var g = findOne_('grupos', 'grupo_id', String((q && q.grupo_id) || ''));
  if (!g) return { ok: false, error: 'grupo_no_existe' };
  if (g.experimento !== 'E2') return { ok: false, error: 'solo_e15' };
  var reclutando = g.estado === 'reclutando';
  if (g.estado !== 'activo' && !reclutando) return { ok: false, error: 'grupo_no_elegible:' + g.estado };
  var nombres = {}; rows_('contactos').forEach(function (c) { nombres[c.pid] = c; });
  var miembros = activos_(g.grupo_id).filter(function (p) { return !reclutando || p.rol === 'organizador'; }).map(function (p) { var c = nombres[p.pid] || {};
    return { pid: p.pid, rol: p.rol, whatsapp: String(c.whatsapp || ''), nombre_pila: String(c.nombre_pila || '') }; });
  return { ok: true, grupo_id: g.grupo_id, nombre: g.nombre || '', reclutando: reclutando, miembros: miembros };
}

/** ¿el piloto recibe grupos nuevos desde la landing? Lo decide el equipo (propiedad CUPO_ABIERTO), no un conteo. */
function cupoAbierto_() { return String(prop_('CUPO_ABIERTO', 'no')).toLowerCase() === 'si'; }
/** lista de espera de la landing. Minimización: nombre de pila y WhatsApp, solo con autorización y mayoría de edad. */
function listaEspera_(d) {
  if (!(bool_(d.autoriza_datos) && bool_(d.mayor_18))) return { ok: false, error: 'faltan_autorizaciones' };
  var crudo = str_(d.whatsapp, 24).trim(), nombre = limpiar_(str_(d.nombre_pila, 40)).trim(), tel = crudo.replace(/\D/g, '');
  if (!nombre) return { ok: false, error: 'falta_nombre' };
  // 2.13.0 (indicativo): sin + se asume Colombia (celular de 10 dígitos que empieza por 3); con + o 00, cualquier país (E.164, 8 a 15 dígitos)
  if (crudo.indexOf('00') === 0) tel = tel.slice(2);
  if (/^3\d{9}$/.test(tel)) tel = '57' + tel;
  else if (/^57/.test(tel) && !/^573\d{9}$/.test(tel) && tel.length <= 12) return { ok: false, error: 'whatsapp_invalido' };
  else if (!/^(\+|00)/.test(crudo) && !/^573\d{9}$/.test(tel)) return { ok: false, error: 'whatsapp_invalido' };
  if (tel.length < 8 || tel.length > 15) return { ok: false, error: 'whatsapp_invalido' };
  var tam = int_(d.tamano_grupo); if (tam !== '' && (tam < 2 || tam > MAX_GRUPO)) tam = '';
  var origen = str_(d.origen, 20).replace(/[^\w-]/g, '');
  if (rows_('lista_espera').some(function (r) { return String(r.whatsapp).replace(/\D/g, '') === tel; })) return { ok: true, ya_estaba: true };
  append_('lista_espera', { espera_id: id_('e'), nombre_pila: nombre, whatsapp: '+' + tel, tamano_grupo: tam, origen: origen,
    autoriza_datos: true, mayor_18: true, aviso_version: prop_('AVISO_VERSION', 'v1'), estado: 'en_espera' });
  avisarEquipo_('Sintonía · alguien se anotó en la lista de espera', 'Una persona se anotó en la lista de espera' + (origen ? ' (llegó por ' + origen + ')' : '') +
    (tam !== '' ? ', con un parche de ' + tam + ' personas' : '') + '. Sus datos están en la hoja lista_espera.');
  return { ok: true };
}

/** 2.13.0 · feedback abierto. Cualquiera con el enlace; se guarda en su propia hoja, aparte de E1/E1.5.
 *  Minimización: los textos pasan por limpiar_ y quitarSensibles_. Freno: 40 respuestas cada 10 minutos para todo el enlace. */
var FEEDBACK_ROLES_ = ['organiza', 'parche', 'probo'];
function feedbackAbierto_(d) {
  if (str_(d.web, 200).trim()) return { ok: true };   // campo trampa: un bot lo llena; no se guarda nada
  if (!(bool_(d.autoriza_datos) && bool_(d.mayor_18))) return { ok: false, error: 'faltan_autorizaciones' };
  var texto = function (v) { return quitarSensibles_(limpiar_(str_(v, 600))).trim(); };
  var rol = FEEDBACK_ROLES_.indexOf(String(d.rol)) >= 0 ? String(d.rol) : '';
  var rep = ['si', 'tal_vez', 'no'].indexOf(String(d.repetiria)) >= 0 ? String(d.repetiria) : '';
  var sirvio = texto(d.que_sirvio), cambiaria = texto(d.que_cambiaria);
  // SEQ (1–7) por momento y SUS (10 × 1–5), con los mismos ítems de retro.html. Cada SEQ puede quedar en «no aplica» (vacío);
  // el SUS va completo o se omite entero: uno a medias no se guarda.
  var sa = seq_(d.seq_activacion), si = seq_(d.seq_interaccion), sc = seq_(d.seq_continuidad), omitido = bool_(d.sus_omitido), sus = [];
  for (var i = 1; i <= 10; i++) sus.push(omitido ? '' : escala_(d['sus_' + (i < 10 ? '0' + i : i)]));
  var susVacio = sus.every(function (x) { return x === ''; });
  if (!omitido && !susVacio && sus.some(function (x) { return x === ''; })) return { ok: false, error: 'usabilidad_incompleta' };
  // 2.14.4 · precio, con la misma regla que retro_publica: si dice «No», sin precios ni preventa
  var enumv = function (v, ok) { v = String(v === undefined || v === null ? '' : v); return ok.indexOf(v) >= 0 ? v : ''; };
  var suscripcion = enumv(d.suscripcion, ['si', 'tal_vez', 'no']), conPrecio = suscripcion !== 'no';
  var precio = { suscripcion: suscripcion, quien_paga: enumv(d.quien_paga, ['organiza', 'dividimos', 'cada_quien', 'nadie']), parches: enumv(d.parches, ['1', '2', '3_mas']),
    preventa: conPrecio && bool_(d.preventa) };
  ['muy_barato', 'barato', 'caro', 'muy_caro'].forEach(function (k) { precio[k] = conPrecio ? int_(d[k]) : ''; });
  if (!rep && !sirvio && !cambiaria && sa === '' && si === '' && sc === '' && susVacio && !suscripcion) return { ok: false, error: 'feedback_vacio' };
  try {
    var cache = CacheService.getScriptCache(), k = 'fb_cupo_' + Math.floor(Date.now() / 6e5), n = Number(cache.get(k) || 0);
    if (n >= 40) return { ok: false, error: 'feedback_saturado' };
    cache.put(k, String(n + 1), 660);
  } catch (x) {}
  var fila = { feedback_id: id_('f'), rol: rol, repetiria: rep, que_sirvio: sirvio, que_cambiaria: cambiaria,
    seq_activacion: sa, seq_interaccion: si, seq_continuidad: sc, sus_puntaje: omitido || susVacio ? '' : susPuntaje_(sus), sus_omitido: omitido || susVacio,
    origen: str_(d.origen, 20).replace(/[^\w-]/g, ''), mayor_18: true, autoriza_datos: true, aviso_version: prop_('AVISO_VERSION', 'v1') };
  sus.forEach(function (x, k) { fila['sus_' + (k < 9 ? '0' + (k + 1) : (k + 1))] = x; });
  Object.assign(fila, precio);
  append_('feedback_abierto', fila);
  return { ok: true };
}

/**
 * 2.14.3 · Encuesta de cierre pública (retro.html sin enlace personal). Las mismas preguntas que la retro, la usabilidad y el precio,
 * en una sola fila, sin pid ni grupo: fuente aparte, como feedback_abierto. Con 18+ y autorización, campo trampa y cupo por 10 min.
 */
function retroPublica_(d) {
  if (str_(d.web, 200).trim()) return { ok: true };   // campo trampa: un bot lo llena; no se guarda nada
  if (!(bool_(d.autoriza_datos) && bool_(d.mayor_18))) return { ok: false, error: 'faltan_autorizaciones' };
  var enumv = function (v, ok) { v = String(v === undefined || v === null ? '' : v); return ok.indexOf(v) >= 0 ? v : ''; };
  var texto = function (v, n) { return quitarSensibles_(limpiar_(str_(v, n))).trim(); };
  var rol = enumv(d.rol, ['organizador', 'miembro']);
  var omitido = bool_(d.sus_omitido), sus = [];
  for (var i = 1; i <= 10; i++) sus.push(omitido ? '' : escala_(d['sus_' + (i < 10 ? '0' + i : i)]));
  var susVacio = sus.every(function (x) { return x === ''; });
  if (!omitido && !susVacio && sus.some(function (x) { return x === ''; })) return { ok: false, error: 'usabilidad_incompleta' };
  var fila = { respuesta_id: id_('rp'), rol: rol, fatiga_post: escala_(d.fatiga_post), carga_organizador: rol === 'organizador' ? escala_(d.carga_organizador) : '',
    satisfaccion_plan: escala_(d.satisfaccion_plan), sentimiento: str_(d.sentimiento, 20).replace(/[^\w]/g, ''),
    seq_activacion: seq_(d.seq_activacion), seq_interaccion: seq_(d.seq_interaccion), confort_bot: escala_(d.confort_bot),
    repetiria: enumv(d.repetiria, ['si', 'tal_vez', 'no']), sus_puntaje: omitido || susVacio ? '' : susPuntaje_(sus), sus_omitido: omitido || susVacio,
    suscripcion: enumv(d.suscripcion, ['si', 'tal_vez', 'no']), quien_paga: enumv(d.quien_paga, ['organiza', 'dividimos', 'cada_quien', 'nadie']), parches: enumv(d.parches, ['1', '2', '3_mas']),
    que_agregaria: texto(d.que_agregaria, 300), comentario: texto(d.comentario, 600),
    origen: str_(d.origen, 20).replace(/[^\w-]/g, ''), mayor_18: true, autoriza_datos: true, aviso_version: prop_('AVISO_VERSION', 'v1') };
  var conPrecio = fila.suscripcion !== 'no';
  ['muy_barato', 'barato', 'caro', 'muy_caro'].forEach(function (k) { fila[k] = conPrecio ? int_(d[k]) : ''; });
  fila.preventa = conPrecio && bool_(d.preventa);
  var hay = ['fatiga_post', 'satisfaccion_plan', 'seq_activacion', 'seq_interaccion', 'confort_bot', 'repetiria', 'suscripcion', 'que_agregaria', 'comentario']
    .some(function (k) { return fila[k] !== ''; });
  if (!hay && susVacio) return { ok: false, error: 'feedback_vacio' };
  try {
    var cache = CacheService.getScriptCache(), k = 'rp_cupo_' + Math.floor(Date.now() / 6e5), n = Number(cache.get(k) || 0);
    if (n >= 60) return { ok: false, error: 'feedback_saturado' };
    cache.put(k, String(n + 1), 660);
  } catch (x) {}
  sus.forEach(function (x, j) { fila['sus_' + (j < 9 ? '0' + (j + 1) : (j + 1))] = x; });
  append_('retro_publica', fila);
  return { ok: true };
}

/** vista pública de una invitación. Solo estado y modo: ni nombres, ni condición E1/E2, ni conteos. */
function vistaInvitacion_(q) {
  var g = findOne_('grupos', 'codigo_invitacion', str_(q.inv, 20).toUpperCase());
  if (!g) return { ok: false, error: 'invitacion_invalida' };
  var n = activos_(g.grupo_id).length, inv = Number(g.n_invitados) || MAX_GRUPO;
  var lb = findOne_('linea_base_grupo', 'grupo_id', g.grupo_id), fx = String((lb && lb.disponibilidad) || '').match(/fechas:\s*([^·]*)/);
  var fechas = fx ? fx[1].split(',').map(function (x) { return x.trim(); }).filter(function (x) { return /^\d{4}\/\d{2}\/\d{2}$/.test(x); }) : [];
  return { ok: true, estado: g.estado, modo: g.modo || 'piloto', experimento: g.experimento === 'E2' ? 'E2' : 'E1', lleno: n >= Math.min(MAX_GRUPO, inv), fechas: fechas };   // 2.14.2: unirse muestra la 4.ª autorización de su condición
}

/** sin plan_id, devuelve el plan más reciente del grupo de esa persona (un solo enlace por grupo). */
function vistaPlan_(q) {
  var me0 = findOne_('participantes', 'pid', q.pid);
  if (me0 && me0.estado === 'revocado') return { ok: false, error: 'revocado' };
  if (!me0 || me0.estado !== 'activo') return { ok: false, error: 'no_miembro' };
  var p = q.plan_id ? findOne_('planes', 'plan_id', q.plan_id) : null;
  if (!q.plan_id) { var ps = rows_('planes').filter(function (x) { return x.grupo_id === me0.grupo_id; }); p = ps.length ? ps[ps.length - 1] : null; }
  var g = findOne_('grupos', 'grupo_id', me0.grupo_id) || {};
  if (!p) {
    var res = { ok: true, estado: 'sin_plan', grupo_estado: g.estado, experimento: me0.experimento, rol: me0.rol, modo: g.modo || 'piloto',
      n_invitados: Number(g.n_invitados) || '', n_consentidos: activos_(me0.grupo_id).length };
    if (me0.rol === 'organizador' && g.estado === 'reclutando') res.codigo_invitacion = g.codigo_invitacion;   // el organizador recupera su invitación
    return res;
  }
  if (!miembroValido_(q.pid, p.grupo_id)) return { ok: false, error: 'no_miembro' };
  if (['votando', 'cerrado', 'caido'].indexOf(p.estado) < 0) return { ok: true, estado: 'preparando', plan_id: p.plan_id, rol: me0.rol, experimento: me0.experimento, failover: p.failover || '', modo: g.modo || 'piloto' };
  var votos = rows_('votos').filter(function (v) { return v.plan_id === p.plan_id; }), conteo = {}, vetos = 0, mio = null;
  votos.forEach(function (v) { if (bool_(v.veto)) vetos++; else conteo[v.opcion] = (conteo[v.opcion] || 0) + 1; if (v.pid === q.pid) mio = bool_(v.veto) ? 'veto' : v.opcion; });
  var me = findOne_('participantes', 'pid', q.pid);
  var ev = rows_('eventos').filter(function (e) { return e.plan_id === p.plan_id && e.pid === q.pid; })
    .sort(function (x, y) { return new Date(x.ts) - new Date(y.ts); });
  var apuntado = false, llego = false;
  ev.forEach(function (e) { if (e.tipo === 'me_apunto') apuntado = true; if (e.tipo === 'no_puedo') apuntado = false; if (e.tipo === 'checkpoint_llegada') { llego = true; apuntado = true; } });
  var ya_retro = rows_('retro').some(function (r) { return r.plan_id === p.plan_id && r.pid === q.pid; });
  var ya_usab = rows_('usabilidad').some(function (r) { return r.plan_id === p.plan_id && r.pid === q.pid; });
  return { ok: true, plan_id: p.plan_id, experimento: p.experimento, failover: p.failover || '', estado: p.estado, modo: g.modo || 'piloto', ronda: p.ronda, opciones: JSON.parse(p.opciones_json || '[]'), conteo: conteo, vetos: vetos,
    mi_voto: mio, rol: me ? me.rol : '', elegida: p.elegida === '' ? null : p.elegida, hora_encuentro: p.hora_encuentro || '',
    n_invitados: p.n_invitados, n_apuntados: p.n_apuntados, n_votos: votos.length, yo: { apuntado: apuntado, llego: llego, retro: ya_retro, usabilidad: ya_usab } };
}

function vistaMago_(q) {
  var conInv = !q || String(q.inv) !== '0';   // la consola pide el inventario una vez y lo guarda
  var nombres = {}; rows_('contactos').forEach(function (c) { nombres[c.pid] = { nombre: c.nombre_pila, whatsapp: c.whatsapp }; });
  var part = rows_('participantes').filter(function (p) { return p.estado === 'activo'; });
  var lbs = {}; rows_('linea_base_grupo').forEach(function (b) { lbs[b.grupo_id] = b; });
  var dispoP = {}; rows_('linea_base').forEach(function (b) { if (b.disponibilidad) dispoP[b.pid] = String(b.disponibilidad); });
  var grupos = rows_('grupos').map(function (g) {
    return { grupo_id: g.grupo_id, experimento: g.experimento, modo: g.modo, estado: g.estado, motivo: g.motivo, version: g.version,
      tipo_grupo: g.tipo_grupo, n_invitados: g.n_invitados, codigo_invitacion: g.codigo_invitacion, nombre: g.nombre || '',
      disponibilidad: (lbs[g.grupo_id] || {}).disponibilidad || '',
      miembros: part.filter(function (p) { return p.grupo_id === g.grupo_id; }).map(function (p) {
        return { pid: p.pid, rol: p.rol, ts: p.ts, nombre: (nombres[p.pid] || {}).nombre || '', whatsapp: (nombres[p.pid] || {}).whatsapp || '', disponibilidad: dispoP[p.pid] || '' }; }),   // + disponibilidad   // + ts (hora en que aceptó)
      preferencias: rows_('preferencias').filter(function (r) { return r.grupo_id === g.grupo_id; }).map(function (r) { return r.resumen; }) };
  });
  var votos = rows_('votos'), evs = rows_('eventos'), oper = rows_('operacion'), rts = rows_('retro'), usb = rows_('usabilidad'), decs = rows_('decisiones'), pmg = rows_('pulso_mago');
  var planes = rows_('planes').map(function (p) {
    var o = {}; SHEETS.planes.forEach(function (c) { o[c] = p[c]; });
    o.decisiones = decs.filter(function (x) { return x.plan_id === p.plan_id; }).map(function (x) { return { ronda_votacion: x.ronda_votacion, resultado: x.resultado, votaron: x.votaron, total: x.total, votos_opciones: x.votos_opciones, cualquiera: x.cualquiera, ninguna: x.ninguna, ts: x.ts }; });
    // quién ya respondió el pulso y la usabilidad (para enviar el complemento de W1 solo a quien falta)
    o.pulso_mago = pmg.some(function (x) { return x.plan_id === p.plan_id; });
    o.retro_pids = rts.filter(function (r) { return r.plan_id === p.plan_id; }).map(function (r) { return r.pid; });
    o.usabilidad_pids = usb.filter(function (r) { return r.plan_id === p.plan_id; }).map(function (r) { return r.pid; });
    // la consola ve el conteo y el estado de cada persona (para registrar lo que pasa en el chat del E1)
    o.conteo = {}; o.vetos = 0; o.votos_por_pid = {};
    votos.filter(function (v) { return v.plan_id === p.plan_id; }).forEach(function (v) {
      if (bool_(v.veto)) { o.vetos++; o.votos_por_pid[v.pid] = 'veto'; } else { o.conteo[v.opcion] = (o.conteo[v.opcion] || 0) + 1; o.votos_por_pid[v.pid] = v.opcion; } });
    // minutos humanos registrados (I3) y mensajes del mago marcados, visibles para todo el equipo
    var op = oper.filter(function (x) { return x.plan_id === p.plan_id; });
    o.minutos = op.reduce(function (s, x) { return s + (Number(x.minutos) || 0); }, 0); o.bloques = op.length;
    o.mensajes = {};
    evs.filter(function (e) { return e.plan_id === p.plan_id && e.pid === ''; }).forEach(function (e) { (o.mensajes[e.tipo] = o.mensajes[e.tipo] || []).push(e.ts); });
    o.estado_por_pid = {};
    evs.filter(function (e) { return e.plan_id === p.plan_id && e.pid !== ''; }).sort(function (a, b) { return new Date(a.ts) - new Date(b.ts); })
      .forEach(function (e) { var s = o.estado_por_pid[e.pid] || {}; if (e.tipo === 'me_apunto') s.apuntado = true; if (e.tipo === 'no_puedo') s.apuntado = false;
        if (e.tipo === 'checkpoint_llegada') { s.llego = true; s.apuntado = true; } if (e.tipo === 'llego_casa') s.casa = true; o.estado_por_pid[e.pid] = s; });
    return o;
  });
  var copia = function (i) { var o = {}; SHEETS.inventario.concat(['macro_zona', 'latitud', 'longitud', 'franja_horaria']).forEach(function (c) { if (i[c] !== undefined) o[c] = i[c]; }); return o; };   // + coordenadas para Maps
  var inventario = conInv ? inventarioActivo_().map(copia) : null, pendiente = conInv ? inventarioPendiente_().map(copia) : null;
  // una sesión abierta hace más de 4 h se cierra sola SIN sumar minutos (estado cerrada_auto); la consola pide registrar los reales a mano
  var ses = rows_('sesiones'), limite = Date.now() - 4 * 36e5;
  ses.forEach(function (r) { if (r.estado === 'abierta' && new Date(r.inicio).getTime() < limite) { updateRow_('sesiones', r._row, { fin: new Date(), minutos: '', estado: 'cerrada_auto' }); r.estado = 'cerrada_auto'; } });
  var sesionesAbiertas = ses.filter(function (r) { return r.estado === 'abierta'; }).map(function (r) {
    return { sesion_id: r.sesion_id, mago: r.mago, plan_id: r.plan_id, grupo_id: r.grupo_id, experimento: r.experimento, inicio: r.inicio }; });
  var planIds = {}; planes.forEach(function (p) { planIds[p.plan_id] = 1; });   // no pide minutos de planes borrados al empezar el piloto
  var sesionesPorRevisar = ses.filter(function (r) { return r.estado === 'cerrada_auto' && (!r.plan_id || planIds[r.plan_id]); }).map(function (r) {
    return { sesion_id: r.sesion_id, mago: r.mago, plan_id: r.plan_id, grupo_id: r.grupo_id, inicio: r.inicio }; });
  return { ok: true, sesiones_abiertas: sesionesAbiertas, sesiones_por_revisar: sesionesPorRevisar, grupos: grupos, planes: planes, inventario: inventario, inventario_pendiente: pendiente, n_inventario: inventarioActivo_().length, cambios: rows_('cambios').map(function (c) { return { ts: c.ts, experimento: c.experimento, version: c.version, descripcion: c.descripcion }; }),
    registros: conteoRegistros_(), conservar_al_limpiar: CONSERVAR_AL_LIMPIAR,
    bitacora: rows_('bitacora').slice(-5).map(function (b) { return { ts: b.ts, accion: b.accion, detalle: b.detalle, respaldo_url: b.respaldo_url }; }) };
}

/** Panel: todos los grupos no excluidos, de piloto y de prueba (dec. 4/12: los de prueba cuentan y se marcan; I9). Métrica principal: personas que llegaron / personas invitadas (I2). */
function vistaPanel_() {
  var grupos = rows_('grupos'), planes = rows_('planes'), votos = rows_('votos'), retro = rows_('retro'), tokens = rows_('tokens'),
      oper = rows_('operacion'), wtp = rows_('wtp'), lbg = rows_('linea_base_grupo'), part = rows_('participantes'), usb = rows_('usabilidad');
  var validos = {}; grupos.forEach(function (g) { if (g.estado !== 'excluido') validos[g.grupo_id] = g; });   // 2.13.0: modo prueba incluido
  var costoHora = parseFloat(prop_('COSTO_HORA_HUMANA_COP', '0'));
  var tolMs = (parseFloat(prop_('TOLERANCIA_MIN', '15')) || 0) * 6e4;
  var eventos = rows_('eventos');
  function mean(a) { a = a.filter(function (x) { return x !== '' && x !== null && !isNaN(x); }); return a.length ? a.reduce(function (s, x) { return s + Number(x); }, 0) / a.length : null; }
  function sum(a, k) { return a.reduce(function (s, x) { return s + (Number(x[k]) || 0); }, 0); }
  var porExp = {};
  ['E1', 'E2'].forEach(function (x) {
    var gs = Object.keys(validos).filter(function (k) { return validos[k].experimento === x; });
    var pl = planes.filter(function (p) { return p.experimento === x && validos[p.grupo_id] && !p.failover; });   // sin planes con cambio de canal
    var ids = pl.map(function (p) { return p.plan_id; });
    var cerr = pl.filter(function (p) { return p.estado === 'cerrado'; });
    var decs = rows_('decisiones');
    var sinVeto = cerr.filter(function (p) { return !votos.some(function (v) { return v.plan_id === p.plan_id && bool_(v.veto); }) &&
      !decs.some(function (x) { return x.plan_id === p.plan_id && (x.resultado === 'ninguna' || Number(x.ninguna) > 0); }); });   // también con decisiones por ronda
    var rondas = cerr.map(function (p) { var k = decs.filter(function (x) { return x.plan_id === p.plan_id; }).length; return k || ''; });
    var horas = cerr.map(function (p) { return p.t_publicado && p.t_cerrado ? (new Date(p.t_cerrado) - new Date(p.t_publicado)) / 36e5 : ''; });
    var rOrg = retro.filter(function (q) { return ids.indexOf(q.plan_id) >= 0 && q.rol === 'organizador'; });
    var rTodos = retro.filter(function (q) { return ids.indexOf(q.plan_id) >= 0; });
    var tk = tokens.filter(function (t) { return ids.indexOf(t.plan_id) >= 0; });
    var op = oper.filter(function (o) { return ids.indexOf(o.plan_id) >= 0; });
    var minutos = sum(op, 'minutos'), usd = sum(tk, 'costo_usd');
    var cerradosPorGrupo = {}; cerr.forEach(function (p) { cerradosPorGrupo[p.grupo_id] = (cerradosPorGrupo[p.grupo_id] || 0) + 1; });
    var causas = {}; op.forEach(function (o) { causas[o.causa] = (causas[o.causa] || 0) + (Number(o.minutos) || 0); });
    // Capa 2: primera llegada de cada persona vs. hora de encuentro + tolerancia
    var llegadas = 0, aTiempo = 0;
    pl.forEach(function (p) {
      if (!p.hora_encuentro) return;
      var limite = new Date(p.hora_encuentro).getTime() + tolMs, primera = {};
      eventos.forEach(function (e) { if (e.plan_id === p.plan_id && e.tipo === 'checkpoint_llegada' && e.pid !== '') {
        var t = new Date(e.ts).getTime(); if (!(e.pid in primera) || t < primera[e.pid]) primera[e.pid] = t; } });
      Object.keys(primera).forEach(function (k) { llegadas++; if (primera[k] <= limite) aTiempo++; });
    });
    // Capa 1: least misery = satisfacción MÍNIMA del grupo con el plan; se promedia entre planes cerrados con retro
    var minimos = cerr.map(function (p) {
      var s = rTodos.filter(function (q) { return q.plan_id === p.plan_id && q.satisfaccion_plan !== ''; }).map(function (q) { return Number(q.satisfaccion_plan); });
      return s.length ? Math.min.apply(null, s) : '';
    });
    var caidas = {}; pl.forEach(function (p) { if (p.estado === 'caido') { var c = p.causa_caida || 'sin_causa'; caidas[c] = (caidas[c] || 0) + 1; } });
    porExp[x] = {
      grupos: gs.length,
      tipos_grupo: gs.reduce(function (o, k) { var t = validos[k].tipo_grupo; o[t] = (o[t] || 0) + 1; return o; }, {}),
      planes: pl.length, planes_cerrados: cerr.length, planes_caidos: pl.filter(function (p) { return p.estado === 'caido'; }).length,
      caidas_por_causa: caidas,
      capa1_least_misery_prom: mean(minimos), capa1_planes_con_retro: minimos.filter(function (x) { return x !== ''; }).length,
      capa2_llegadas_a_tiempo: llegadas ? aTiempo / llegadas : null, capa2_llegadas_medidas: llegadas,
      embudo: { invitados: sum(pl, 'n_invitados'), consentidos: sum(pl, 'n_consentidos'), apuntados: sum(pl, 'n_apuntados'), llegaron: sum(pl, 'n_asistentes') },
      metrica_principal_llegaron_sobre_invitados: sum(pl, 'n_invitados') ? sum(pl, 'n_asistentes') / sum(pl, 'n_invitados') : null,
      llegaron_sobre_apuntados: sum(pl, 'n_apuntados') ? sum(pl, 'n_asistentes') / sum(pl, 'n_apuntados') : null,
      cierres_sin_veto: cerr.length ? sinVeto.length / cerr.length : null,
      horas_a_cierre_prom: mean(horas),
      rondas_votacion_prom: mean(rondas), rondas_votacion_n: rondas.filter(function (x) { return x !== ''; }).length,
      repeticion_grupos_2_planes: Object.keys(cerradosPorGrupo).filter(function (k) { return cerradosPorGrupo[k] >= 2; }).length,
      organizador: { carga_prom: mean(rOrg.map(function (q) { return q.carga_organizador; })), fatiga_post_prom: mean(rOrg.map(function (q) { return q.fatiga_post; })), n: rOrg.length },
      todos: { valor_final_prom: mean(rTodos.map(function (q) { return q.valor_final; })), confort_bot_prom: mean(rTodos.map(function (q) { return q.confort_bot; })),
        repetiria_si: rTodos.filter(function (q) { return String(q.repetiria) === 'si'; }).length, n: rTodos.length },
      costo: { tokens_usd: usd, minutos_humanos: minutos, minutos_por_causa: causas,
        costo_humano_cop: costoHora ? minutos / 60 * costoHora : null,
        usd_tokens_por_plan_cerrado: cerr.length ? usd / cerr.length : null, minutos_por_plan_cerrado: cerr.length ? minutos / cerr.length : null },
      versiones: pl.reduce(function (o, p) { o[p.version] = (o[p.version] || 0) + 1; return o; }, {}),
      usabilidad: resumenUsab_(usb.filter(function (u) { return ids.indexOf(u.plan_id) >= 0; }), mean),   // fuera de I4
      consola: resumenConsola_(ids, mean)   // la propia herramienta del mago
    };
  });
  var lb = lbg.filter(function (b) { return validos[b.grupo_id]; });
  return {
    ok: true,
    nota: 'Grupos no desestimados, de piloto y de prueba (dec. 4/12; los de prueba se marcan en grupos_prueba). Comparación E1 (mago) / E1.5 (automatizado) descriptiva; n pequeño.',
    grupos_excluidos: grupos.filter(function (g) { return g.estado === 'excluido'; }).map(function (g) { return { grupo_id: g.grupo_id, experimento: g.experimento, modo: g.modo || 'piloto', motivo: g.motivo }; }),
    grupos_prueba: grupos.filter(function (g) { return g.modo === 'prueba' && g.estado !== 'excluido'; }).length,   // 2.13.0: incluidos en las cifras; se cuentan y se listan para marcarlos
    grupos_prueba_ids: grupos.filter(function (g) { return g.modo === 'prueba' && g.estado !== 'excluido'; }).map(function (g) { return { grupo_id: g.grupo_id, experimento: g.experimento }; }),
    feedback_abierto: resumenFeedback_(),
    planes_con_cambio_de_canal: planes.filter(function (p) { return p.failover && validos[p.grupo_id]; }).map(function (p) { return { plan_id: p.plan_id, grupo_id: p.grupo_id, failover: p.failover, estado: p.estado }; }),
    participantes_activos: part.filter(function (p) { return p.estado === 'activo' && validos[p.grupo_id]; }).length,
    linea_base_grupos: { n: lb.length, planes_realizados_mes_prom: mean(lb.map(function (b) { return b.planes_realizados_mes; })),
      planes_fallidos_mes_prom: mean(lb.map(function (b) { return b.planes_fallidos_mes; })), fatiga_previa_org_prom: mean(lb.map(function (b) { return b.fatiga_previa_org; })) },
    por_experimento: porExp,
    wtp_organizadores: wtp.filter(function (w) { return validos[w.grupo_id] && (!w.rol || w.rol === 'organizador'); }).map(function (w) { return { muy_barato: w.muy_barato, barato: w.barato, caro: w.caro, muy_caro: w.muy_caro, preventa: bool_(w.preventa) }; }),
    wtp_parche: resumenWtp_(wtp.filter(function (w) { return validos[w.grupo_id] && w.rol; })),
    cambios: rows_('cambios').map(function (c) { return { experimento: c.experimento, version: c.version, descripcion: c.descripcion }; })
  };
}

/** 2.13.0 · feedback abierto: n y conteos por rol y por intención de repetir. Fuente aparte: no se suma a E1 ni a E1.5. */
function resumenFeedback_() {
  var f = rows_('feedback_abierto'), cuenta = function (k) { var o = {}; f.forEach(function (x) { var v = String(x[k] || 'sin_respuesta'); o[v] = (o[v] || 0) + 1; }); return o; };
  var prom = function (k) { var a = f.map(function (x) { return x[k]; }).filter(function (v) { return v !== '' && v !== null && !isNaN(v); }); return a.length ? { n: a.length, media: a.reduce(function (s, v) { return s + Number(v); }, 0) / a.length } : { n: 0, media: null }; };
  return { n: f.length, rol: cuenta('rol'), repetiria: cuenta('repetiria'),
    seq_activacion: prom('seq_activacion'), seq_interaccion: prom('seq_interaccion'), seq_continuidad: prom('seq_continuidad'), sus_puntaje: prom('sus_puntaje') };
}

/** conteos por rol (organizador / miembro) de suscripción, quién paga y parches, con los precios de quien respondió Sí o Tal vez. */
function resumenWtp_(w) {
  var out = {};
  ['organizador', 'miembro'].forEach(function (rol) {
    var r = w.filter(function (x) { return rol === 'organizador' ? x.rol === 'organizador' : x.rol !== 'organizador'; });
    var cuenta = function (k) { var o = {}; r.forEach(function (x) { var v = String(x[k] || 'sin_respuesta'); o[v] = (o[v] || 0) + 1; }); return o; };
    out[rol] = { n: r.length, suscripcion: cuenta('suscripcion'), quien_paga: cuenta('quien_paga'), parches: cuenta('parches'),
      precios: r.filter(function (x) { return x.muy_barato !== '' && x.muy_caro !== ''; }).map(function (x) { return { muy_barato: x.muy_barato, barato: x.barato, caro: x.caro, muy_caro: x.muy_caro, preventa: bool_(x.preventa) }; }) };
  });
  return out;
}

/** SEQ y SUS por ronda y por toma (con_pulso vs. diferida). Cada valor lleva su n. */
function resumenUsab_(u, mean) {
  function bloque(a) {
    var s = a.filter(function (x) { return x.sus_puntaje !== ''; });
    return { n: a.length,
      seq_activacion: mean(a.map(function (x) { return x.seq_activacion; })), seq_interaccion: mean(a.map(function (x) { return x.seq_interaccion; })),
      seq_continuidad: mean(a.map(function (x) { return x.seq_continuidad; })), n_seq_continuidad: a.filter(function (x) { return x.seq_continuidad !== ''; }).length,
      sus_prom: mean(s.map(function (x) { return x.sus_puntaje; })), n_sus: s.length,
      dias_prom: mean(a.map(function (x) { return x.dias_desde_encuentro; })) };
  }
  var out = { total: bloque(u), por_ronda: {}, por_toma: {} };
  u.forEach(function (x) { out.por_ronda[x.ronda] = true; out.por_toma[x.toma] = true; });
  Object.keys(out.por_ronda).forEach(function (r) { out.por_ronda[r] = bloque(u.filter(function (x) { return String(x.ronda) === r; })); });
  Object.keys(out.por_toma).forEach(function (t) { out.por_toma[t] = bloque(u.filter(function (x) { return x.toma === t; })); });
  return out;
}

/* ============================== v2.2.4 · Empezar el piloto real ============================== */
/**
 * Deja la hoja en blanco al terminar los ensayos. Solo el equipo (ADMIN_KEY) y con la frase de confirmación.
 * Conserva: tokens (costo histórico de IA), inventario (datos de referencia) y bitacora (rastro de cada reinicio).
 * Antes de borrar copia las pestañas con datos a una hoja de respaldo nueva en el Drive del dueño del script,
 * sin la pestaña contactos (minimización: los nombres y números de los ensayos no se copian).
 */
var CONSERVAR_AL_LIMPIAR = ['tokens', 'inventario', 'bitacora', 'operacion', 'sesiones', 'lista_espera', 'feedback_abierto', 'retro_publica'];   // 2.14.3: + encuesta pública   // 2.13.0: + feedback abierto (personas reales)   // + lista de espera (personas reales, no ensayos)   // los minutos y las sesiones del mago son el registro de horas del monitor; no se borran. El panel solo cuenta los de grupos en modo piloto
var NO_RESPALDAR = ['contactos'];
var FRASE_LIMPIAR = 'EMPEZAR PILOTO';
function hojasALimpiar_(conservarCambios) {
  return Object.keys(SHEETS).filter(function (n) { return CONSERVAR_AL_LIMPIAR.indexOf(n) < 0 && !(conservarCambios && n === 'cambios'); });
}
function conteoRegistros_() { var o = {}; Object.keys(SHEETS).forEach(function (n) { o[n] = Math.max(sheet_(n).getLastRow() - 1, 0); }); return o; }
function limpiarRegistros_(d) {
  if (!isAdmin_(d.key)) return { ok: false, error: 'no_autorizado' };
  if (String(d.confirmar || '').trim().toUpperCase() !== FRASE_LIMPIAR) return { ok: false, error: 'falta_confirmacion' };
  var hojas = hojasALimpiar_(bool_(d.conservar_cambios)), antes = {}, total = 0;
  hojas.forEach(function (n) { antes[n] = Math.max(sheet_(n).getLastRow() - 1, 0); total += antes[n]; });
  if (!total) return { ok: true, borradas: antes, total: 0, respaldo: '' };
  var sello = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  var bk = SpreadsheetApp.create('Sintonía · respaldo antes de empezar el piloto · ' + sello), hoja0 = bk.getSheets()[0];
  hojas.forEach(function (n) { if (NO_RESPALDAR.indexOf(n) < 0 && antes[n]) sheet_(n).copyTo(bk).setName(n); });
  if (bk.getSheets().length > 1) bk.deleteSheet(hoja0); else hoja0.setName('sin_datos');
  hojas.forEach(function (n) {
    var sh = sheet_(n), last = sh.getLastRow();
    if (last < 2) return;
    sh.getRange(2, 1, last - 1, Math.max(sh.getLastColumn(), 1)).clearContent();   // Sheets no deja borrar TODAS las filas no congeladas
    if (last > 2) sh.deleteRows(3, last - 2);
  });
  memoSoltar_();
  append_('bitacora', { accion: 'limpiar_registros', detalle: JSON.stringify(antes), respaldo_url: bk.getUrl(), registrado_por: str_(d.registrado_por, 40) });
  return { ok: true, borradas: antes, total: total, respaldo: bk.getUrl() };
}

/* ============================== Menú ============================== */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Sintonía piloto')
    .addItem('Crear todas las hojas', 'crearHojas')
    .addItem('Borrar datos al cerrar el estudio…', 'borrarDatosEstudio')
    .addToUi();
}
function avisar_(msg) { Logger.log(msg); try { SpreadsheetApp.getUi().alert(msg); } catch (x) { /* corriendo desde el editor: basta con el registro */ } }
function crearHojas() { Object.keys(SHEETS).forEach(function (n) { sheet_(n); }); avisar_('Hojas listas. Pega el inventario en la hoja "inventario".'); }

/**
 * ÚNICA función para correr desde el editor (botón ▶ Ejecutar, NO "Depurar").
 * Revisa propiedades, hoja, inventario y Gemini, y escribe el resultado en el registro de ejecución.
 * doPost, doGet y las demás funciones NO se corren desde el editor: las llama la aplicación web.
 */
function probarMontaje() {
  var r = [];
  ['SHEET_ID', 'ADMIN_KEY', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'PRICE_IN_PER_M', 'PRICE_OUT_PER_M', 'AVISO_VERSION'].forEach(function (k) {
    r.push((prop_(k, '') ? '✅ ' : '❌ falta ') + k);
  });
  r.push(prop_('MOTOR_KEY', '') ? (prop_('MOTOR_KEY', '') === prop_('ADMIN_KEY', '') ? '❌ MOTOR_KEY no puede ser igual a ADMIN_KEY' : '✅ MOTOR_KEY (motor n8n)') : '⚠️ sin MOTOR_KEY: el motor de E1.5 no puede escribir');
  r.push(prop_('MOTOR_HOOK_URL', '') && prop_('MOTOR_HOOK_KEY', '') ? '✅ MOTOR_HOOK (E1.5 crea el grupo al completar el parche)' : '⚠️ sin MOTOR_HOOK_URL / MOTOR_HOOK_KEY: el grupo de E1.5 se crea con el formulario');
  var rk = prop_('RELAY_KEY', '');
  r.push(rk ? ((rk === prop_('ADMIN_KEY', '') || rk === prop_('MOTOR_KEY', '')) ? '❌ RELAY_KEY no puede ser igual a ADMIN_KEY ni a MOTOR_KEY' : '✅ RELAY_KEY (relay de E1.5)') : 'ℹ️ sin RELAY_KEY: el relay no puede crear grupos de E1.5 (opcional)');
  try { var ss = ss_(); r.push('✅ Hoja: ' + ss.getName()); } catch (x) { r.push('❌ No abre la hoja (revisa SHEET_ID): ' + x); Logger.log(r.join('\n')); return; }
  Object.keys(SHEETS).forEach(function (n) { sheet_(n); }); r.push('✅ ' + Object.keys(SHEETS).length + ' hojas listas');
  var enc = revisarEncabezados_(); r.push(enc.length ? enc.join('\n') : '✅ Encabezados al día (v2.14.4)');
  if (notificarA_()) { try { MailApp.sendEmail(notificarA_(), 'Sintonía · prueba de avisos', 'Si te llegó este correo, los avisos de inscripción de la consola del mago funcionan.'); r.push('✅ Avisos por correo a ' + notificarA_() + ' (correo de prueba enviado; cupo diario: ' + MailApp.getRemainingDailyQuota() + ')'); } catch (x) { r.push('❌ Avisos por correo: ' + x); } }
  else r.push('ℹ️ sin NOTIFICAR_A: no se envían avisos de inscripción por correo (opcional)');
  var inv = inventarioActivo_(); r.push((inv.length ? '✅ ' : '⚠️ ') + 'Inventario activo: ' + inv.length + ' lugares (meta 12–15)');
  if (inv.length) r.push(revisarUbicaciones_(inv));
  r.push('Zona horaria del proyecto: ' + Session.getScriptTimeZone() + (Session.getScriptTimeZone() === 'America/Bogota' ? ' ✅' : ' ⚠️ cambiar a America/Bogota'));
  if (prop_('GEMINI_API_KEY', '')) {
    var t0 = Date.now(), g = gemini_('Responde solo: ok', false, '', '', 'prueba_montaje');
    r.push(g.ok ? '✅ Gemini responde en ' + Math.round((Date.now() - t0) / 1000) + ' s' : '❌ Gemini: ' + g.error + ' ' + (g.detail || ''));
  }
  Logger.log(r.join('\n'));
}
/** Calidad de las ubicaciones del inventario activo (los enlaces de Google Maps se arman con nombre, dirección y coordenadas).
 *  «Leídas con la configuración regional»: la hoja convirtió 3.4516 en 34516 (en español el punto es de miles). */
function revisarUbicaciones_(inv) {
  var sinDir = 0, sinCoord = 0, regional = 0, fuera = 0, ej = [];
  var leer = function (v, min, max) { var n = Number(String(v === undefined ? '' : v).replace(/\s/g, '').replace(',', '.')); if (!isFinite(n) || n === 0) return 'vacia'; if (n >= min && n <= max) return 'ok';
    for (var k = 0; k < 8 && Math.abs(n) > Math.max(Math.abs(min), Math.abs(max)); k++) { n = n / 10; if (n >= min && n <= max) return 'regional'; } return 'fuera'; };
  inv.forEach(function (i) {
    if (!String(i.direccion || '').trim()) sinDir++;
    var a = leer(i.latitud, 3.2, 3.6), b = leer(i.longitud, -76.7, -76.3);
    if (a === 'vacia' || b === 'vacia') sinCoord++; else if (a === 'fuera' || b === 'fuera') { fuera++; if (ej.length < 3) ej.push(i.id); } else if (a === 'regional' || b === 'regional') regional++;
  });
  var t = (sinDir || fuera || regional ? '⚠️ ' : '✅ ') + 'Ubicaciones: ' + (inv.length - sinDir) + ' de ' + inv.length + ' con dirección';
  if (regional) t += ' · ' + regional + ' con coordenadas leídas con la configuración regional (la consola las corrige; para arreglarlo en la hoja, formato de número con punto decimal)';
  if (fuera) t += ' · ' + fuera + ' con coordenadas fuera de Cali (p. ej. ' + ej.join(', ') + '): se ignoran';
  if (sinCoord) t += ' · ' + sinCoord + ' sin coordenadas (se busca por nombre y dirección)';
  return t;
}
function borrarDatosEstudio() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Borrar datos del estudio', 'Se borran contactos, preferencias y textos libres de la retro. No se puede deshacer. ¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  ['contactos', 'preferencias'].forEach(function (n) { var sh = sheet_(n); if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1); });
  var r = sheet_('retro');
  ['comentario', 'que_agregaria'].forEach(function (col) { var c = SHEETS.retro.indexOf(col) + 1; if (r.getLastRow() > 1) r.getRange(2, c, r.getLastRow() - 1, 1).clearContent(); });
  memoSoltar_();
  ui.alert('Listo. Quedan solo métricas con ids seudónimos.');
}
