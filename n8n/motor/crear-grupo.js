// Sintonía · E1.5 · crear el grupo de WhatsApp (grp.G1 = B, grp.G2 = a; PLAN-grupos §8.3, v0.1, 29/11/2026). n = 0.
// Lo usa `SW · Crear grupo` (n8n/motor/construir-crear-grupo.py). Puro: no lee tablas, no firma, no envía. Prueba: node n8n/motor/prueba-crear-grupo.js
// Decidido (equipo, 29/11): flujo completo primero con el grupo del equipo; cuando funcione, se migra el número y va a una persona real.
// Por eso `solo_grupos` (códigos g_… del equipo) es obligatorio mientras `todos` no esté en true.
const CREAR_GRUPO = (() => {
  const GID = /^g_[0-9a-f]{10}$/;
  const codigos = (s) => String(s || '').split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter((x) => GID.test(x));
  const parse = (v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return {}; } };

  /**
   * x = { motor (view=motor), filas (e15_grupos), cfg: { solo_grupos, todos }, pedido (grupo_id del formulario, opcional) }
   * → [{ grupo_id, cerrar (bool), req_id, motivo }]  ·  y los que no entran, con motivo, para el registro de pruebas
   */
  function candidatos(x) {
    x = x || {};
    const cfg = x.cfg || {}, todos = String(cfg.todos) === 'true', solo = codigos(cfg.solo_grupos);
    const m = parse(x.motor) || {}, mm = m && typeof m.data === 'string' ? parse(m.data) : m;
    const yaTienen = new Set((x.filas || []).filter((f) => f && f.grupo_id).map((f) => String(f.grupo_id)));
    const pedido = String(x.pedido || '').trim().toLowerCase();
    const out = [], fuera = [];
    if (!todos && !solo.length) return { out, fuera: [{ grupo_id: '', motivo: 'sin_solo_grupos' }] };   // falla cerrado
    ((mm && mm.grupos) || []).forEach((g) => {
      const gid = String(g.grupo_id || '');
      if (!GID.test(gid)) return;
      if (pedido && gid !== pedido) return;
      const no = (motivo) => fuera.push({ grupo_id: gid, motivo });
      if (!todos && !solo.includes(gid)) return no('fuera_de_solo_grupos');
      if (yaTienen.has(gid)) return no('ya_tiene_grupo');
      const inv = Number(g.n_invitados) || 0, n = Number(g.n_consentidos) || 0;
      if (g.estado === 'reclutando') {
        if (inv < 2) return no('menos_de_2_invitados');
        if (n < inv) return no('faltan_' + (inv - n));   // grp.G2: solo con todo el parche; el backend también lo exige y nunca excluye
        out.push({ grupo_id: gid, cerrar: true, req_id: 'e15_grp_' + gid, motivo: 'completo' });
      } else if (g.estado === 'activo') {
        out.push({ grupo_id: gid, cerrar: false, req_id: 'e15_grp_' + gid, motivo: 'activo_sin_grupo' });
      } else no('estado_' + String(g.estado || ''));
    });
    if (pedido && !out.length && !fuera.length) fuera.push({ grupo_id: pedido, motivo: 'no_esta_en_view_motor' });
    return { out, fuera };
  }

  /** Respuesta del relay a POST /grupo → fila de e15_grupos o error. */
  function leer(status, cuerpo) {
    const b = parse(cuerpo) || {};
    if (Number(status) !== 200 || !b.ok) return { ok: false, motivo: 'relay_' + (b.motivo || status) };
    if (!/^\d{10,30}@g\.us$/.test(String(b.jid || ''))) return { ok: false, motivo: 'relay_sin_jid' };
    const n = (k) => String(Number(b[k]) || 0);
    return { ok: true, ya_existia: b.ya_existia === true, jid: String(b.jid),
      fila: { grupo_wa: String(b.jid), grupo_id: String(b.grupo_id), origen: 'motor', t_creado: new Date().toISOString(), t_bienvenida: new Date().toISOString(),
        n_agregados: n('n_agregados'), n_por_enlace: n('n_por_enlace'), n_sin_determinar: n('n_sin_determinar') },
      revisar: Number(b.n_sin_determinar) > 0 || b.ajustes_ok === false,
      aviso: 'Grupo ' + b.grupo_id + ' creado por el motor: ' + (Number(b.n_agregados) || 0) + ' de ' + (Number(b.n_miembros) || 0) + ' agregados, '
        + (Number(b.n_por_enlace) || 0) + ' por enlace' + (Number(b.n_sin_determinar) > 0 ? ', ' + b.n_sin_determinar + ' sin determinar (LID): revisar en el teléfono quién quedó' : '')
        + (b.ajustes_ok === false ? '. Los ajustes del grupo no quedaron: ponerlos a mano (solo administradores, temporales apagados)' : '') };
  }
  return { candidatos, leer, version: '0.1' };
})();
if (typeof module !== 'undefined') module.exports = CREAR_GRUPO;
