// Sintonía · E1.5 · rama de encuesta nativa en «SW · Enviar mensaje» (v0.1, 28/11/2026; aprobada por Néstor el 28/11).
// Un solo archivo con dos piezas, para que la copia del repo y el flujo publicado en n8n cambien igual:
//   1. validarEncuesta(entrada): la lógica del nodo Code «Validar encuesta» (se prueba con `node n8n/motor/prueba-encuesta.js`).
//   2. transformar(flujo, opts): agrega a un flujo exportado de SW · Enviar la entrada `encuesta`, el nodo de validación,
//      el envío por /message/sendPoll y el registro en la tabla `e15_encuestas`. Se puede correr en node o en la página de n8n.
// Entrada `encuesta` (opcional): JSON { q, ops, multi } — la misma forma que devuelven los snippets de la consola (poll).
// Si llegan `texto` y `encuesta`, sale primero el texto y después la encuesta (como /empate en la consola).
// Lo que no cumple las reglas de WhatsApp o de la voz no se envía: avisa a la persona del equipo con el motivo.
const ENCUESTA_ENVIAR = (() => {
  const CORCHETES = /[\[\]]|\{\{|\}\}/;
  function validarEncuesta(enc, sha) {
    if (enc == null || enc === '') return { es_encuesta: false, encuesta_valida: true, motivo_encuesta: '', poll: null, shas: '{}' };
    const mal = (m) => ({ es_encuesta: false, encuesta_valida: false, motivo_encuesta: m, poll: null, shas: '{}' });
    if (typeof enc === 'string') { try { enc = JSON.parse(enc); } catch (e) { return mal('encuesta_mal_formada'); } }
    if (!enc || typeof enc !== 'object') return mal('encuesta_mal_formada');
    const q = String(enc.q || enc.name || '').trim();
    const ops = (enc.ops || enc.values || []).map(o => String(o).trim()).filter(Boolean);
    if (!q) return mal('encuesta_sin_pregunta');
    if (ops.length < 2 || ops.length > 12) return mal('encuesta_' + ops.length + '_opciones');   // WhatsApp: de 2 a 12
    if (new Set(ops.map(o => o.toLowerCase())).size !== ops.length) return mal('encuesta_opciones_repetidas');
    if (q.length > 255 || ops.some(o => o.length > 100)) return mal('encuesta_muy_larga');
    if (CORCHETES.test([q].concat(ops).join(' '))) return mal('encuesta_con_corchetes');   // n8n.N3: nada sin completar al grupo
    const poll = { name: q, values: ops, selectableCount: enc.multi ? ops.length : 1 };
    const shas = {};   // huella sha256 (base64) → texto: así se traduce un voto que llega como huella
    if (sha) for (const o of ops) { try { shas[sha(o)] = o; } catch (e) { /* sin huellas: el voto se traduce después */ } }
    return { es_encuesta: true, encuesta_valida: true, motivo_encuesta: '', poll, shas: JSON.stringify(shas) };
  }

  // Código del nodo «Validar encuesta» tal como queda en n8n (usa la función de arriba, copiada en el nodo).
  const CODIGO_NODO = `// Generado desde n8n/motor/encuesta-enviar.js (v0.1). No editar a mano: se regenera.
const CORCHETES = /[\\[\\]]|\\{\\{|\\}\\}/;
${validarEncuesta.toString()}
let sha = null;
try { const c = require('crypto'); sha = (t) => c.createHash('sha256').update(t).digest('base64'); } catch (e) { sha = null; }
const e = $('Entrada').first().json;
return [{ json: Object.assign({}, $json, validarEncuesta(e.encuesta, sha)) }];`;

  function transformar(f, opts = {}) {
    const tablaId = opts.tablaEncuestasId || '';
    const N = (nombre) => f.nodes.find(n => n.name === nombre);
    if (N('Validar encuesta')) throw new Error('El flujo ya tiene la rama de encuesta');
    const entrada = N('Entrada'), envio = N('Enviar al grupo (Evolution)'), hayIf = N('¿Hay grupo y texto?'), prep = N('Preparar envío');
    if (!entrada || !envio || !hayIf || !prep) throw new Error('No es SW · Enviar mensaje');
    // 1 · entrada nueva
    entrada.parameters.workflowInputs.values.push({ name: 'encuesta', type: 'string' });
    // 2 · condiciones: texto O encuesta, y sin corchetes en ninguno
    const c = hayIf.parameters.conditions.conditions;
    c.find(x => x.id === 'd2').leftValue = "={{ $json.tiene_texto === true || $json.es_encuesta === true }}";
    c.find(x => x.id === 'd3').leftValue = "={{ !/[\\[\\]]|\\{\\{|\\}\\}/.test(String($('Entrada').first().json.texto || '')) && $json.encuesta_valida !== false }}";
    const avisoSin = N('Avisar: sin grupo o texto');
    avisoSin.parameters.workflowInputs.value.motivo = "={{ 'No hay grupo de WhatsApp, no hay texto ni encuesta, o el texto o la encuesta no se pueden enviar (' + ($json.motivo_encuesta || 'corchetes o vacío') + '), en el paso ' + ($('Entrada').first().json.paso || 'sin nombre') }}";
    hayIf.name = '¿Hay grupo y mensaje?';
    // 3 · nodos nuevos
    const [x, y] = envio.position;
    const cred = envio.credentials;
    const nuevos = [
      { name: 'Validar encuesta', type: 'n8n-nodes-base.code', typeVersion: 2, position: [prep.position[0] + 110, prep.position[1] - 120],
        parameters: { jsCode: CODIGO_NODO } },
      { name: '¿Hay texto?', type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [x - 110, y + 0],
        parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
          conditions: [{ id: 't1', leftValue: '={{ $json.tiene_texto }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} } },
      { name: '¿Es encuesta?', type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [x + 180, y - 160],
        parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
          conditions: [{ id: 'q1', leftValue: "={{ $('Validar encuesta').first().json.es_encuesta }}", rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} } },
      { name: 'Enviar encuesta (Evolution)', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [x + 400, y - 260],
        onError: 'continueErrorOutput', credentials: cred,
        parameters: { method: 'POST', url: "={{ $('Config').first().json.evolution_url }}/message/sendPoll/{{ $('Config').first().json.instancia }}",
          authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, contentType: 'json', specifyBody: 'json',
          jsonBody: "={{ JSON.stringify(Object.assign({ number: $('Preparar envío').first().json.grupo }, $('Validar encuesta').first().json.poll)) }}",
          options: { redirect: { redirect: { followRedirects: true } } } } },
      { name: 'Guardar encuesta', type: 'n8n-nodes-base.dataTable', typeVersion: 1.1, position: [x + 620, y - 260], onError: 'continueRegularOutput',
        parameters: { resource: 'row', operation: 'insert',
          dataTableId: { __rl: true, mode: tablaId ? 'id' : 'list', value: tablaId, cachedResultName: 'e15_encuestas' },
          columns: { mappingMode: 'defineBelow', value: {
            encuesta_id: "={{ $('Enviar encuesta (Evolution)').first().json.key.id }}",
            plan_id: "={{ $('Entrada').first().json.plan_id || '' }}",
            grupo_wa: "={{ $('Preparar envío').first().json.grupo }}",
            paso: "={{ $('Entrada').first().json.paso || '' }}",
            pregunta: "={{ $('Validar encuesta').first().json.poll.name }}",
            opciones: "={{ JSON.stringify($('Validar encuesta').first().json.poll.values) }}",
            shas: "={{ $('Validar encuesta').first().json.shas }}",
            multi: "={{ $('Validar encuesta').first().json.poll.selectableCount > 1 ? 'si' : '' }}",
            t_envio: '={{ $now.toISO() }}' }, matchingColumns: [], schema: [] }, options: {} } },
    ];
    for (const n of nuevos) { n.id = n.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : require('crypto').randomUUID()); f.nodes.push(n); }
    // 4 · conexiones
    const K = f.connections, to = (n) => ({ node: n, type: 'main', index: 0 });
    K['Preparar envío'].main[0] = [to('Validar encuesta')];
    K['Validar encuesta'] = { main: [[to('¿Envíos activos?')]] };
    K['¿Envíos activos?'].main[0] = [to('¿Hay grupo y mensaje?')];
    K['¿Hay grupo y mensaje?'] = K['¿Hay grupo y texto?']; delete K['¿Hay grupo y texto?'];
    K['¿Hay grupo y mensaje?'].main[0] = [to('¿Hay texto?')];
    K['¿Hay texto?'] = { main: [[to('Enviar al grupo (Evolution)')], [to('¿Es encuesta?')]] };
    K['Enviar al grupo (Evolution)'].main[0] = [to('¿Es encuesta?')];
    K['¿Es encuesta?'] = { main: [[to('Enviar encuesta (Evolution)')], [to('¿Registrar evento?')]] };
    K['Enviar encuesta (Evolution)'] = { main: [[to('Guardar encuesta')], [to('Avisar: envío fallido')]] };
    K['Guardar encuesta'] = { main: [[to('¿Registrar evento?')]] };
    const nota = N('Nota');
    if (nota) nota.parameters.content = nota.parameters.content.replace('**Entrada:** paso, texto,', '**Entrada:** paso, texto, encuesta (opcional, JSON {q, ops, multi}),')
      .replace('1. Envía el texto final al grupo vía Evolution API.', '1. Envía el texto final al grupo vía Evolution API y, si hay encuesta, la encuesta nativa (`sendPoll`), que queda en `e15_encuestas` con sus huellas.');
    return f;
  }
  return { validarEncuesta, transformar, CODIGO_NODO };
})();
if (typeof module !== 'undefined') module.exports = ENCUESTA_ENVIAR;
