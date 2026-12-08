// Sintonía · E1.5 · reloj que se prende y se apaga solo (opción A de n8n/CAPACIDAD.md, dec. José 8/12/2026). v0.2 (8/12: «confirmado» cuenta como cerrado; RA1). n = 0.
// Lo usan `SW · Reloj` (decide si se apaga al final de la vuelta) y `SW · Crear grupo` (lo prende cuando el backend avisa
// que un parche quedó completo). Generador: n8n/motor/construir-reloj-auto.py. Prueba: node n8n/motor/prueba-reloj-auto.js
// Regla de oro: ante la duda, el reloj sigue prendido (es lo de hoy). Solo se apaga si sabe que no queda trabajo.
const RELOJ_AUTO = (() => {
  const H = 3600e3;
  const t = (v) => { if (!v) return 0; const n = Date.parse(String(v).trim().replace(' ', 'T')); return isNaN(n) ? 0 : n; };
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  const parse = (v) => { if (typeof v !== 'string') return v || {}; try { return JSON.parse(v); } catch (e) { return {}; } };

  /** ¿Este plan todavía necesita al reloj? (W2–W5: votación, cierre, día del plan, en casa y /retro). */
  function pendiente(p, ahora, colaH) {
    const estado = String(p.estado || '').trim();
    if (estado === 'caido' || estado === 'cancelado') return false;
    if (estado !== 'cerrado' && estado !== 'confirmado') return true;        // votando, vacío o desconocido: prendido (v0.2: «confirmado» = cerrado, como en e15_planes)
    if (!vacio(p.retro_enviado)) return false;                               // W5 ya mandó /retro
    const enc = t(p.hora_encuentro) || t(p.t_encuentro);
    if (enc) return ahora < enc + colaH * H;
    const conf = t(p.t_confirmado) || t(p.t_cerrado);
    return conf ? ahora < conf + 7 * 24 * H : true;
  }

  /** x = { planes (e15_planes), grupos (e15_grupos), ahora (ms), cfg } → { apagar, motivo, abiertos } */
  function decidir(x) {
    x = x || {};
    const c = x.cfg || {}, ahora = Number(x.ahora) || Date.now();
    const graciaH = Number(c.gracia_h) || 6, colaH = Number(c.cola_h) || 48;
    const no = (motivo, abiertos) => ({ apagar: false, motivo, abiertos: abiertos || 0 });
    if (String(c.reloj_auto) !== 'true') return no('reloj_auto_apagado');
    if (!vacio(c.recorrido_grupos)) return no('recorrido_en_curso');
    if (String(c.aceptacion) === 'true') return no('aceptacion_activa');
    if (!Array.isArray(x.planes) || !Array.isArray(x.grupos)) return no('sin_datos');
    if (x.grupos.some((g) => { const k = t(g && g.t_creado); return k && ahora - k < graciaH * H; })) return no('grupo_reciente');
    const abiertos = x.planes.filter((p) => p && p.plan_id && pendiente(p, ahora, colaH)).length;
    if (abiertos) return no('planes_abiertos', abiertos);
    return { apagar: true, motivo: 'sin_trabajo', abiertos: 0 };
  }

  /** GET /api/v1/workflows/{id} → versión publicada, o vacío. */
  function versionPublicada(status, cuerpo) {
    const b = parse(cuerpo);
    if (Number(status) !== 200) return '';
    return String(b.activeVersionId || (b.activeVersion && b.activeVersion.versionId) || '');
  }

  /** Respuesta al prender o apagar: 200 = hecho, 409 = ya estaba así. */
  function leerCambio(status, accion) {
    const s = Number(status);
    if (s === 200 || s === 409) return { ok: true, accion, ya_estaba: s === 409 };
    return { ok: false, accion, motivo: 'api_' + (s || 'sin_respuesta') };
  }
  /** Al crear un grupo: GET del reloj + filas de e15_motor → ¿se prende y con qué versión? Nunca publica sin versión guardada
   *  (sin versionId, la API publica «la última», que puede ser un borrador sin revisar). */
  function pedidoPrender(status, cuerpo, filas) {
    if (Number(status) !== 200) return { prender: false, error: 'api_' + (Number(status) || 'sin_respuesta') };
    if (parse(cuerpo).active === true) return { prender: false, motivo: 'ya_prendido' };
    const f = (filas || []).find((x) => x && x.clave === 'reloj_version' && !vacio(x.valor));
    return f ? { prender: true, versionId: String(f.valor) } : { prender: false, error: 'sin_version_guardada' };
  }
  return { decidir, pendiente, versionPublicada, leerCambio, pedidoPrender, version: '0.2' };
})();
if (typeof module !== 'undefined') module.exports = RELOJ_AUTO;
