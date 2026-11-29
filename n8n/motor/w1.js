// Sintonía · E1.5 · W1: deduplicar por plan y ronda, restricciones de la ronda 2 y relojes cortos (v0.1, 29/11/2026).
//   · dedup (n8n.N7): W1 publica una vez por plan_id + ronda. Una fila con t_publicado y sin ronda_publicada cuenta como ronda 1.
//   · restricciones (pendiente 48): en la ronda 2, lo que el grupo ya dijo va a `proponer_ia` como `restricciones`, como en E1
//     lo pega el mago. El motor no guarda el texto del chat (aviso v3, «sin historial»): junta lo que sí tiene (las opciones que
//     no sirvieron y el conteo final de WhatsApp de esa encuesta) y, si una persona lo escribe en el formulario, su texto.
//     Nunca nombres ni números: se quitan menciones, teléfonos y correos y se corta a 1.500 caracteres (el tope del backend).
//   · relojes (n8n.N23): relojes cortos solo si el grupo está en Config `relojes_cortos_grupos` Y el backend dice modo = prueba
//     (view=motor). Un grupo real nunca los recibe por una lista mal escrita.
// Puro: no lee tablas ni llama a nadie. Prueba: node n8n/motor/prueba-w1.js
const W1 = (() => {
  const TEL = /\+?\d[\d\s().-]{6,}\d/g, MENCION = /@\S+/g, CORREO = /\S+@\S+\.\S+/g;
  const parse = (v, d) => { if (v === undefined || v === null || v === '') return d; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return d; } };
  const ts = (v) => { const t = Date.parse(String(v || '')); return isFinite(t) ? t : 0; };
  const codigos = (s) => String(s || '').split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^g_[0-9a-f]{10}$/.test(x));

  function limpiar(t, max) {
    return String(t || '').replace(CORREO, '').replace(MENCION, '').replace(TEL, '').replace(/[\[\]{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max || 600);
  }

  /** fila = la de e15_planes (o vacía); ronda = la que pide la entrada. */
  function dedup(fila, ronda) {
    const r = Math.max(1, Number(ronda) || 1), f = fila || {};
    const hecha = f.t_publicado ? Math.max(1, Number(f.ronda_publicada) || 1) : 0;
    if (hecha >= r) return { publicar: false, ronda: r, motivo: 'ya_publicado_ronda_' + hecha };
    return { publicar: true, ronda: r, motivo: '' };
  }

  /** x = { ronda, plan_id, encuestas (e15_encuestas), entradas (e15_entrada), texto_persona } → string ('' en la ronda 1 sin texto). */
  function restricciones(x) {
    x = x || {};
    const r = Math.max(1, Number(x.ronda) || 1);
    const partes = [];
    if (r >= 2) {
      const encs = (x.encuestas || []).filter((e) => e && String(e.plan_id || '') === String(x.plan_id || '') && ['/encuesta', '/empate'].includes(String(e.paso || '')))
        .sort((a, b) => ts(a.t_envio) - ts(b.t_envio));
      const enc = encs[encs.length - 1];
      if (enc) {
        const ops = parse(enc.opciones, []).map(String).filter((o) => !/^(cualquiera|ninguna)/i.test(o.trim()));
        const votos = (x.entradas || []).filter((e) => e && e.accion === 'voto_encuesta' && String(e.encuesta_id || '') === String(enc.encuesta_id || ''))
          .sort((a, b) => ts(a.hora) - ts(b.hora) || (Number(a.id) || 0) - (Number(b.id) || 0));
        const ult = votos.length ? parse(votos[votos.length - 1].conteos, []) : [];
        const n = (etq) => { const o = (ult || []).find((y) => String(y && (y.opcion != null ? y.opcion : y.name) || '').trim() === etq); return o ? Number(o.n != null ? o.n : (o.voters || []).length) || 0 : 0; };
        const ninguna = (ult || []).filter((y) => /^ninguna/i.test(String(y && (y.opcion != null ? y.opcion : y.name) || '').trim())).reduce((s, y) => s + (Number(y.n != null ? y.n : (y.voters || []).length) || 0), 0);
        const nv = votos.length ? Number(votos[votos.length - 1].n_votantes) : NaN;
        if (ops.length) partes.push('Ronda ' + r + ': en la ronda anterior ninguna opción le sirvió al grupo. No repetir: ' + ops.map((o) => limpiar(o, 60) + ' (' + n(o) + ')').join('; ') + '.');
        if (ninguna) partes.push('«Ninguna me sirve»: ' + ninguna + (isFinite(nv) && nv > 0 ? ' de ' + nv + ' que votaron' : '') + '.');
      }
    }
    const t = limpiar(x.texto_persona, 900);
    if (t) partes.push('Lo que dijo el grupo: ' + t);
    return partes.join(' ').slice(0, 1500);
  }

  /** ¿relojes cortos? Solo con el código en Config y modo = prueba en el backend (view=motor). */
  function relojes(x) {
    x = x || {};
    const g = String(x.grupo_id || '').toLowerCase();
    if (!g || !codigos(x.lista).includes(g)) return { relojes: 'normales', motivo: 'no_en_config' };
    if (String(x.modo_backend || '').toLowerCase() !== 'prueba') return { relojes: 'normales', motivo: 'modo_no_prueba', aviso: true };
    return { relojes: 'cortos', motivo: '' };
  }
  /** Lee view=motor y devuelve el modo del grupo ('' si no se pudo). */
  function modoDe(resp, grupo_id) {
    const j = typeof resp === 'string' ? parse(resp, {}) : (resp && typeof resp.data === 'string' ? parse(resp.data, {}) : resp || {});
    const g = ((j && j.grupos) || []).find((y) => String(y.grupo_id || '').toLowerCase() === String(grupo_id || '').toLowerCase());
    return g ? String(g.modo || '') : '';
  }
  /** Minutos con relojes cortos: divide entre factor (60 por defecto: 2 h → 2 min), nunca menos de 1. */
  function acortar(min, rel, factor) {
    const m = Number(min);
    if (rel !== 'cortos' || !isFinite(m)) return m;
    return Math.max(1, Math.round(m / (Number(factor) > 0 ? Number(factor) : 60)));
  }
  return { dedup, restricciones, relojes, modoDe, acortar, limpiar, version: '0.1' };
})();
if (typeof module !== 'undefined') module.exports = W1;
