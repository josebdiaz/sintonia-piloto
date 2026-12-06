// Sintonía · E1.5 · entrada del motor (v0.9, 6/12/2026: solo emojis se anotan sin escalar y mapa de stickers desde la Config; v0.8, 29/11/2026: hora del voto en ms con senderTimestampMs, CV1; v0.7, 28/11/2026, noche: pausa del grupo, pausa.P1–P2 = a: HUMANO pide pausa y un texto escrito a mano desde el teléfono de Sintonía es candidato a pausa; v0.6, 28/11: lee el pid que pone el relay (relay.D1), solo con cfg.relay_pid; v0.5: votos de la encuesta nativa, también en encuestas que manda Sintonía; v0.4: la bienvenida solo sale cuando entra el número)
// Clasifica lo que Evolution API manda al webhook de n8n y devuelve SOLO lo mínimo.
// Se pega completo en el nodo Code «Clasificar» de E15-00 y se prueba con `node n8n/motor/prueba-entrada.js`.
// No devuelve el texto, el nombre (pushName) ni la apikey que Evolution incluye en el cuerpo.
// Las reglas de texto copian E15-01 (voto mínimo); la lista sensible suma salud, ubicación y emergencia.
// Lo que no está decidido por el equipo va en `cfg` y se marca «por decidir».
const ENTRADA = (() => {
  const SENSIBLE = /\b(emergencia|urgente|accidente|hospital|ambulancia|policia|peligro|socorro|ayuda|enfermo|enferma|dolor|me siento mal|salud|ubicacion|donde estoy|123)\b/;
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  function interpretarTexto(t) {
    const n = norm(t);
    let m;
    // v0.9 (6/12, migración 51): un mensaje de solo emojis (👍, 😂) no es un pedido: se anota y no se escala, como haría el mago
    if (!n) return String(t || '').trim() ? { accion: 'registrar', motivo: 'solo_emoji' } : { accion: 'escalar', motivo: 'vacio' };
    if (SENSIBLE.test(n)) return { accion: 'escalar', motivo: 'sensible' };
    if (/^humano$/.test(n)) return { accion: 'escalar', motivo: 'pidio_humano', pausa: 'humano' };   // v0.7 · pausa.P1 = (a)
    if ((m = n.match(/^(?:opcion |la |el |voto |voto por la |voy con la )?([123])$/))) return { accion: 'voto', opcion: Number(m[1]) - 1, veto: false };
    if (/^todas$/.test(n)) return { accion: 'voto', opcion: -1, veto: false };
    if (/^ninguna$/.test(n)) return { accion: 'voto', opcion: -1, veto: true };
    if (/^me apunto$/.test(n)) return { accion: 'evento', evento: 'me_apunto' };
    if (/^no puedo$/.test(n)) return { accion: 'evento', evento: 'no_puedo' };
    if (/^llegue$/.test(n)) return { accion: 'evento', evento: 'checkpoint_llegada' };
    if (/^(ya en casa|llegue a casa)$/.test(n)) return { accion: 'evento', evento: 'llego_casa' };
    if (/^salir$/.test(n)) return { accion: 'evento', evento: 'salir', aviso_equipo: true };
    return { accion: 'escalar', motivo: 'no_entendido' };   // aquí entraría la IA con salida cerrada (por decidir, d4)
  }

  // Forma del mensaje sin contenido: llaves y tipos. Sirve para la sonda V1 (qué trae un voto de encuesta).
  function forma(o, prof = 0) {
    if (prof > 6) return '…';
    if (Array.isArray(o)) return o.length ? [forma(o[0], prof + 1)] : [];
    if (o && typeof o === 'object') {
      const r = {};
      for (const k of Object.keys(o).sort()) {
        if (/^(apikey|pushName|jpegThumbnail|profilePicUrl)$/i.test(k)) { r[k] = '(omitido)'; continue; }
        r[k] = forma(o[k], prof + 1);
      }
      return r;
    }
    return typeof o;
  }

  function shaTexto(v) {   // fileSha256 llega como base64 o como objeto de bytes
    if (!v) return '';
    if (typeof v === 'string') return v;
    try { return Buffer.from(Object.values(v)).toString('base64'); } catch (e) { return ''; }
  }

  // v0.5 · votos de la encuesta nativa. Formas posibles (por verificar con la sonda, V1):
  //  a) Baileys `messages.update`: data.pollUpdates = [{ pollUpdateMessageKey, vote: { selectedOptions } }]
  //  b) Evolution: message.pollUpdateMessage.vote.selectedOptions (texto de la opción o huella sha256)
  //  c) agregado: [{ name, voters: [...] }] (getAggregateVotesInPollMessage) → solo conteos, nunca quién
  // selectedOptions puede traer el texto de la opción o su huella (bytes o base64). Las huellas se traducen con
  // cfg.opcionPorSha (sha base64 → texto), que arma n8n con las opciones que mandó; si no hay mapa, se devuelven tal cual.
  const ES_HUELLA = /^[A-Za-z0-9+/]{43}=$/;   // sha256 en base64
  function aTexto(x) {
    if (x == null) return '';
    if (typeof x === 'string') return x;
    if (typeof x === 'object' && typeof x.name === 'string') return x.name;
    try { return Buffer.from(x.data || Object.values(x)).toString('base64'); } catch (e) { return ''; }
  }
  // Seudónimo de quien vota: sha256(sal + autor), 12 caracteres. La sal vive solo en Config de n8n, nunca en el repo.
  // Sin sal no se calcula (queda vacío): así nunca se guarda una huella del número que se pueda revertir.
  function seudonimo(autor, sal) {
    if (!autor || !sal) return '';
    try { return require('crypto').createHash('sha256').update(String(sal) + '|' + String(autor).split('@')[0].split(':')[0]).digest('hex').slice(0, 12); }
    catch (e) { return ''; }
  }
  function votoEncuesta(d, cfg = {}) {
    const msg = d.message || {};
    const pu = msg.pollUpdateMessage || {};
    // id del mensaje de la encuesta (no es dato personal): amarra el voto con la encuesta que guardó SW · Enviar
    const encuesta_id = String((pu.pollCreationMessageKey && pu.pollCreationMessageKey.id) || (d.key && d.key.id) || d.keyId || '');
    // c) agregado: conteos por opción (Evolution 2.3.8 lo manda junto con el voto, en data.pollUpdates)
    const agg = [d.pollUpdates, d.votes, d.pollVotes].find(c => Array.isArray(c) && c.length && c[0] && Array.isArray(c[0].voters));
    const conteos = agg ? agg.map(o => ({ opcion: String(o.name || ''), n: o.voters.length })) : null;
    const n_votantes = agg ? new Set(agg.flatMap(o => o.voters.map(v => String(v && (v.id || v) || '')))).size : null;   // solo el número, nunca quién
    const extra = conteos ? { conteos, n_votantes } : {};
    // a) y b): la selección actual de quien votó (forma real 28/11: message.pollUpdateMessage.vote.selectedOptions, con el texto)
    const cands = [
      pu.vote,
      Array.isArray(d.pollUpdates) && d.pollUpdates.length && d.pollUpdates[d.pollUpdates.length - 1].vote,
      Array.isArray(d.pollUpdates) && d.pollUpdates.length && !agg && d.pollUpdates[d.pollUpdates.length - 1],
      d.vote, d.pollVote];
    for (const c of cands) {
      const sel = c && (c.selectedOptions || c.selectedOptionNames);
      if (!Array.isArray(sel)) continue;
      const crudo = sel.map(aTexto).filter(Boolean);
      const mapa = cfg.opcionPorSha || {};
      const opciones = crudo.map(o => (ES_HUELLA.test(o) && mapa[o]) || o);
      const sin_traducir = opciones.filter(o => ES_HUELLA.test(o)).length;
      return Object.assign({ descifrado: true, agregado: false, encuesta_id, n_opciones: opciones.length, opciones, sin_traducir }, extra);
    }
    if (conteos) return Object.assign({ descifrado: true, agregado: true, encuesta_id }, extra);
    return { descifrado: false, encuesta_id };
  }

  // Código del grupo de la consola (g_ + 10 hex) en la descripción del grupo de WhatsApp. Solo se toma el código, nunca la descripción.
  function codigoGrupo(desc) { const m = String(desc || '').match(/\bg_[0-9a-f]{10}\b/i); return m ? m[0].toLowerCase() : ''; }

  const PREFIJOS_MOTOR = ['🧪 Prueba · ', '⚠️ Sintonía E1.5'];   // eco de E15-00 y SW · Avisar revisor (no pasan por SW · Enviar)

  // v0.8 (CV1, 29/11): messageTimestamp viene en segundos y dos cambios de voto del mismo segundo, o que llegan en desorden,
  // no se pueden ordenar (n = 1, grupo del equipo: dos filas con 1 s de diferencia llegaron al revés). El voto trae
  // senderTimestampMs (Long de protobuf { high, low }, número o texto): con él se ordena al milisegundo.
  function msDe(v) {
    if (v == null || v === '') return NaN;
    if (typeof v === 'object') { const hi = Number(v.high) || 0, lo = Number(v.low) || 0; return hi * 4294967296 + (lo >>> 0); }
    return Number(v);
  }
  function horaDe(d) {
    const pu = (d.message || {}).pollUpdateMessage || {};
    const ms = msDe(pu.senderTimestampMs);
    if (isFinite(ms) && ms > 1e12) return new Date(ms).toISOString();
    return d.messageTimestamp ? new Date(Number(d.messageTimestamp) * 1000).toISOString() : '';
  }

  function clasificar(body, cfg = {}) {
    const grupos = (cfg.grupos || []).map(String);
    const b = body && body.body && !body.event ? body.body : (body || {});   // acepta el item del Webhook o el cuerpo
    const d = b.data || {};
    const key = d.key || {};
    const base = {
      v: 1,
      evento_evolution: String(b.event || ''),
      id_mensaje: String(key.id || d.keyId || d.messageId || ''),
      grupo: String(key.remoteJid || d.remoteJid || ''),
      autor: String(key.participant || d.participant || ''),   // solo en memoria, para resolver el pid; nunca se guarda
      hora: horaDe(d),   // v0.8: en un voto, la del voto en ms (senderTimestampMs); si no, messageTimestamp (segundos)
      tipo_whatsapp: String(d.messageType || ''),
      // v0.6 · relay.D1 = C: el relay resuelve el pid y n8n no ve números. Solo se cree si Config lo dice (relay_pid = true),
      // porque sin el secreto de entrada (relay.R1) cualquiera podría mandar un `sintonia.pid` inventado
      pid: cfg.relay_pid && b.sintonia && /^p_[\w-]+$/.test(String(b.sintonia.pid || '')) ? String(b.sintonia.pid) : '',
    };
    const fin = (r) => Object.assign(base, r, cfg.sonda ? { forma: forma(b) } : {});

    const ev = base.evento_evolution.toLowerCase().replace('_', '.');
    const evg = base.evento_evolution.toLowerCase().replace(/[-_]/g, '.');
    if (/^group\.participants\.update$|^groups\.(update|upsert)$/.test(evg)) {   // el número entró a un grupo o cambió su descripción
      const g = (Array.isArray(b.data) ? b.data[0] : b.data) || {};
      base.grupo = String(g.id || g.groupJid || '');
      if (!base.grupo.endsWith('@g.us')) return fin({ accion: 'ignorar', motivo: 'grupo_sin_id' });
      if (!grupos.includes(base.grupo)) return fin({ accion: 'ignorar', motivo: 'grupo_no_permitido' });
      if (/participants/.test(evg)) {   // v0.4: solo cuenta que el NÚMERO de Sintonía entre. Sacar, promover o degradar a alguien no es bienvenida
        const accionG = String(g.action || '').toLowerCase();
        if (accionG !== 'add') return fin({ accion: 'registrar', tipo: 'participantes', motivo: accionG || 'sin_accion' });
        const dig = (x) => String(x || '').split('@')[0].split(':')[0].replace(/\D/g, '');
        const propio = dig(b.sender);   // Evolution manda en `sender` el número de la instancia
        // Evolution 2.3.8 (forma vista el 28/11): participants [{ id (LID), admin }] y participantsData [{ jid: { id }, phoneNumber }]
        const lista = [].concat(Array.isArray(g.participants) ? g.participants : [], Array.isArray(g.participantsData) ? g.participantsData : []);
        const entraron = lista.map(x => typeof x === 'string' ? [x]
          : [x && x.id, x && x.phoneNumber, x && x.jid && (typeof x.jid === 'string' ? x.jid : x.jid.id), x && x.jid && x.jid.phoneNumber])
          .flat().map(dig).filter(Boolean);
        if (propio && !entraron.includes(propio)) return fin({ accion: 'registrar', tipo: 'participantes', motivo: 'add_otro' });
      }
      return fin({ accion: 'grupo', tipo: /participants/.test(evg) ? 'participantes' : /upsert/.test(evg) ? 'grupo_nuevo' : 'grupo_cambio',
        motivo: String(g.action || ''), codigo_grupo: codigoGrupo(g.desc || g.description || '') });
    }
    if (!/^messages\.(upsert|update)$/.test(ev)) return fin({ accion: 'ignorar', motivo: 'evento_no_mensaje' });
    const msg = d.message || {};
    const tipo = base.tipo_whatsapp || Object.keys(msg)[0] || '';
    const esVoto = /poll(Update|Vote)/i.test(tipo) || d.pollUpdates || msg.pollUpdateMessage || d.votes || d.pollVote;
    // v0.5: un voto en una encuesta que mandó Sintonía llega amarrado al mensaje original (fromMe), así que se mira antes del filtro «propio»
    if ((key.fromMe || d.fromMe === true) && !(esVoto && ev === 'messages.update')) {
      // v0.7 · pausa.P2 = (a): un texto que sale del teléfono de Sintonía puede ser de una persona del equipo. E15-00 espera 10 s y,
      // si su id no está en e15_enviados (lo anota SW · Enviar), pausa el grupo. El eco de prueba y los avisos salen directo
      // por Evolution con un prefijo fijo: esos son del motor. El texto nunca sale de aquí.
      const textoP = msg.conversation || (msg.extendedTextMessage && msg.extendedTextMessage.text) || '';
      if (ev === 'messages.upsert' && textoP && !esVoto && base.grupo.endsWith('@g.us') && grupos.includes(base.grupo)
          && !PREFIJOS_MOTOR.some((p) => textoP.startsWith(p))) {
        return fin({ accion: 'propio', tipo: 'texto', motivo: 'propio_humano_candidato', pausa: 'propio' });
      }
      return fin({ accion: 'ignorar', motivo: 'propio' });
    }
    if (!base.grupo.endsWith('@g.us')) return fin({ accion: 'ignorar', motivo: 'no_es_grupo' });
    if (!grupos.includes(base.grupo)) return fin({ accion: 'ignorar', motivo: 'grupo_no_permitido' });

    if (esVoto) {
      const v = votoEncuesta(d, cfg);
      if (v.descifrado && !v.agregado) v.votante = seudonimo(base.autor, cfg.sal);   // para reemplazar el voto anterior de la misma persona
      return fin(v.descifrado ? { accion: 'voto_encuesta', tipo: 'voto', ...v } : { accion: 'escalar', tipo: 'voto', motivo: 'voto_sin_descifrar', encuesta_id: v.encuesta_id });
    }
    if (/pollCreation/i.test(tipo) || Object.keys(msg).some(k => /^pollCreationMessage/.test(k))) {
      return fin({ accion: 'registrar', tipo: 'encuesta', motivo: 'encuesta_de_participante' });   // alguien del grupo creó su propia encuesta: se anota, no se escala
    }
    if (ev === 'messages.update') return fin({ accion: 'ignorar', motivo: 'actualizacion' });
    if (/sticker/i.test(tipo)) {
      const sha = shaTexto(msg.stickerMessage && msg.stickerMessage.fileSha256);
      const conocido = (cfg.stickers || {})[sha];   // mapa sha → sticker de Sintonía (por llenar con la sonda)
      const regla = cfg.sticker_entrante || 'escalar';  // por decidir (equipo): 'escalar' | 'registrar'
      return fin({ accion: regla === 'registrar' ? 'registrar' : 'escalar', tipo: 'sticker', motivo: 'sticker', sticker: conocido || '', sticker_sha: sha });
    }
    if (/location/i.test(tipo)) return fin({ accion: 'escalar', tipo: 'ubicacion', motivo: 'sensible' });
    const texto = msg.conversation || (msg.extendedTextMessage && msg.extendedTextMessage.text) || '';
    if (/conversation|extendedText/i.test(tipo) || texto) return fin({ tipo: 'texto', ...interpretarTexto(texto) });
    return fin({ accion: 'escalar', tipo: 'otro', motivo: 'medio_no_soportado' });
  }

  // Respuesta de prueba (solo grupo del equipo, `eco` en Config): dice qué entendió el motor. En el piloto real no existe:
  // el mago de E1 no contesta cada voto. Una idea, máximo un emoji, sin nombres ni datos (voz de Sintonía).
  const EVENTOS = { me_apunto: 'te apuntas', no_puedo: 'no puedes ir', checkpoint_llegada: 'ya llegaste',
    llego_casa: 'ya estás en casa', salir: 'quieres salir del grupo; en el piloto, una persona del equipo te saca' };
  const ESCALAR = { pidio_humano: 'esto pasaría a una persona del equipo',
    sensible: 'esto es sensible y pasaría a una persona del equipo. Si es una emergencia, llamen al 123',
    no_entendido: 'no lo entendí, así que pasaría a una persona del equipo', vacio: 'llegó un mensaje vacío', solo_emoji: 'llegó solo un emoji y lo anoté',
    sticker: 'recibí un sticker y lo anoté', voto_sin_descifrar: 'llegó un voto de la encuesta, pero cifrado',
    medio_no_soportado: 'este tipo de mensaje no lo leo, así que pasaría a una persona del equipo' };
  function eco(r) {
    const p = '🧪 Prueba · ';
    if (!r || r.accion === 'ignorar' || r.accion === 'propio' || r.accion === 'grupo' || r.tipo === 'participantes') return '';
    if (r.accion === 'voto') return p + (r.veto ? 'entendí: ninguna opción te sirve.' : r.opcion === -1 ? 'entendí: te sirve cualquiera.' : 'entendí: voto por la opción ' + (r.opcion + 1) + '.');
    if (r.accion === 'voto_encuesta') return p + (r.agregado ? 'llegaron los votos de la encuesta.' : r.n_opciones ? 'llegó tu voto de la encuesta (' + r.n_opciones + (r.n_opciones === 1 ? ' opción' : ' opciones') + ').' : 'quitaste tu voto de la encuesta.');
    if (r.tipo === 'encuesta') return p + 'vi la encuesta y la anoté.';
    if (r.accion === 'evento') return p + 'entendí: ' + (EVENTOS[r.evento] || 'un evento') + '.';
    if (r.accion === 'registrar') return p + (ESCALAR[r.motivo] || 'lo anoté') + '.';
    return p + (ESCALAR[r.motivo] || 'esto pasaría a una persona del equipo') + '.';
  }

  // Aviso a la persona del equipo (SW · Avisar revisor): solo lo que necesita a alguien. Sin texto, nombre ni número:
  // quien lo recibe lo lee en el grupo. Los stickers, medios y votos cifrados no avisan (se revisan en la tabla).
  const AVISOS = { pidio_humano: 'alguien escribió HUMANO en el grupo de prueba. Entra al grupo y responde como persona del equipo',
    sensible: 'hay un mensaje sensible (salud, ubicación o emergencia) en el grupo de prueba. Revísalo ya',
    no_entendido: 'llegó un mensaje que no entendí en el grupo de prueba. Revísalo en el grupo' };
  function aviso(r) {
    if (!r) return '';
    if (r.accion === 'escalar' && AVISOS[r.motivo]) return AVISOS[r.motivo];
    if (r.aviso_equipo) return 'alguien escribió SALIR en el grupo de prueba';
    return '';
  }

  return { clasificar, interpretarTexto, forma, eco, aviso, codigoGrupo, votoEncuesta, seudonimo, horaDe };
})();
if (typeof module !== 'undefined') module.exports = ENTRADA;
