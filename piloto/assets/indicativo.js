/*
 * Sintonía · indicativo 1.1.0 — selector de indicativo de país para el WhatsApp.
 * Colombia (+57) va preseleccionado. Para Colombia se exige celular de 10 dígitos que empieza por 3;
 * para otros países, solo dígitos (sin el 0 inicial) y un número internacional de 8 a 15 dígitos (E.164).
 * Si la persona escribe el número con + o 00 adelante, se respeta tal cual y se ignora el selector.
 * Uso: var tel = Indicativo.montar(inputEl); tel.leer() → { ok, numero: '+573001234567', error }
 * 1.1.0: el indicativo vive dentro del borde izquierdo del campo y hereda su estilo (borde, fondo, foco) en cualquier página;
 * los estilos van aquí mismo, así no dependen de que el navegador traiga una hoja de estilos nueva.
 */
(function () {
  var L = 'CO:Colombia:57|AF:Afganistán:93|AL:Albania:355|DE:Alemania:49|AD:Andorra:376|AO:Angola:244|AG:Antigua y Barbuda:1|SA:Arabia Saudita:966|DZ:Argelia:213|AR:Argentina:54|AM:Armenia:374|AW:Aruba:297|AU:Australia:61|AT:Austria:43|AZ:Azerbaiyán:994|BS:Bahamas:1|BD:Bangladés:880|BB:Barbados:1|BH:Baréin:973|BE:Bélgica:32|BZ:Belice:501|BJ:Benín:229|BY:Bielorrusia:375|BO:Bolivia:591|BA:Bosnia y Herzegovina:387|BW:Botsuana:267|BR:Brasil:55|BN:Brunéi:673|BG:Bulgaria:359|BF:Burkina Faso:226|BI:Burundi:257|BT:Bután:975|CV:Cabo Verde:238|KH:Camboya:855|CM:Camerún:237|CA:Canadá:1|QA:Catar:974|TD:Chad:235|CL:Chile:56|CN:China:86|CY:Chipre:357|KM:Comoras:269|CG:Congo:242|CD:Congo (RD):243|KP:Corea del Norte:850|KR:Corea del Sur:82|CI:Costa de Marfil:225|CR:Costa Rica:506|HR:Croacia:385|CU:Cuba:53|CW:Curazao:599|DK:Dinamarca:45|DM:Dominica:1|EC:Ecuador:593|EG:Egipto:20|SV:El Salvador:503|AE:Emiratos Árabes Unidos:971|ER:Eritrea:291|SK:Eslovaquia:421|SI:Eslovenia:386|ES:España:34|US:Estados Unidos:1|EE:Estonia:372|SZ:Esuatini:268|ET:Etiopía:251|PH:Filipinas:63|FI:Finlandia:358|FJ:Fiyi:679|FR:Francia:33|GA:Gabón:241|GM:Gambia:220|GE:Georgia:995|GH:Ghana:233|GD:Granada:1|GR:Grecia:30|GT:Guatemala:502|GF:Guayana Francesa:594|GN:Guinea:224|GQ:Guinea Ecuatorial:240|GW:Guinea-Bisáu:245|GY:Guyana:592|HT:Haití:509|HN:Honduras:504|HK:Hong Kong:852|HU:Hungría:36|IN:India:91|ID:Indonesia:62|IQ:Irak:964|IR:Irán:98|IE:Irlanda:353|IS:Islandia:354|IL:Israel:972|IT:Italia:39|JM:Jamaica:1|JP:Japón:81|JO:Jordania:962|KZ:Kazajistán:7|KE:Kenia:254|KG:Kirguistán:996|KW:Kuwait:965|LA:Laos:856|LS:Lesoto:266|LV:Letonia:371|LB:Líbano:961|LR:Liberia:231|LY:Libia:218|LI:Liechtenstein:423|LT:Lituania:370|LU:Luxemburgo:352|MO:Macao:853|MK:Macedonia del Norte:389|MG:Madagascar:261|MY:Malasia:60|MW:Malaui:265|MV:Maldivas:960|ML:Malí:223|MT:Malta:356|MA:Marruecos:212|MQ:Martinica:596|MU:Mauricio:230|MR:Mauritania:222|MX:México:52|MD:Moldavia:373|MC:Mónaco:377|MN:Mongolia:976|ME:Montenegro:382|MZ:Mozambique:258|MM:Myanmar:95|NA:Namibia:264|NP:Nepal:977|NI:Nicaragua:505|NE:Níger:227|NG:Nigeria:234|NO:Noruega:47|NZ:Nueva Zelanda:64|OM:Omán:968|NL:Países Bajos:31|PK:Pakistán:92|PA:Panamá:507|PG:Papúa Nueva Guinea:675|PY:Paraguay:595|PE:Perú:51|PL:Polonia:48|PT:Portugal:351|PR:Puerto Rico:1|GB:Reino Unido:44|CF:República Centroafricana:236|CZ:República Checa:420|DO:República Dominicana:1|RW:Ruanda:250|RO:Rumania:40|RU:Rusia:7|WS:Samoa:685|KN:San Cristóbal y Nieves:1|SM:San Marino:378|VC:San Vicente y las Granadinas:1|LC:Santa Lucía:1|ST:Santo Tomé y Príncipe:239|SN:Senegal:221|RS:Serbia:381|SC:Seychelles:248|SL:Sierra Leona:232|SG:Singapur:65|SY:Siria:963|SO:Somalia:252|LK:Sri Lanka:94|ZA:Sudáfrica:27|SD:Sudán:249|SS:Sudán del Sur:211|SE:Suecia:46|CH:Suiza:41|SR:Surinam:597|TH:Tailandia:66|TW:Taiwán:886|TZ:Tanzania:255|TJ:Tayikistán:992|TL:Timor Oriental:670|TG:Togo:228|TO:Tonga:676|TT:Trinidad y Tobago:1|TN:Túnez:216|TM:Turkmenistán:993|TR:Turquía:90|UA:Ucrania:380|UG:Uganda:256|UY:Uruguay:598|UZ:Uzbekistán:998|VE:Venezuela:58|VN:Vietnam:84|YE:Yemen:967|DJ:Yibuti:253|ZM:Zambia:260|ZW:Zimbabue:263';
  var PAISES = L.split('|').map(function (s) { var p = s.split(':'); return { iso: p[0], nombre: p[1], cc: p[2] }; });

  var CSS = '.ind{position:relative;display:block}'
    + '.ind>.ind-sel{position:absolute;z-index:2;left:0;top:0;bottom:0;margin:0;padding:0;border:0;opacity:0;cursor:pointer;font-size:16px;min-height:0;-webkit-appearance:none;appearance:none}'
    + '.ind>.ind-chip{position:absolute;z-index:1;left:1.5px;top:1.5px;bottom:1.5px;display:flex;align-items:center;gap:6px;padding:0 10px 0 var(--ind-pad,14px);pointer-events:none;'
    + 'font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;border-radius:var(--ind-r,14px) 0 0 var(--ind-r,14px);transition:background-color .15s ease-out}'
    + '.ind>.ind-chip::after{content:"";position:absolute;right:0;top:12px;bottom:12px;width:1px;background:currentColor;opacity:.22}'
    + '.ind .ind-iso{font-weight:500;font-size:.82em;opacity:.62}'
    + '.ind .ind-flecha{width:12px;height:12px;flex:none;opacity:.7}'
    + '.ind>.ind-sel:hover+.ind-chip{background:rgba(14,17,22,.05)}'
    + '.ind>.ind-sel:focus-visible+.ind-chip{outline:3px solid var(--ind-foco,#0e1116);outline-offset:-6px;border-radius:var(--ind-r,14px)}'
    + '@media (prefers-reduced-motion:reduce){.ind>.ind-chip{transition:none}}';
  var FLECHA = '<svg class="ind-flecha" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var COMPARTIDO = {}; PAISES.forEach(function (p) { COMPARTIDO[p.cc] = (COMPARTIDO[p.cc] || 0) + 1; });

  function estilos() {
    if (document.getElementById('indicativo-css')) return;
    var st = document.createElement('style'); st.id = 'indicativo-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  function montar(input) {
    if (arguments.length > 1 && arguments[1] && arguments[1].tagName === 'INPUT') input = arguments[1];   // firma 1.0.0 (sel, input, etiqueta)
    estilos();
    var caja = document.createElement('div'); caja.className = 'ind';
    input.parentNode.insertBefore(caja, input);
    var sel = document.createElement('select'); sel.className = 'ind-sel';
    sel.setAttribute('aria-label', 'Indicativo del país'); sel.id = (input.id || 'tel') + 'Pais';
    var chip = document.createElement('span'); chip.className = 'ind-chip'; chip.setAttribute('aria-hidden', 'true');
    caja.appendChild(sel); caja.appendChild(chip); caja.appendChild(input);
    sel.innerHTML = PAISES.map(function (p, i) {
      return '<option value="' + p.iso + '"' + (i === 0 ? ' selected' : '') + '>' + p.nombre + ' (+' + p.cc + ')</option>' + (i === 0 ? '<option disabled>──────────</option>' : '');
    }).join('');

    function pais() { return PAISES.filter(function (p) { return p.iso === sel.value; })[0] || PAISES[0]; }
    function heredar() {   // toma del campo su padding, radio y color de texto, en el contexto en que esté (tarjetas, vitral, landing)
      var previo = input.style.paddingLeft; input.style.paddingLeft = '';   // lee el padding de la página, no el que pone este módulo
      var c = getComputedStyle(input), pad = c.paddingLeft; input.style.paddingLeft = previo;
      caja.style.setProperty('--ind-pad', pad || '14px');
      caja.style.setProperty('--ind-r', (parseFloat(c.borderTopLeftRadius) || 14) - 1.5 + 'px');
      chip.style.color = c.color;
      var w = chip.offsetWidth; if (w) { sel.style.width = w + 'px'; input.style.paddingLeft = (w + 12) + 'px'; }
    }
    function pintar() {
      var p = pais();
      chip.innerHTML = (COMPARTIDO[p.cc] > 1 ? '<span class="ind-iso">' + p.iso + '</span>' : '') + '<span>+' + p.cc + '</span>' + FLECHA;
      input.placeholder = p.iso === 'CO' ? '300 123 4567' : 'Tu número, sin el +' + p.cc;
      heredar();
    }
    sel.addEventListener('change', function () { pintar(); input.focus(); });
    if (window.ResizeObserver) new ResizeObserver(heredar).observe(chip);   // el formulario puede estar oculto al montar
    input.addEventListener('focus', heredar);
    pintar();
    return {
      pais: pais,
      leer: function () {
        var crudo = String(input.value || '').trim(), d = crudo.replace(/\D/g, ''), p = pais();
        if (/^(\+|00)/.test(crudo)) {   // número completo escrito a mano: manda lo que escribió
          if (crudo.indexOf('00') === 0) d = d.slice(2);
          if (d.indexOf('57') === 0 && d.length === 12) return /^573\d{9}$/.test(d) ? { ok: true, numero: '+' + d } : { ok: false, error: 'Escribe tu celular de 10 dígitos (empieza por 3).' };
          return d.length >= 8 && d.length <= 15 ? { ok: true, numero: '+' + d } : { ok: false, error: 'Revisa tu número: entre 8 y 15 dígitos con el indicativo.' };
        }
        if (p.iso === 'CO') {
          if (d.length === 12 && d.indexOf('57') === 0) d = d.slice(2);
          return /^3\d{9}$/.test(d) ? { ok: true, numero: '+57' + d } : { ok: false, error: 'Escribe tu celular de 10 dígitos (empieza por 3).' };
        }
        if (p.iso !== 'IT') d = d.replace(/^0+/, '');   // el 0 de marcación nacional no va en el número internacional
        if (d.indexOf(p.cc) === 0 && (p.cc + d).length > 15) d = d.slice(p.cc.length);   // ya traía el indicativo
        var total = p.cc.length + d.length;
        return d.length >= 4 && total >= 8 && total <= 15 ? { ok: true, numero: '+' + p.cc + d } : { ok: false, error: 'Revisa tu número: escríbelo sin el +' + p.cc + ' y sin espacios raros.' };
      }
    };
  }

  window.Indicativo = { VERSION: '1.1.0', PAISES: PAISES, montar: montar };
})();
