/* Sintonía · enlace del mapa (ajuste del motor, 6/12). La página solo lleva a Google Maps, nunca a otro sitio:
 * ?ll=lat,lng (dentro de Cali) o ?q=dirección (máx. 160 caracteres). Sin datos de personas: solo el punto de encuentro. */
(function (raiz) {
  function destino(busqueda) {
    var p = new URLSearchParams(busqueda || ''), ll = (p.get('ll') || '').trim(), q = (p.get('q') || '').trim().slice(0, 160);
    var m = /^(-?\d{1,2}(?:\.\d{1,7})?),(-?\d{1,3}(?:\.\d{1,7})?)$/.exec(ll), punto = '';
    if (m) { var la = Number(m[1]), lo = Number(m[2]); if (la >= 3.2 && la <= 3.6 && lo >= -76.7 && lo <= -76.3) punto = la + ',' + lo; }
    var x = punto || q;
    return x ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x) : '';
  }
  raiz.SintoniaMapa = { destino: destino };
  if (typeof document === 'undefined') return;

  // Estado de carga: el logo animado de Sintonía (el saludo de la S, piloto/assets/marca/saludo.js), en bucle mientras redirige.
  function logoAnimado(host) {
    var S = raiz.SintoniaSaludo; if (!S || !host) return;
    var c = S.colores, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '-40 -40 280 280'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML =
      '<circle class="s-r1" cx="100" cy="100" r="99" fill="none" stroke="' + c.RED + '" opacity="0"/>' +
      '<circle class="s-r2" cx="100" cy="100" r="99" fill="none" stroke="' + c.RED + '" opacity="0"/>' +
      '<g class="s-cuerpo"><circle cx="100" cy="100" r="99" fill="' + c.GOLD + '"/>' +
      '<circle cx="100" cy="100" r="95.55" fill="none" stroke="' + c.INK + '" stroke-width="8.9"/>' +
      '<circle cx="100" cy="100" r="87.65" fill="none" stroke="' + c.RED + '" stroke-width="7.05"/>' +
      '<g transform="translate(-0.221 -0.221) scale(0.20145)"><path class="s-h" d="' + S.HULL + '" fill="' + c.INK + '"/>' +
      '<path class="s-au" fill="' + c.GOLD + '" d="' + S.ARM_U + '"/><path class="s-al" fill="' + c.GOLD + '" d="' + S.ARM_L + '"/>' +
      '<g class="s-sp" stroke="' + c.GOLD + '" stroke-width="15" stroke-linecap="round">' + new Array(S.SPARKS + 1).join('<line opacity="0"/>') + '</g></g></g>';
    host.innerHTML = ''; host.appendChild(s);
    var quieto = raiz.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    (function otra() { if (document.body.classList.contains('parado') || quieto) { S.reposo(S.refs(s)); return; }
      S.reproducir(s, { retraso: 150 }).then(function () { setTimeout(otra, 500); }); })();
  }
  var u = destino(location.search), a = document.getElementById('ir'), t = document.getElementById('msg');
  logoAnimado(document.getElementById('logo'));
  if (u) {
    a.href = u; location.replace(u);
    // Si en 2,5 s seguimos aquí (navegador dentro de WhatsApp, Maps lento), el botón queda a mano.
    setTimeout(function () { a.classList.remove('tarde'); }, 2500);
  } else {
    document.body.classList.add('parado');
    t.textContent = 'Este enlace no trae el punto de encuentro. Escríbanle a Sintonía en el grupo.'; a.hidden = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
