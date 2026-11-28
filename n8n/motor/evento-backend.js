// Sintonía · E1.5 · evento del grupo → backend (v0.1, 28/11/2026). Pendiente 48, `n8n/PRUEBA-E2E.md` §1.2.
// Puro: arma el cuerpo de `evento` para el backend con MOTOR_KEY desde lo que clasificó E15-00 (entrada.js).
// Los votos NO pasan por aquí: como en E1, el backend recibe la decisión de la ronda en `cerrar_plan` (W3).
// pid: E15-00 no sabe el pid de quien escribe (n8n.N22 / relay.D1, por decidir). Va vacío y el seudónimo va en `nota`;
// así el evento queda en la hoja `eventos`, pero `recontar_` no lo suma a n_apuntados hasta que se decida D1.
// Prueba: node n8n/motor/prueba-evento-backend.js
const EVENTO_BACKEND = (() => {
  // Los tipos que entrada.js produce y que el backend acepta (TIPOS_EVENTO de backend 2.10.0). `salir` no va: avisa a una persona.
  const TIPOS = ['me_apunto', 'no_puedo', 'checkpoint_llegada', 'llego_casa'];
  const VIVOS = ['votando', 'confirmado'];   // estados de e15_planes en los que un evento del grupo cuenta

  function reqId(plan_id, id_mensaje) {
    return ('e15_' + [plan_id, 'evento', id_mensaje].map(v => String(v || '').replace(/[^\w-]+/g, '-')).join('_')).slice(0, 80);
  }

  // filas: filas de e15_planes con el mismo grupo_wa. Devuelve el plan vivo más reciente o null.
  function planVivo(filas) {
    const vivos = (filas || []).filter(f => f && f.plan_id && VIVOS.includes(String(f.estado || '')));
    vivos.sort((a, b) => String(b.t_publicado || '').localeCompare(String(a.t_publicado || '')));
    return vivos[0] || null;
  }

  // r: salida de ENTRADA.clasificar; seud: seudónimo de quien escribe (ENTRADA.seudonimo) o ''.
  function armar(r, filas, seud) {
    if (!r || r.accion !== 'evento') return { enviar: false, motivo: 'no_es_evento' };
    if (!TIPOS.includes(r.evento)) return { enviar: false, motivo: 'tipo_no_va_al_backend' };
    if (!r.id_mensaje) return { enviar: false, motivo: 'sin_id_mensaje' };   // sin id no hay req_id fijo: un reintento duplicaría
    const p = planVivo(filas);
    if (!p) return { enviar: false, motivo: 'sin_plan_vivo' };
    return { enviar: true, cuerpo: { action: 'evento', plan_id: p.plan_id, tipo: r.evento, pid: '',
      nota: ('e15 · ' + (seud ? 'seud:' + seud : 'sin_seud')).slice(0, 300), req_id: reqId(p.plan_id, r.id_mensaje) } };
  }

  return { armar, planVivo, reqId, TIPOS };
})();
if (typeof module !== 'undefined') module.exports = EVENTO_BACKEND;
