// Sintonía · E1.5 · pausa por grupo (v0.1, 28/11/2026, noche). Especificación: n8n/PAUSA-grupo.md (pausa.P1–P3 = a, dec. equipo 28/11, noche).
// Puro: no lee tablas ni envía nada. Lo usan `SW · Enviar` (freno), E15-00 (HUMANO y mensaje propio) y `SW · Pausa del grupo`
// (formulario, aviso al reanudar y aviso cada 2 h). Lo pega n8n/motor/construir-pausa.py. Prueba: node n8n/motor/prueba-pausa.js
// Nada de esto guarda texto, nombres ni números: el grupo va por su código (g_…), los pasos por su nombre (/recordatorio).
const PAUSA = (() => {
  const MOTIVOS = ['mano', 'humano', 'propio', 'parada'];   // parada: SW · Parada E1.5 (d3, dec. equipo 28/11, noche)
  // Piso de seguridad (métricas por fase, dec. equipo 28/11): estos pasos tampoco salen solos en pausa, pero el aviso va urgente
  const URGENTES = new Set(['/en_casa', '/checkpoint', '/llegaron', '/no_llega', '/guardrail', '/humano']);
  const CADA_MS = 2 * 60 * 60 * 1000;   // pausa.P3 = (a): aviso cada 2 h mientras siga
  const MAX_FRENADOS = 20;
  const si = (v) => v === true || String(v).trim().toLowerCase() === 'true';
  // Bogotá no tiene horario de verano: UTC−5 fijo (evita depender del ICU de n8n)
  const hhmm = (iso) => { const t = Date.parse(iso); return isNaN(t) ? '' : new Date(t - 5 * 3600e3).toISOString().slice(11, 16); };
  const codigo = (g) => (g && /^g_[0-9a-f]{10}$/i.test(String(g.grupo_id || '')) ? String(g.grupo_id).toLowerCase() : 'sin código');
  // Alias de quien pausa a mano: solo letras, espacios y . _ - (nunca un número de teléfono)
  const alias = (s) => String(s || '').replace(/[^\p{L} ._-]/gu, '').trim().slice(0, 20) || 'sin_alias';
  const estaPausado = (g) => !!g && si(g.pausa);
  function frenados(g) {
    try { const a = JSON.parse((g && g.pausa_frenados) || '[]'); return Array.isArray(a) ? a.filter((x) => x && x.paso) : []; } catch (e) { return []; }
  }
  const esUrgente = (paso, texto) => URGENTES.has(String(paso || '')) || /(^|\D)123(\D|$)/.test(String(texto || ''));
  const duracion = (desde, t) => { const a = Date.parse(desde), b = Date.parse(t); return isNaN(a) || isNaN(b) ? 0 : Math.max(0, Math.round((b - a) / 60000)); };
  const enHoras = (min) => (min < 60 ? min + ' min' : (Math.round(min / 6) / 10).toString().replace('.', ',') + ' h');

  /**
   * SW · Enviar: ¿se frena este paso? g = fila de e15_grupos del grupo (o null), x = { paso, texto }, cfg = { pausa_por_grupo }.
   * El texto solo se mira para saber si menciona el 123; nunca va en el aviso.
   */
  function frenar(g, x, cfg, ahora) {
    x = x || {};
    if (!si(cfg && cfg.pausa_por_grupo) || !estaPausado(g)) return { frenar: false };
    const t = new Date(ahora || Date.now()).toISOString();
    const paso = String(x.paso || 'sin_paso');
    const urgente = esUrgente(paso, x.texto);
    const lista = frenados(g).concat([{ paso, t, urgente }]).slice(-MAX_FRENADOS);
    const aviso = (urgente ? 'URGENTE (seguridad) · ' : '') + 'el grupo ' + codigo(g) + ' está en pausa y no salió el paso ' + paso
      + ' (' + hhmm(t) + '). Mándalo tú desde el teléfono de Sintonía si hace falta, o reanuda en «Pausa del grupo»'
      + (urgente ? '. Si hay riesgo, el 123' : '');
    return { frenar: true, urgente, codigo_aviso: urgente ? 'grupo_pausado_urgente' : 'grupo_pausado', aviso,
      fila_grupo: { grupo_wa: g.grupo_wa, pausa_frenados: JSON.stringify(lista) } };
  }

  /**
   * Poner o quitar la pausa. g = fila de e15_grupos, p = { accion: 'pausar' | 'reanudar', motivo: 'mano' | 'humano' | 'propio' | 'parada', por }.
   * Idempotente: pausar un grupo ya pausado no cambia nada (se queda la hora y el motivo de la primera).
   * pausa.P3 = (a): reanudar solo a mano.
   */
  function cambio(g, p, ahora) {
    p = p || {};
    const t = new Date(ahora || Date.now()).toISOString();
    const accion = p.accion === 'reanudar' ? 'reanudar' : p.accion === 'pausar' ? 'pausar' : '';
    if (!accion) return { cambia: false, error: 'accion_invalida' };
    if (!g || !g.grupo_wa) return { cambia: false, error: 'grupo_no_encontrado' };
    if (accion === 'reanudar' && p.motivo && p.motivo !== 'mano') return { cambia: false, error: 'solo_a_mano' };
    const motivo = accion === 'reanudar' ? 'mano' : (MOTIVOS.includes(p.motivo) ? p.motivo : 'mano');
    const por = motivo === 'mano' ? alias(p.por) : 'motor';
    const ya = estaPausado(g);
    if (accion === 'pausar' && ya) return { cambia: false, ya: true, mensaje: 'El grupo ' + codigo(g) + ' ya estaba en pausa desde las ' + hhmm(g.pausa_desde) + '.' };
    if (accion === 'reanudar' && !ya) return { cambia: false, ya: true, mensaje: 'El grupo ' + codigo(g) + ' no estaba en pausa.' };
    const fila_entrada = { hora: t, id_mensaje: '', accion: 'pausa', tipo: 'pausa', motivo: accion + ':' + motivo, grupo_id: codigo(g) };
    if (accion === 'pausar') {
      const por_que = { mano: 'la puso ' + por, humano: 'alguien escribió HUMANO', propio: 'salió un mensaje escrito a mano desde el teléfono de Sintonía',
        parada: 'el error del motor superó el umbral de la parada de E1.5' }[motivo];
      return { cambia: true, accion, motivo,
        fila_grupo: { grupo_wa: g.grupo_wa, pausa: true, pausa_desde: t, pausa_motivo: motivo, pausa_por: por, pausa_aviso: t, pausa_frenados: '[]' },
        fila_entrada, codigo_aviso: 'pausa_' + motivo,
        aviso: 'el grupo ' + codigo(g) + ' quedó en pausa (' + por_que + '). Nada automático sale a ese grupo hasta que lo reanudes a mano en «Pausa del grupo»',
        mensaje: 'Listo: el grupo ' + codigo(g) + ' está en pausa.' };
    }
    const fr = frenados(g);
    const min = duracion(g.pausa_desde, t);
    fila_entrada.motivo = 'reanudar:mano:' + min + 'min';
    const lista = fr.length
      ? 'Pasos frenados (' + fr.length + '): ' + fr.map((x) => x.paso + (x.urgente ? ' URGENTE' : '') + ' ' + hhmm(x.t)).join(', ') + '. Decide cuáles mandar'
      : 'No se frenó ningún paso';
    return { cambia: true, accion, motivo, frenados: fr, minutos: min,
      fila_grupo: { grupo_wa: g.grupo_wa, pausa: false, pausa_desde: '', pausa_motivo: '', pausa_por: '', pausa_aviso: '', pausa_frenados: '[]' },
      fila_entrada, codigo_aviso: 'pausa_reanudada',
      aviso: 'el grupo ' + codigo(g) + ' volvió a automático (' + por + ', tras ' + enHoras(min) + ' en pausa). No se reenvió nada. ' + lista,
      mensaje: 'Listo: el grupo ' + codigo(g) + ' volvió a automático. ' + lista + '.' };
  }

  // pausa.P3 = (a): los grupos que siguen en pausa y llevan 2 h o más sin aviso
  function recordatorios(grupos, ahora, cada) {
    const n = Number(new Date(ahora || Date.now())), c = Number(cada || CADA_MS), t = new Date(n).toISOString();
    return (Array.isArray(grupos) ? grupos : []).filter(estaPausado).filter((g) => {
      const u = Date.parse(g.pausa_aviso || g.pausa_desde || ''); return isNaN(u) || n - u >= c;
    }).map((g) => {
      const fr = frenados(g), urg = fr.filter((x) => x.urgente).length;
      return { grupo_wa: g.grupo_wa, codigo_aviso: urg ? 'pausa_sigue_urgente' : 'pausa_sigue',
        aviso: (urg ? 'URGENTE (seguridad) · ' : '') + 'el grupo ' + codigo(g) + ' sigue en pausa desde las ' + hhmm(g.pausa_desde)
          + ' (' + enHoras(duracion(g.pausa_desde, t)) + ')' + (fr.length ? ', con ' + fr.length + (fr.length === 1 ? ' paso frenado' : ' pasos frenados') : '')
          + '. Si ya terminaste, reanuda en «Pausa del grupo»',
        fila_grupo: { grupo_wa: g.grupo_wa, pausa_aviso: t } };
    });
  }

  // Formulario «Pausa del grupo» → pedido de cambio. Solo acepta el código del grupo (g_ + 10 hex), nunca un JID ni un número
  function leerFormulario(f) {
    f = f || {};
    const cod = String(f['Código del grupo'] || f.codigo || '').trim().toLowerCase();
    const acc = String(f['Qué hacer'] || f.accion || '').trim().toLowerCase();
    if (!/^g_[0-9a-f]{10}$/.test(cod)) return { ok: false, error: 'codigo_invalido', mensaje: 'El código del grupo es g_ seguido de 10 letras o números (está en la descripción del grupo).' };
    const accion = /^paus/.test(acc) ? 'pausar' : /^rean/.test(acc) ? 'reanudar' : '';
    if (!accion) return { ok: false, error: 'accion_invalida', mensaje: 'Elige Pausar o Reanudar.' };
    return { ok: true, grupo_id: cod, accion, motivo: 'mano', por: alias(f['Tu alias'] || f.por) };
  }

  // e15_enviados se borra a los 7 días (PAUSA-grupo.md §2): ISO UTC del límite
  const limiteEnviados = (ahora) => new Date(Number(new Date(ahora || Date.now())) - 7 * 864e5).toISOString();

  return { frenar, cambio, recordatorios, leerFormulario, estaPausado, esUrgente, frenados, limiteEnviados, alias, hhmm, URGENTES, CADA_MS };
})();
if (typeof module !== 'undefined') module.exports = PAUSA;
