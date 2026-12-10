/* Sintonía · piloto (frontend 2.2.x) · utilidades compartidas (JavaScript sin dependencias)
 * Backend: backend/Codigo_Piloto.gs v2.3.2 (Google Apps Script). Un solo frontend para E1 (WhatsApp + mago) y E1.5 (WhatsApp automatizado; valor interno 'E2').
 * Versiones: ver CHANGELOG.md en la raíz del repositorio. Al publicar un cambio, sube FRONTEND_VERSION.
 */
(function () {
  'use strict';

  /* ---------- Almacenamiento seguro (puede fallar en modo privado) ---------- */
  function store(kind) {
    return {
      get: function (k) { try { return window[kind].getItem(k); } catch (e) { return null; } },
      set: function (k, v) { try { window[kind].setItem(k, v); } catch (e) {} },
      del: function (k) { try { window[kind].removeItem(k); } catch (e) {} }
    };
  }
  var LS = store('localStorage'), SS = store('sessionStorage');

  /* ---------- Configuración centralizada ---------- */
  var DEFAULT_BACKEND = 'https://script.google.com/macros/s/AKfycbwbh_qzXHXpeY5Z3LiTsoH855lDFE3Ezd45PFQqyKRjEFQaRkydhHFto_-OSae_U9Mf/exec';
  var CONFIG = {
    BACKEND_URL: LS.get('SINTONIA_BACKEND_URL') || DEFAULT_BACKEND,
    BASE_PUBLICA: 'https://josebdiaz.github.io/sintonia-piloto/piloto/',
    FRONTEND_VERSION: '2.18.6',     // SemVer; debe coincidir con el tag piloto/vX.Y.Z y con CHANGELOG.md
    CONTACTO_EMAIL: 'jbolanos.dmi@gmail.com',   // canal de consultas y reclamos (Ley 1581); aviso.html lo muestra
    AVISO_VERSION: 'v3-2026-12',
    TARJETAS_MOVIL: false,        // 2.17.0 (propuesta): inscripción, unirse y encuesta de cierre en tarjetas en el celular. Se enciende solo con decisión del equipo: cambia cómo se presentan los instrumentos (línea base, SEQ, SUS)
    TIMEOUT_MS: 30000
  };

  /* ---------- Conexión con el backend ----------
   * POST sin cabeceras: el navegador lo envía como text/plain y Apps Script no exige preflight (CORS).
   */
  function withTimeout(promise) {
    return Promise.race([promise, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, CONFIG.TIMEOUT_MS); })]);
  }
  /* 2.15.0 · reintentos sin duplicados. Cada acción que escribe lleva un req_id estable mientras no se confirme: el contenido del envío más
   * un contador por acción que solo avanza cuando el backend responde ok. Si se corta la conexión y la persona vuelve a tocar el botón, el
   * backend reconoce el req_id y devuelve la respuesta que ya había dado (2.9.3). Una acción igual después de un ok lleva otro req_id. */
  var IDEMP = ['registrar', 'operacion', 'lista_espera', 'retro_publica', 'wtp', 'pulso_mago', 'evento', 'sesion_mago', 'medicion_consola', 'cerrar_plan', 'publicar_plan', 'crear_plan', 'reabrir_opciones'];
  function huella(o) { var t = JSON.stringify(o), h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  /** 2.15.0: cuenta los envíos que no llegaron (sin red o sin respuesta en 30 s). La consola los manda con su medición. */
  function contarFallo(tipo) { try { var f = JSON.parse(LS.get('sintonia_fallos') || '{}'); f[tipo] = (f[tipo] || 0) + 1; LS.set('sintonia_fallos', JSON.stringify(f)); } catch (x) {} }
  function post(payload) {
    var a = payload && payload.action, seqK = 'sintonia_seq_' + a, body = payload;
    if (a && IDEMP.indexOf(a) >= 0 && !payload.req_id) { var seq = SS.get(seqK) || '0'; body = Object.assign({}, payload, { req_id: a.slice(0, 12) + '-' + huella(payload) + '-' + seq }); }
    return withTimeout(fetch(CONFIG.BACKEND_URL, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' }))
      .then(function (r) { return r.json(); })
      .then(function (r) { if (body !== payload && r && r.ok) SS.set(seqK, String((parseInt(SS.get(seqK) || '0', 10) || 0) + 1)); return r; })
      .catch(function (e) { var t = e && e.message === 'timeout' ? 'timeout' : 'red'; contarFallo(t); return { ok: false, error: t }; });
  }
  function get(params) {
    var u = CONFIG.BACKEND_URL + (CONFIG.BACKEND_URL.indexOf('?') >= 0 ? '&' : '?') + new URLSearchParams(params).toString();
    return withTimeout(fetch(u, { redirect: 'follow' }))
      .then(function (r) { return r.json(); })
      .catch(function (e) { return { ok: false, error: e && e.message === 'timeout' ? 'timeout' : 'red' }; });
  }

  /* ---------- Mensajes de error en lenguaje claro ---------- */
  var ERR = {
    red: 'No pudimos conectarnos. Revisa tu internet e inténtalo otra vez.',
    timeout: 'El servidor tardó demasiado. Inténtalo de nuevo en un momento.',
    faltan_autorizaciones: 'Para seguir necesitamos las 4 autorizaciones.',
    falta_tipo_grupo: 'Elige qué tipo de grupo es.',
    n_invitados_invalido: 'El grupo debe tener entre 2 y 8 personas, contándote.',
    invitacion_invalida: 'Este enlace de invitación no es válido. Pídele a quien organiza que te lo reenvíe.',
    reclutamiento_cerrado: 'Este grupo ya cerró las inscripciones.',
    grupo_lleno: 'Este grupo ya tiene a todas las personas invitadas.',
    no_miembro: 'Este enlace ya no está activo o no corresponde a este grupo.',
    plan_no_existe: 'No encontramos este plan.',
    plan_no_votable: 'La votación de este plan ya no está abierta.',
    retro_ya_enviada: 'Ya habías enviado tu respuesta para este plan. ¡Gracias!',
    ocupado: 'Muchas respuestas están llegando a la vez. Espera un minuto y vuelve a enviar.',
    solo_organizador: 'Esta parte es solo para quien organiza.',
    no_autorizado: 'Clave del equipo incorrecta.',
    accion_desconocida: 'El backend no reconoce esta acción: revisa que esté publicada la última versión (ver CHANGELOG).',
    falta_hora_encuentro: 'Pon la hora de encuentro (día y hora).',
    falta_causa_caida: 'Elige por qué se cayó el plan.',
    inventario_vacio: 'El inventario no tiene lugares activos.',
    sin_opciones: 'Agrega al menos una opción antes de publicar.',
    grupo_no_elegible: 'Este grupo no está activo.',
    no_existe: 'No encontramos a esa persona.',
    ya_registrado: 'Ese número ya aceptó en este grupo. Abre tu enlace personal o pídele ayuda a quien organiza.',
    revocado: 'Tu participación se cerró y tus datos se borraron, como pediste. Gracias por tu tiempo.',
    retro_antes_del_plan: 'El pulso se abre después del encuentro. Vuelve cuando hayan salido.',
    plan_no_cerrado: 'Este plan todavía no está cerrado.',
    falta_confirmacion: 'Escribe la frase de confirmación exactamente como aparece.',
    // 2.0.7 (R9): todos los códigos del backend tienen mensaje propio
    faltan_datos: 'Faltan datos para guardar. Revisa los campos.',
    grupo_no_existe: 'No encontramos ese grupo. Recarga la consola.',
    minutos_invalidos: 'Los minutos van de 1 a 600.',
    tipo_invalido: 'Ese tipo de registro no existe. Recarga la página.',
    sin_gemini_key: 'Falta la clave de Gemini en Propiedades del script. Puedes armar las opciones a mano.',
    respuesta_no_json: 'Gemini respondió en un formato raro. Inténtalo otra vez o arma las opciones a mano.',
    vista_desconocida: 'El backend no reconoce esta vista: revisa que esté publicada la última versión.',
    plan_ya_cerrado: 'Este plan ya está cerrado. Para cambiar la hora usa «Corregir hora».',
    plan_en_curso: 'Este grupo ya tiene un plan en curso. Ciérralo o márcalo como caído antes de crear otro.',
    // 2.0.8: SEQ y SUS (usabilidad)
    usabilidad_ya_enviada: 'Ya nos habías contado qué tan fácil fue usar Sintonía en este plan. ¡Gracias!',
    sin_sesion_abierta: 'No tienes una sesión de mago abierta. Pulsa «Mago in» primero.',
    usabilidad_incompleta: 'Responde las preguntas de facilidad (1 a 7) y las 10 afirmaciones, o marca que prefieres no responder esa parte.'
  };
  function errMsg(r) {
    var code = (r && r.error) || 'red', base = String(code).split(':')[0];
    if (/^gemini_/.test(base)) return 'Gemini no respondió (' + base.slice(7) + '). Inténtalo en un minuto o arma las opciones a mano.';
    return ERR[code] || ERR[base] || ('Algo falló (' + code + ').');
  }

  /* ---------- DOM ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function param(n) { return new URLSearchParams(location.search).get(n); }
  function show(el, on) { if (typeof el === 'string') el = $(el); if (el) el.classList.toggle('hidden', !on); }

  var toastTimer;
  function toast(msg, isErr) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.toggle('err', !!isErr); t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, isErr ? 6500 : 3200);
  }

  /** Deshabilita el botón y muestra un spinner mientras corre fn (que devuelve una promesa). Evita envíos dobles. */
  function busy(btn, fn) {
    if (!btn || btn.getAttribute('aria-busy') === 'true') return Promise.resolve(null);
    var html = btn.innerHTML; btn.setAttribute('aria-busy', 'true'); btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> ' + (btn.dataset.busy || 'Enviando…');
    return Promise.resolve().then(fn).then(function (r) { return r; }, function (e) { return { ok: false, error: 'red' }; })
      .then(function (r) { btn.innerHTML = html; btn.disabled = false; btn.removeAttribute('aria-busy'); return r; });
  }

  /* ---------- Enlaces ---------- */
  function base() { return /^https?:$/.test(location.protocol) ? location.href : CONFIG.BASE_PUBLICA; }
  function link(page, params) { var u = new URL(page, base()); Object.keys(params || {}).forEach(function (k) { if (params[k] !== undefined && params[k] !== '') u.searchParams.set(k, params[k]); }); return u.toString(); }
  function phone(raw) { var d = String(raw || '').replace(/\D/g, ''); if (d.length === 10 && d.charAt(0) === '3') d = '57' + d; return d; }
  /* 2.7.1 (prueba de Juan José): en el texto prellenado de wa.me algunos WhatsApp muestran los emojis como «?»; se quitan solo ahí (al copiar se conservan) */
  function sinEmoji(t) { try { return String(t).replace(/(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D(?:\p{Extended_Pictographic})\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*/gu, '').replace(/[ \t]+([.,!?)])/g, '$1').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+\n/g, '\n').trim(); } catch (x) { return t; } }
  function wa(num, text) { return 'https://wa.me/' + phone(num) + (text ? '?text=' + encodeURIComponent(sinEmoji(text)) : ''); }
  function waShare(text) { return 'https://wa.me/?text=' + encodeURIComponent(sinEmoji(text)); }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(function () { toast('Copiado ✓'); }, fallback);
    return Promise.resolve(fallback());
    function fallback() { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copiado ✓'); } catch (e) { toast('No se pudo copiar; selecciónalo a mano.', true); } document.body.removeChild(ta); }
  }

  /* ---------- Componentes ---------- */
  /** Escala 1–N accesible (por defecto 1–5; 2.0.8: la SEQ usa 1–7). Devuelve { value(), set(n) }. */
  function scale(el, ends, max) {
    var val = '', top = max || 5, nums = [];
    for (var i = 1; i <= top; i++) nums.push(i);
    el.classList.add('scale'); el.setAttribute('role', 'radiogroup');
    if (top !== 5) el.style.gridTemplateColumns = 'repeat(' + top + ', 1fr)';
    el.innerHTML = nums.map(function (n) { return '<button type="button" role="radio" aria-checked="false" data-v="' + n + '">' + n + '</button>'; }).join('');
    var e = document.createElement('div'); e.className = 'scale-ends'; e.innerHTML = '<span>1 · ' + esc(ends[0]) + '</span><span>' + top + ' · ' + esc(ends[1]) + '</span>';
    el.insertAdjacentElement('afterend', e);
    function set(n) { val = n; $$('button', el).forEach(function (b) { b.setAttribute('aria-checked', String(Number(b.dataset.v) === n)); }); el.dispatchEvent(new Event('change')); }
    el.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) set(Number(b.dataset.v)); });
    el.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { var n = (val || Math.ceil(top / 2)) + (ev.key === 'ArrowRight' ? 1 : -1); set(Math.min(top, Math.max(1, n))); ev.preventDefault(); } });
    return { value: function () { return val; }, set: set };
  }
  /** Chips de selección única. */
  function chips(el, name, opts) {
    el.classList.add('chips'); el.setAttribute('role', 'radiogroup');
    el.innerHTML = opts.map(function (o) { return '<label class="chip"><input type="radio" name="' + name + '" value="' + esc(o[0]) + '"><span>' + esc(o[1]) + '</span></label>'; }).join('');
    return { value: function () { var c = $('input:checked', el); return c ? c.value : ''; } };
  }

  /** 2.10.0 (sync P8d): «Escoge tu disponibilidad». Calendario de las próximas 2 semanas (desde mañana), alineado de lunes a domingo.
   *  Cada día es una casilla; opts.max limita cuántos se marcan y opts.propuestas resalta las fechas de quien organiza.
   *  Devuelve { fechas(), propuestas(lista) }. Las fechas van como AAAA/MM/DD (el backend borra secuencias largas de dígitos). */
  var DSC = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], DSL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    MSC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], MSL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function agenda(el, opts) {
    opts = opts || {}; var max = opts.max || 14, dias = 14, hoy = new Date(); hoy.setHours(12, 0, 0, 0);
    var lista = []; for (var k = 1; k <= dias; k++) lista.push(new Date(hoy.getTime() + k * 864e5));
    var lead = (lista[0].getDay() + 6) % 7, h = '<div class="ag-sem" aria-hidden="true"><span>lu</span><span>ma</span><span>mi</span><span>ju</span><span>vi</span><span>sá</span><span>do</span></div><div class="ag-dias">';
    for (var b = 0; b < lead; b++) h += '<span class="ag-vacio" aria-hidden="true"></span>';
    lista.forEach(function (x, i) {
      var v = x.getFullYear() + '/' + p2(x.getMonth() + 1) + '/' + p2(x.getDate()), mes = i === 0 || x.getDate() === 1;
      h += '<label class="ag-dia' + (x.getDay() === 0 || x.getDay() === 6 ? ' finde' : '') + '"><input type="checkbox" value="' + v + '" aria-label="' + DSL[x.getDay()] + ' ' + x.getDate() + ' de ' + MSL[x.getMonth()] + '">' +
        '<span>' + (mes ? '<i class="ag-mes" aria-hidden="true">' + MSC[x.getMonth()] + '</i>' : '') + '<b>' + x.getDate() + '</b><small>' + DSC[x.getDay()] + '</small></span></label>';   // 2.12.0: el día de la semana siempre; el mes, como marca
    });
    el.classList.add('agenda'); el.innerHTML = '<button type="button" class="ag-todos" aria-pressed="false">Sí a todos</button>' + h + '</div><p class="ag-pie" aria-live="polite"></p>';
    var pie = $('.ag-pie', el), prop = [], todos = $('.ag-todos', el);
    todos.hidden = max < dias;   // con tope, «Sí a todos» no aplica   // 2.14.0: «Sí a todos» marca o desmarca los 14 días
    function fechas() { return $$('input:checked', el).map(function (x) { return x.value; }); }
    function pintar() {
      var n = fechas().length, todo = n === dias; todos.setAttribute('aria-pressed', String(todo)); todos.textContent = todo ? 'Quitar todos' : 'Sí a todos';
      var t = n ? (n === 1 ? '1 día marcado' : n + ' días marcados') + (max < dias ? ' de ' + max : '') : (opts.vacio || 'Toca los días en que puedes.');
      if (prop.length) t += ' · Con punto: lo que propuso quien organiza.';
      pie.textContent = t;
    }
    todos.addEventListener('click', function () { var on = fechas().length !== dias; $$('.ag-dias input', el).forEach(function (x) { x.checked = on; }); pintar(); });
    el.addEventListener('change', function (ev) { if (ev.target.checked && fechas().length > max) { ev.target.checked = false; toast('Marca hasta ' + max + ' días.', true); } pintar(); });
    pintar();
    return { fechas: fechas,
      propuestas: function (l) { prop = (l || []).filter(function (v) { return $('input[value="' + v + '"]', el); });
        $$('.ag-dia', el).forEach(function (d) { d.classList.toggle('propuesta', prop.indexOf($('input', d).value) >= 0); }); pintar(); } };
  }
  /** El texto que guarda el backend: «dias: … · franjas: … · fechas: …». Los días salen de las fechas marcadas, para la consola de siempre. */
  function dispoTexto(fechas, franjas) {
    var DIA = ['domingo', 'entre_semana', 'entre_semana', 'entre_semana', 'entre_semana', 'viernes', 'sabado'], orden = ['entre_semana', 'viernes', 'sabado', 'domingo'], d = [];
    (fechas || []).forEach(function (v) { var q = v.split('/'), w = DIA[new Date(+q[0], +q[1] - 1, +q[2], 12).getDay()]; if (d.indexOf(w) < 0) d.push(w); });
    d.sort(function (a, b) { return orden.indexOf(a) - orden.indexOf(b); });
    if (!d.length && !(franjas || []).length) return '';
    return 'dias: ' + d.join(', ') + ' · franjas: ' + (franjas || []).join(', ') + ((fechas || []).length ? ' · fechas: ' + fechas.slice().sort().join(', ') : '');
  }

  /** Bloque de las 4 autorizaciones. El botón marca las 4 (sin pre-marcar) y cada casilla se puede desmarcar. */
  var CONSENT = [
    ['autoriza_datos', 'Autorizo el tratamiento de mis datos personales para coordinar planes con mi grupo, según la Ley 1581 de 2012 y el <a href="aviso.html" target="_blank" rel="noopener">aviso de privacidad</a>.'],
    ['optin_whatsapp', 'Acepto recibir mensajes de Sintonía por WhatsApp sobre los planes de mi grupo (opciones, recordatorios y una encuesta corta al final). Puedo salir cuando quiera escribiendo SALIR.'],
    ['mayor_18', 'Soy mayor de 18 años.'],
    ['consent_investigacion', 'Participo de forma voluntaria en una investigación académica de la Universidad Icesi. Sé que una persona del equipo revisa lo que propone Sintonía y que puedo retirarme cuando quiera, sin dar explicaciones.']
  ];
  /** 2.18.4 (QA de textos, ítem 1): en E1.5 (valor interno 'E2') la 4.ª autorización dice lo mismo que el aviso v3. E1 no cambia. */
  var CONSENT_E2 = { consent_investigacion: 'Participo de forma voluntaria en una investigación académica de la Universidad Icesi. Sé que los mensajes de Sintonía los escribe una IA y otra los revisa, que con HUMANO me responde una persona y que puedo retirarme cuando quiera, sin dar explicaciones.' };
  function consentTexto(c, exp) { return (String(exp || '').toUpperCase() === 'E2' && CONSENT_E2[c[0]]) || c[1]; }
  function consent(el, exp) {
    var usedButton = false;
    el.classList.add('consent');
    el.innerHTML = '<button type="button" class="btn btn-ghost btn-block" data-all>✓ Acepto las 4 autorizaciones</button>' +
      '<p class="tiny muted center" style="margin:6px 0 2px">Lee cada una: puedes desmarcar la que no aceptes. Sin las 4 no podemos incluirte en la prueba.</p>' +
      CONSENT.map(function (c) { return '<label class="check"><input type="checkbox" name="' + c[0] + '"><span>' + consentTexto(c, exp) + '</span></label>'; }).join('');
    function paint() { $$('.check', el).forEach(function (l) { l.classList.toggle('on', $('input', l).checked); }); }
    el.addEventListener('change', paint);
    $('[data-all]', el).addEventListener('click', function () { usedButton = true; $$('input[type=checkbox]', el).forEach(function (i) { i.checked = true; }); paint(); });
    return {
      valid: function () { return $$('input[type=checkbox]', el).every(function (i) { return i.checked; }); },
      values: function () { var o = {}; $$('input[type=checkbox]', el).forEach(function (i) { o[i.name] = i.checked; }); return o; },
      metodo: function () { return usedButton ? 'boton_todo' : 'individual'; },
      /** unirse.html: la condición llega con la vista de la invitación; cambia solo el texto, no las casillas marcadas. */
      setExp: function (e) { CONSENT.forEach(function (c) { var i = $('input[name="' + c[0] + '"]', el); if (i) i.nextElementSibling.innerHTML = consentTexto(c, e); }); }
    };
  }

  /** Contador de caracteres para textareas con maxlength. */
  function counter(input, out) { function u() { out.textContent = input.value.length + '/' + input.maxLength; } input.addEventListener('input', u); u(); }

  /* ---------- Formatos ---------- */
  function pct(x) { return x === null || x === undefined || isNaN(x) ? '—' : Math.round(x * 100) + '%'; }
  function num(x, d) { return x === null || x === undefined || x === '' || isNaN(x) ? '—' : Number(x).toLocaleString('es-CO', { maximumFractionDigits: d === undefined ? 1 : d }); }
  function cop(x) { return x === null || x === undefined || isNaN(x) ? '—' : '$' + Math.round(x).toLocaleString('es-CO'); }
  function usd(x) { return x === null || x === undefined || isNaN(x) ? '—' : 'US$' + Number(x).toFixed(4); }
  function fecha(v) {
    if (!v) return ''; var d = new Date(v); if (isNaN(d)) return String(v);
    return d.toLocaleString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  }

  /* ---------- Identidad del participante en este dispositivo ---------- */
  function me() { return { pid: LS.get('sintonia_pid') || '', grupo_id: LS.get('sintonia_grupo') || '', rol: LS.get('sintonia_rol') || '', exp: LS.get('sintonia_exp') || '', nombre: LS.get('sintonia_nombre') || '' }; }
  function saveMe(o) { ['pid', 'grupo_id', 'rol', 'exp', 'nombre'].forEach(function (k) { if (o[k]) LS.set('sintonia_' + (k === 'grupo_id' ? 'grupo' : k), o[k]); }); }
  /** 2.0.2: si llega un ?pid= distinto al guardado (teléfono compartido), se olvida la identidad anterior completa. */
  function adoptPid(p) {
    if (!p) return LS.get('sintonia_pid') || '';
    if (p !== LS.get('sintonia_pid')) ['grupo', 'rol', 'exp', 'nombre'].forEach(function (k) { LS.del('sintonia_' + k); });
    LS.set('sintonia_pid', p); return p;
  }
  /** 2.0.2: el logo y "Inicio" llevan a tu plan si ya participas; si no, al portal (nunca a la inscripción sin condición). */
  function inicio() { var m = me(); return m.pid ? link('plan.html', { pid: m.pid }) : link('../', {}); }

  /* ---------- 2.0.7 (R8) · Confirmación en dos toques ----------
   * confirm() y prompt() se cierran solos en navegadores integrados (Claude, Instagram, WhatsApp). El primer toque arma el botón
   * y muestra la pregunta debajo; el segundo, dentro de 8 s, ejecuta. */
  function dosPasos(btn, pregunta, run) {
    if (btn.dataset.armado === '1') { desarmar(btn); return run(); }
    btn.dataset.orig = btn.innerHTML; btn.dataset.armado = '1'; btn.classList.add('armado'); btn.innerHTML = 'Toca otra vez para confirmar';
    var q = document.createElement('p'); q.className = 'confirm-q tiny'; q.textContent = pregunta; btn.insertAdjacentElement('afterend', q); btn._q = q;
    btn._t = setTimeout(function () { desarmar(btn); }, 8000);
  }
  function desarmar(btn) { clearTimeout(btn._t); if (btn._q) btn._q.remove(); btn._q = null; if (btn.dataset.armado === '1') { btn.innerHTML = btn.dataset.orig; } btn.dataset.armado = ''; btn.classList.remove('armado'); }

  /* ---------- Pantallas del equipo ---------- */
  function adminKey(ask) {
    var k = SS.get('sintonia_admin_key');
    if (!k && ask) { k = window.prompt('Clave del equipo (ADMIN_KEY):') || ''; if (k) SS.set('sintonia_admin_key', k); }
    return k || '';
  }
  function forgetKey() { SS.del('sintonia_admin_key'); }
  function configBackend() {
    var v = window.prompt('URL del backend (termina en /exec). Déjala vacía para volver a la oficial:', CONFIG.BACKEND_URL);
    if (v === null) return;
    v = v.trim();
    if (!v || v === DEFAULT_BACKEND) LS.del('SINTONIA_BACKEND_URL');
    else if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(v)) LS.set('SINTONIA_BACKEND_URL', v);
    else { toast('Esa URL no parece de Apps Script (/exec).', true); return; }
    location.reload();
  }

  /** 2.8.1 · Datos sensibles (Ley 1581): salud, religión, política u orientación sexual. Misma lista que TERMINOS_SENSIBLES_ del backend.
   *  El alcohol y la comida no están: «no toma» o «vegetarianos» son restricciones del plan. Devuelve el término encontrado o ''. */
  var SENSIBLE = ['diabet', 'hipertens', 'cancer', 'vih', 'sida', 'epilep', 'asma', 'depresi', 'ansiedad', 'bipolar', 'esquizofren', 'autis', 'tdah',
    'embaraz', 'enfermedad', 'enfermo ', 'enferma ', 'enfermos ', 'enfermas ', 'diagnost', 'medicament', 'pastilla', 'terapia', 'psiquiatr', 'psicolog', 'alergi', 'alergic', 'celiac', 'cirugi', 'operado ', 'operada ', 'me operaron', 'lo operaron', 'la operaron', 'discapacid',
    'religi', 'catolic', 'cristiano', 'cristiana', 'evangel', 'adventist', 'judio', 'judia', 'judaism', 'musulman', 'testigo de jehov', 'mormon', 'ateo', 'atea',
    'partido politic', 'ideologia politic', 'opinion politic', 'politica partidista', 'politicamente', 'izquierdista', 'derechista', 'de izquierda ', 'de derecha ', 'petrist', 'uribist', 'partido liberal', 'partido conservador', 'pacto historico', 'centro democratico',
    'gay', 'lesbi', 'bisexual', 'homosex', 'orientacion sexual', 'lgbt', 'trans'];
  function sensible(txt) {
    var t = ' ' + String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ') + ' ';
    for (var i = 0; i < SENSIBLE.length; i++) { var k = SENSIBLE[i]; if (t.indexOf(' ' + k) >= 0 && (k !== 'trans' || / trans /.test(t))) return k; }
    return '';
  }
  /** Marca el campo y explica cómo decirlo sin detalle. true si se puede seguir. */
  function revisarSensible(ta) {
    var k = sensible(ta.value), box = ta.parentNode.querySelector('.c-sensible');
    if (!box) { box = document.createElement('p'); box.className = 'c-sensible'; box.setAttribute('role', 'alert'); ta.insertAdjacentElement('afterend', box); }
    box.hidden = !k; ta.toggleAttribute('aria-invalid', !!k);
    if (k) { box.textContent = 'Parece que mencionas un dato de salud, religión, política u orientación de alguien. Escríbelo en general, sin decir quién ni qué: por ejemplo «hay una restricción de comida» o «alguien no puede caminar mucho». «No toma alcohol» sí sirve.'; ta.focus(); }
    return !k;
  }
  /** 2.8.2 · Un solo precio por persona, igual en el chat y en la web: el punto medio del rango, redondeado a miles
   *  («$80.000 – $148.000» → «$114.000»). Con un valor, ese valor. Sin números, el texto tal cual. */
  function precioUno(x) {
    x = String(x || '').trim(); if (!x) return '';
    var n = (x.match(/\d[\d.,]*/g) || []).map(function (t) { var v = Number(t.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.')); return /mil|k\b/i.test(x) && v < 1000 ? v * 1000 : v; }).filter(function (v) { return v >= 1000; });
    if (!n.length) return x.replace(/\s*por persona/i, '');
    var v = n.length > 1 ? (Math.min.apply(null, n) + Math.max.apply(null, n)) / 2 : n[0];
    return '$' + (Math.round(v / 1000) * 1000).toLocaleString('es-CO');
  }
  window.S = { CONFIG: CONFIG, sensible: sensible, revisarSensible: revisarSensible, precioUno: precioUno, LS: LS, SS: SS, post: post, get: get, errMsg: errMsg, $: $, $$: $$, esc: esc, param: param, show: show, toast: toast, busy: busy,
    link: link, wa: wa, waShare: waShare, phone: phone, copy: copy, scale: scale, chips: chips, agenda: agenda, dispoTexto: dispoTexto, consent: consent, counter: counter,
    pct: pct, num: num, cop: cop, usd: usd, fecha: fecha, me: me, saveMe: saveMe, adoptPid: adoptPid, inicio: inicio, adminKey: adminKey, forgetKey: forgetKey, configBackend: configBackend, dosPasos: dosPasos };
  /** 2.17.0 (propuesta, apagada) · Tarjetas: un formulario largo, de a una tarjeta en el celular (≤ 720 px), con avance por segmentos.
   *  Se enciende con CONFIG.TARJETAS_MOVIL o con ?tarjetas=1 para revisarlo. No cambia preguntas, textos, orden ni lo que se guarda.
   *  grupos: [{ nombre, els: [Element], tono: 'mostaza'|'naranja'|'vitral'|'', img: url, falta: fn → '' | mensaje | true (ya avisó) }]
   *  opts: { form, enviar (botón submit), alCambiar(i) }. Devuelve null si está apagado; si no, { irA(el), indice() }. */
  function tarjetasActivas() { return param('tarjetas') === '1' || (CONFIG.TARJETAS_MOVIL === true && window.matchMedia('(max-width: 720px)').matches); }
  function tarjetas(grupos, opts) {
    if (!tarjetasActivas()) return null;
    var form = opts.form, i = 0, todos = [];
    document.body.classList.add('tarjetas');
    grupos.forEach(function (g) { g.els.forEach(function (e) { todos.push(e); }); });
    $$('fieldset', form).forEach(function (f) { f.classList.remove('hidden'); });
    var nav = document.createElement('div'); nav.className = 't-nav';
    nav.innerHTML = '<p class="t-cuenta" aria-live="polite"></p><div class="t-segs" aria-hidden="true">' + grupos.map(function () { return '<span><i></i></span>'; }).join('') + '</div>';
    form.parentNode.insertBefore(nav, form);
    var bar = document.createElement('div'); bar.className = 'actions split t-botones';
    bar.innerHTML = '<button class="btn btn-ghost" type="button">Atrás</button><button class="btn btn-primary" type="button">Seguir</button>';
    var atras = bar.children[0], seguir = bar.children[1], env = opts.enviar;
    env.classList.remove('btn-block'); bar.appendChild(env); form.appendChild(bar);
    grupos.forEach(function (g) {
      if (g.titulo) { var h = document.createElement('div'); h.className = 't-titulo'; h.innerHTML = '<h2>' + esc(g.titulo[0]) + '</h2>' + (g.titulo[1] ? '<p>' + esc(g.titulo[1]) + '</p>' : ''); g.els[0].parentNode.insertBefore(h, g.els[0]); g.els.unshift(h); todos.push(h); }
      if (!g.img) return;
      var im = document.createElement('img'); im.className = 't-fig'; im.src = g.img; im.alt = ''; im.width = 720; im.height = 538; im.decoding = 'async';
      g.els[0].parentNode.insertBefore(im, g.els[0]); g.els.unshift(im); todos.push(im);
    });
    function pintar(dir) {
      var g = grupos[i], ult = i === grupos.length - 1;
      todos.forEach(function (e) { e.classList.add('t-off'); });
      g.els.forEach(function (e) { e.classList.remove('t-off'); });
      var cards = $$('.card', form.parentNode).filter(function (c) { return c === form || form.contains(c); });
      cards.forEach(function (c) { var mia = g.els.some(function (e) { return c.contains(e); }); if (c !== form) c.classList.toggle('t-off', !mia); });
      var card = g.els[0].closest('.card') || form;
      cards.forEach(function (c) { c.classList.remove('t-card', 't-uno', 't-in', 't-back'); c.removeAttribute('data-tono'); });
      card.classList.add('t-card'); if (g.els.filter(function (e) { return e.classList.contains('field'); }).length === 1) card.classList.add('t-uno');
      if (g.tono) card.setAttribute('data-tono', g.tono);
      if (dir) { void card.offsetWidth; card.classList.add(dir < 0 ? 't-back' : 't-in'); }
      $('.t-cuenta', nav).innerHTML = '<b>' + esc(g.nombre) + '</b> · ' + (i + 1) + ' de ' + grupos.length;
      $$('.t-segs i', nav).forEach(function (x, k) { x.style.width = k <= i ? '100%' : '0'; });
      atras.hidden = i === 0; seguir.hidden = ult; env.hidden = !ult;
      if (opts.alCambiar) opts.alCambiar(i);
    }
    function mover(d) { i = Math.max(0, Math.min(grupos.length - 1, i + d)); pintar(d); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    seguir.addEventListener('click', function () {
      var m = grupos[i].falta ? grupos[i].falta() : '';
      if (m) { if (typeof m === 'string') toast(m, true); return; }
      $('#toast') && show('#toast', false); mover(1);
    });
    atras.addEventListener('click', function () { mover(-1); });
    form.addEventListener('submit', function (ev) { if (i < grupos.length - 1) { ev.preventDefault(); ev.stopImmediatePropagation(); seguir.click(); } }, true);   // Enter en un campo: sigue a la próxima tarjeta
    pintar(0);
    return {
      indice: function () { return i; },
      irA: function (el) { for (var k = 0; k < grupos.length; k++) if (grupos[k].els.some(function (e) { return e === el || e.contains(el) || el.contains(e); })) { var d = k - i; i = k; pintar(d); return; } }
    };
  }
  window.S.tarjetas = tarjetas; window.S.tarjetasActivas = tarjetasActivas;
  window.CONFIG = CONFIG;

  /* ---------- Versión visible en el pie (trazabilidad: qué versión vio cada quien) ---------- */
  // 2.8.2 (auditoría visual): en las páginas de participante la versión no se muestra (no les sirve y se quedaba sola en una línea); queda en <html data-version> para soporte
  function sello() { document.documentElement.setAttribute('data-version', CONFIG.FRONTEND_VERSION); if (document.body && document.body.classList.contains('publico')) return; var f = document.querySelector('.foot') || document.querySelector('.top .brand') || document.querySelector('#verConsola'); if (f && !f.querySelector('.ver')) { var v = document.createElement('span'); v.className = 'ver'; v.textContent = (f.classList.contains('brand') || f.id === 'verConsola' ? 'v' : ' · v') + CONFIG.FRONTEND_VERSION; f.appendChild(v); } }
  function enlacesInicio() {
    var m = me();
    $$('a.brand[href="./"], a[data-inicio]').forEach(function (a) { a.href = (!m.pid && a.hasAttribute('data-quedarse')) ? location.href : inicio(); });
  }
  function alCargar() { sello(); enlacesInicio(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alCargar); else alCargar();
})();
