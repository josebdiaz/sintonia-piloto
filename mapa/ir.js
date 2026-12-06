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

  // Estado de carga: el logo animado del home (entrada de la piedra en el agua por CSS y luego el saludo, High-5,
  // de piloto/assets/marca/saludo.js). Como en el home, el saludo arranca a los 3,3 s; mientras siga aquí, se repite.
  function logoAnimado(host) {
    var S = raiz.SintoniaSaludo, svg = host && host.querySelector('svg'); if (!S || !svg) return;
    if (raiz.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (function otra(retraso) { if (document.body.classList.contains('parado')) return;
      S.reproducir(svg, { retraso: retraso }).then(function () { otra(1200); }); })(3300);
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
