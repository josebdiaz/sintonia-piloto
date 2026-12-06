#!/usr/bin/env python3
"""Genera n8n/E15-00-entrada.json desde n8n/motor/entrada.js. Se genera, no se edita a mano.

Uso: python3 n8n/motor/construir.py
El flujo trae marcadores (PEGAR_…) en vez de grupos, URLs o claves: se llenan en n8n, nunca en el repo.
"""
import json, pathlib, uuid
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
js = (raiz / 'entrada.js').read_text(encoding='utf-8').replace("if (typeof module !== 'undefined') module.exports = ENTRADA;\n", '')
js_sen = (raiz / 'senales.js').read_text(encoding='utf-8').replace("if (typeof module !== 'undefined') module.exports = SENALES;\n", '')   # contexto temporal
js_int = (raiz / 'interprete.js').read_text(encoding='utf-8').replace("if (typeof module !== 'undefined') module.exports = INTERPRETE;\n", '')   # A8 · ag.F3
js_ev = (raiz / 'evento-backend.js').read_text(encoding='utf-8').replace("if (typeof module !== 'undefined') module.exports = EVENTO_BACKEND;\n", '')
# Backend y credencial del motor: los mismos de W1 (construir-w1.py). La clave vive solo en n8n.
BACKEND = "https://script.google.com/macros/s/AKfycbwbh_qzXHXpeY5Z3LiTsoH855lDFE3Ezd45PFQqyKRjEFQaRkydhHFto_-OSae_U9Mf/exec"
CRED_MOTOR = {"httpCustomAuth": {"id": "Ejk44b6kRLGGSchK", "name": "Sintonia MOTOR_KEY (body)"}}
T_PLANES = "Y4jUSn8qX988jY2A"
ERRORES = "ZtjMHX8opJzakkm0"   # SW · Errores del motor
pie = """
// ── Uso en n8n ──
const c = $('Config').first().json;
const cfg = {
  // grp (29/11, PLAN-grupos §8.4): con grupos_motor = true, también los grupos que creó el motor (e15_grupos, origen = motor)
  grupos: String(c.grupos_permitidos || '').split(',').map(s => s.trim()).filter(Boolean).concat(String(c.grupos_motor) === 'true'
    ? $('Grupos del motor').all().map(i => i.json || {}).filter(f => f.origen === 'motor' && /^\d{10,30}@g\.us$/.test(String(f.grupo_wa || ''))).map(f => String(f.grupo_wa)) : []),
  sonda: String(c.sonda) === 'true',
  sticker_entrante: c.sticker_entrante,
  stickers: (() => { try { return JSON.parse(String(c.stickers || '{}')); } catch (e) { return {}; } })(),   // v0.9: mapa sha → sticker de Sintonía
  sal: String(c.sal_votante || '').startsWith('PEGAR_') ? '' : String(c.sal_votante || ''),   // v0.5: seudónimo de quien vota
  relay_pid: String(c.relay_pid) === 'true',   // v0.6: creer el pid del relay (relay.D1); en true solo con el relay y su secreto (R1) en marcha
};
const eco = String(c.eco) === 'true';   // respuesta de prueba en el grupo del equipo; en el piloto real va en false
return $('Evolution (entrada)').all().map(i => {
  const r = ENTRADA.clasificar(i.json, cfg);
  const b = i.json && i.json.body && !i.json.event ? i.json.body : (i.json || {});   // Evolution trae su URL e instancia en el cuerpo
  return { json: Object.assign(r, { veto: r.veto === true, eco_texto: eco ? ENTRADA.eco(r) : '', aviso: ENTRADA.aviso(r),
    evo_url: String(b.server_url || '').replace(/\/$/, ''), evo_instancia: String(b.instance || '') }) };
});
"""
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, 'sintonia/e15-00/' + n))

nodos = [
  {"id": nid('wh'), "name": "Evolution (entrada)", "type": "n8n-nodes-base.webhook", "typeVersion": 2, "position": [0, 200],
   "webhookId": nid('webhook'),
   "parameters": {"httpMethod": "POST", "path": "sintonia-e15-entrada", "authentication": "headerAuth",
                  "responseMode": "onReceived", "options": {}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia Evolution webhook (header)"}}},
  {"id": nid('cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 200],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": "c1", "name": "grupos_permitidos", "value": "PEGAR_JID_DEL_GRUPO_DE_PRUEBA", "type": "string"},
     {"id": "c2", "name": "sonda", "value": "true", "type": "string"},
     {"id": "c3", "name": "sticker_entrante", "value": "escalar", "type": "string"},
     {"id": "c4", "name": "eco", "value": "false", "type": "string"},   # 4/12 (dec. José): sin ecos «Prueba · …» en los grupos
     {"id": "c5", "name": "sal_votante", "value": "PEGAR_SAL_EN_N8N", "type": "string"},
     {"id": "c6", "name": "backend_eventos", "value": "false", "type": "string"},
     {"id": "c7", "name": "relay_pid", "value": "false", "type": "string"},
     {"id": "c7b", "name": "backend_url", "value": BACKEND, "type": "string"},   # id propio (antes repetía c7 con relay_pid)
     {"id": "c8", "name": "pausa_grupo", "value": "false", "type": "string"},
     {"id": "c9", "name": "interprete", "value": "false", "type": "string"},
     {"id": "c10", "name": "grupos_motor", "value": "false", "type": "string"},
     {"id": "c13", "name": "stickers", "value": "{\"yhDsLay6jdyN6cIIFreDIh+kYykJ/8CqFjXjd8KLpdg=\": \"hay_que_vernos\"}", "type": "string"},   # 6/12: huella del sticker «Hay que vernos, y esta vez sí» (prueba 5.7)
     {"id": "c11", "name": "senales", "value": "false", "type": "string"}]}, "options": {}},
   "notes": "pausa_grupo = true (v0.7, PAUSA-grupo.md): HUMANO y un texto escrito a mano desde el teléfono de Sintonía pausan el grupo. Encender solo con SW · Pausa del grupo importado y las columnas de §4."},
  {"id": nid('gm'), "name": "Grupos del motor", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [330, 380],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_grupos"}, "returnAll": True},
   "executeOnce": True, "alwaysOutputData": True, "onError": "continueRegularOutput",
   "notes": "grp (29/11): los grupos que creó el motor entran solos (grupos_motor = true). El filtro del relay ya los deja pasar solo después de confirmar la fila."},
  {"id": nid('code'), "name": "Clasificar (entrada.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [440, 200],
   "parameters": {"jsCode": js + pie}},
  {"id": nid('if'), "name": "¿Se atiende?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [660, 200],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "a1", "leftValue": "={{ !['ignorar', 'propio'].includes($json.accion) }}", "rightValue": True,
                     "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}},   # v0.7: lo propio no se registra ni responde
  {"id": nid('dt'), "name": "Registrar en e15_entrada", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [880, 180],
   "parameters": {"resource": "row", "operation": "insert",
     "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_entrada"},
     "columns": {"mappingMode": "defineBelow", "value": {
        "hora": "={{ $json.hora }}", "id_mensaje": "={{ $json.id_mensaje }}", "accion": "={{ $json.accion }}",
        "tipo": "={{ $json.tipo || '' }}", "motivo": "={{ $json.motivo || '' }}", "evento": "={{ $json.evento || '' }}",
        "opcion": "={{ $json.opcion ?? '' }}", "sticker": "={{ $json.sticker || '' }}", "sticker_sha": "={{ $json.sticker_sha || '' }}",
        "tipo_whatsapp": "={{ $json.tipo_whatsapp }}", "forma": "={{ $json.forma ? JSON.stringify($json.forma) : '' }}",
        "veto": "={{ $json.veto ? 'si' : '' }}",
        "encuesta_id": "={{ $json.encuesta_id || '' }}", "votante": "={{ $json.votante || '' }}",
        "opciones": "={{ $json.opciones ? JSON.stringify($json.opciones) : '' }}",
        "conteos": "={{ $json.conteos ? JSON.stringify($json.conteos) : '' }}", "n_votantes": "={{ $json.n_votantes ?? '' }}"},
       "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput"},
  {"id": nid('eco_if'), "name": "¿Responder (prueba)?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [880, 380],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "e1", "leftValue": "={{ $json.eco_texto }}", "rightValue": "", "operator": {"type": "string", "operation": "notEmpty", "singleValue": True}},
                    {"id": "e2", "leftValue": "={{ $json.evo_url }}", "rightValue": "", "operator": {"type": "string", "operation": "notEmpty", "singleValue": True}}],
     "combinator": "and"}, "options": {}}},
  {"id": nid('eco_http'), "name": "Responder en el grupo (prueba)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [1100, 380],
   "parameters": {"method": "POST", "url": "={{ $json.evo_url }}/message/sendText/{{ $json.evo_instancia }}",
     "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth", "sendBody": True, "contentType": "json",
     "specifyBody": "json", "jsonBody": "={{ JSON.stringify({ number: $json.grupo, text: $json.eco_texto }) }}", "options": {}},
   "credentials": {"httpHeaderAuth": {"name": "Evolution API · Hostinger"}},
   "onError": "continueRegularOutput"},
  {"id": nid('av_if'), "name": "¿Avisar a una persona?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [880, 580],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "a1", "leftValue": "={{ $json.aviso }}", "rightValue": "", "operator": {"type": "string", "operation": "notEmpty", "singleValue": True}}],
     "combinator": "and"}, "options": {}}},
  {"id": nid('av_sw'), "name": "Avisar a una persona", "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": [1100, 580],
   "parameters": {"source": "database", "workflowId": {"__rl": True, "mode": "id", "value": "vH5Q2DxwhLl7rP4p", "cachedResultName": "SW · Avisar revisor"},
     "workflowInputs": {"mappingMode": "defineBelow", "value": {"plan_id": "", "motivo": "={{ $json.aviso }}", "codigo": "={{ $json.motivo || $json.evento || '' }}",
       "evo_url": "={{ $json.evo_url }}", "evo_instancia": "={{ $json.evo_instancia }}",
       "destino": "", "grupo_wa": "={{ $json.grupo }}"}, "matchingColumns": [], "schema": [   # grupo_wa (hallazgo D, 4/12): el escalamiento toma el plan del grupo · desde PdC-0 el aviso va a revisor_wa, el teléfono de quien atiende, y no al grupo (dec. equipo 4/12, decisión 2; antes, en pruebas, iba al grupo, 27/11)
       {"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in ("plan_id", "motivo", "codigo", "evo_url", "evo_instancia", "destino", "grupo_wa")]},
     "options": {"waitForSubWorkflow": False}},
   "onError": "continueRegularOutput"},
  {"id": nid('g_if'), "name": "¿Cambio de grupo?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [880, 780],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "g1", "leftValue": "={{ $json.accion }}", "rightValue": "grupo", "operator": {"type": "string", "operation": "equals"}}],
     "combinator": "and"}, "options": {}}},
  {"id": nid('g_http'), "name": "Leer grupo (Evolution)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [1100, 780],
   "parameters": {"method": "GET", "url": "={{ $json.evo_url }}/group/findGroupInfos/{{ $json.evo_instancia }}",
     "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth", "sendQuery": True,
     "queryParameters": {"parameters": [{"name": "groupJid", "value": "={{ $json.grupo }}"}]}, "options": {}},
   "credentials": {"httpHeaderAuth": {"name": "Evolution API · Hostinger"}},
   "onError": "continueRegularOutput"},
  {"id": nid('g_cod'), "name": "Código del grupo", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1320, 780],
   "parameters": {"jsCode": "// Toma solo el código g_ + 10 hex de la descripción del grupo; la descripción no sigue en el flujo.\n"
     "const prev = $('Clasificar (entrada.js)').first().json;\n"
     "const r = $input.first().json || {};\n"
     "const desc = String(r.desc || r.description || (r.data && r.data.desc) || '');\n"
     "const m = desc.match(/\\bg_[0-9a-f]{10}\\b/i);\n"
     "const codigo = prev.codigo_grupo || (m ? m[0].toLowerCase() : '');\n"
     "if (!codigo) return [];\n"
     "return [{ json: { grupo_wa: prev.grupo, grupo_id: codigo, evo_url: prev.evo_url, evo_instancia: prev.evo_instancia } }];\n"}},
  {"id": nid('g_nuevo'), "name": "¿Grupo sin bienvenida?", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1540, 780],
   "parameters": {"resource": "row", "operation": "rowNotExists",
     "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_grupos"},
     "matchType": "allConditions", "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $json.grupo_wa }}"}]}}},
  {"id": nid('g_ins'), "name": "Guardar grupo", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1760, 780],
   "parameters": {"resource": "row", "operation": "insert",
     "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_grupos"},
     "columns": {"mappingMode": "defineBelow", "value": {"grupo_wa": "={{ $json.grupo_wa }}", "grupo_id": "={{ $json.grupo_id }}", "t_bienvenida": "={{ $now.toISO() }}"},
       "matchingColumns": [], "schema": []}, "options": {}}},
  {"id": nid('g_w0'), "name": "Bienvenida (W0)", "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": [1980, 780],
   "parameters": {"source": "database", "workflowId": {"__rl": True, "mode": "id", "value": "Mzl5uLOb1wDqcijQ", "cachedResultName": "W0 · Ingreso"},
     "workflowInputs": {"mappingMode": "defineBelow", "value": {k: "={{ $('Código del grupo').first().json." + k + " }}" for k in ("grupo_id", "grupo_wa", "evo_url", "evo_instancia")},
       "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in ("grupo_id", "grupo_wa", "evo_url", "evo_instancia")]},
     "options": {"waitForSubWorkflow": False}},
   "onError": "continueRegularOutput"},
  # v0.6 (28/11): «me apunto», «no puedo», «llegué» y «ya en casa» → `evento` del backend (pendiente 48, PRUEBA-E2E §1.2).
  # Apagado por defecto (backend_eventos = false): publicar este flujo no cambia nada hasta encenderlo en Config.
  {"id": nid('be_if'), "name": "¿Evento al backend?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [880, 980],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "b1", "leftValue": "={{ $json.accion === 'evento' && String($('Config').first().json.backend_eventos) === 'true' }}", "rightValue": True,
                     "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}},
  {"id": nid('be_planes'), "name": "Planes del grupo", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1100, 980],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
     "matchType": "allConditions", "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $json.grupo }}"}]},
     "returnAll": True}, "alwaysOutputData": True, "onError": "continueRegularOutput"},
  {"id": nid('be_code'), "name": "Armar evento (evento-backend.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1320, 980],
   "parameters": {"jsCode": js + js_ev + """
// ── Uso en n8n ── un mensaje por ejecución (webhook de Evolution)
const r = $('¿Evento al backend?').first().json;
const c = $('Config').first().json;
const sal = String(c.sal_votante || '').startsWith('PEGAR_') ? '' : String(c.sal_votante || '');
const filas = $input.all().map(i => i.json).filter(f => f && f.plan_id);
const a = EVENTO_BACKEND.armar(r, filas, ENTRADA.seudonimo(r.autor, sal));   // el número de quien escribe no sale de este nodo
return [{ json: a }];
"""}},
  {"id": nid('be_si'), "name": "¿Hay plan vivo?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [1540, 980],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "b2", "leftValue": "={{ $json.enviar }}", "rightValue": True,
                     "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}},
  {"id": nid('be_http'), "name": "evento (backend)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [1760, 960],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType",
     "genericAuthType": "httpCustomAuth", "sendBody": True, "contentType": "json", "specifyBody": "json",
     "jsonBody": "={{ JSON.stringify($json.cuerpo) }}",
     "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
   "credentials": CRED_MOTOR, "onError": "continueRegularOutput", "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 3000,
   "notes": "req_id fijo por plan y mensaje (n8n.N20): un reintento no duplica el evento."},
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -160],
   "parameters": {"width": 900, "height": 300, "content":
     "## E15-00 · Entrada (modo prueba)\n"
     "Evolution → clasifica → registra **sin texto, nombre ni número** en la Data Table `e15_entrada`.\n\n"
     "1. Credencial *Header Auth* «Sintonia Evolution webhook (header)» (la misma del ping).\n"
     "2. En **Config** pega el JID del grupo de prueba (aquí, nunca en el repo).\n"
     "3. `sonda = true` guarda la *forma* del mensaje (llaves y tipos, sin valores): sirve para V1 y para el sha de los stickers.\n"
     "4. Con `eco = true` (solo el grupo del equipo) responde qué entendió, marcado «🧪 Prueba». En el piloto real va en false.\n\n"
     "5. Con `backend_eventos = true`, «me apunto», «no puedo», «llegué» y «ya en casa» van a `evento` del backend en el plan vivo del grupo (`e15_planes`), con `req_id`; con pid solo si `relay_pid = true` y el relay lo puso (relay.D1, `n8n/relay/pid.mjs`).\n\n"
     "6. Con `pausa_grupo = true` (v0.7): HUMANO y un texto escrito a mano desde el teléfono de Sintonía (id que no está en `e15_enviados`) pausan el grupo vía «SW · Pausa del grupo» (`n8n/PAUSA-grupo.md`).\n\n"
     "Se genera con `python3 n8n/motor/construir.py`; la lógica vive en `n8n/motor/entrada.js` y `n8n/motor/evento-backend.js`."}},
]
# v0.7 (28/11, noche) · pausa del grupo (n8n/PAUSA-grupo.md, pausa.P1–P2 = a). Apagado por defecto (pausa_grupo = false).
nodos += [
  {"id": nid('pz_h'), "name": "¿Pausa por HUMANO?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [880, 1180],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "p1", "leftValue": "={{ $json.pausa === 'humano' && String($('Config').first().json.pausa_grupo) === 'true' }}", "rightValue": True,
                     "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}},
  {"id": nid('pz_p'), "name": "¿Mensaje propio?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [660, 1380],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "p2", "leftValue": "={{ $json.accion === 'propio' && String($('Config').first().json.pausa_grupo) === 'true' }}", "rightValue": True,
                     "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}},
  {"id": nid('pz_w'), "name": "Esperar 10 s", "type": "n8n-nodes-base.wait", "typeVersion": 1.1, "position": [880, 1380], "webhookId": nid('pz_w_hook'),
   "parameters": {"resume": "timeInterval", "amount": 10, "unit": "seconds"},
   "notes": "El eco del webhook puede llegar antes de que SW · Enviar anote el id en e15_enviados [Por verificar con WhatsApp real]."},
  {"id": nid('pz_q'), "name": "¿Lo escribió una persona?", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1100, 1380],
   "parameters": {"resource": "row", "operation": "rowNotExists",
     "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_enviados"},
     "matchType": "allConditions", "filters": {"conditions": [{"keyName": "id_mensaje", "condition": "eq", "keyValue": "={{ $json.id_mensaje || '__sin_id__' }}"}]}}},
  # relay.D4 (29/11): con la salida por el relay, el id llega por SW · Entregado después de que Evolution responde. Segunda mirada antes de pausar.
  {"id": nid('pz_w2'), "name": "Esperar 10 s más", "type": "n8n-nodes-base.wait", "typeVersion": 1.1, "position": [1320, 1380], "webhookId": nid('pz_w2_hook'),
   "parameters": {"resume": "timeInterval", "amount": 10, "unit": "seconds"},
   "notes": "relay.D4: el aviso de entrega del relay puede llegar después del eco. Segunda mirada a e15_enviados antes de pausar."},
  {"id": nid('pz_q2'), "name": "¿Sigue sin anotar?", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1540, 1380],
   "parameters": {"resource": "row", "operation": "rowNotExists",
     "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_enviados"},
     "matchType": "allConditions", "filters": {"conditions": [{"keyName": "id_mensaje", "condition": "eq", "keyValue": "={{ $('Esperar 10 s').item.json.id_mensaje || '__sin_id__' }}"}]}}},
]
for _n, (_k, _pos) in {"Pausar (HUMANO)": ("humano", [1100, 1180]), "Pausar (mensaje propio)": ("propio", [1760, 1380])}.items():
  nodos.append({"id": nid('pz_' + _k), "name": _n, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": _pos,
   "parameters": {"source": "database", "workflowId": {"__rl": True, "mode": "id", "value": "PEGAR_ID_SW_PAUSA", "cachedResultName": "SW · Pausa del grupo"},
     "workflowInputs": {"mappingMode": "defineBelow", "value": {"accion": "pausar", "motivo": _k, "por": "", "grupo_wa": "={{ $('Clasificar (entrada.js)').item.json.grupo }}", "grupo_id": ""},
       "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in ("accion", "motivo", "por", "grupo_wa", "grupo_id")]},
     "options": {"waitForSubWorkflow": False}},
   "onError": "continueRegularOutput"})
con = {
  "Evolution (entrada)": {"main": [[{"node": "Config", "type": "main", "index": 0}]]},
  "Config": {"main": [[{"node": "Grupos del motor", "type": "main", "index": 0}]]},
  "Grupos del motor": {"main": [[{"node": "Clasificar (entrada.js)", "type": "main", "index": 0}]]},
  # A8 · ag.F3: con interprete = true, lo que la entrada no entendió pasa por SW · Intérprete; con false, «Entrada final» deja pasar igual
  "Clasificar (entrada.js)": {"main": [[{"node": "¿Intérprete?", "type": "main", "index": 0}]]},
  "¿Intérprete?": {"main": [[{"node": "Texto para el Intérprete", "type": "main", "index": 0}], [{"node": "Entrada final", "type": "main", "index": 0}]]},
  "Texto para el Intérprete": {"main": [[{"node": "SW · Intérprete", "type": "main", "index": 0}]]},
  "SW · Intérprete": {"main": [[{"node": "Entrada final", "type": "main", "index": 0}]]},
  "Entrada final": {"main": [[{"node": "¿Señales?", "type": "main", "index": 0}, {"node": "¿Mensaje propio?", "type": "main", "index": 0}]]},
  "¿Señales?": {"main": [[{"node": "Señales del grupo", "type": "main", "index": 0}], [{"node": "¿Se atiende?", "type": "main", "index": 0}]]},
  "Señales del grupo": {"main": [[{"node": "Extraer señales (senales.js)", "type": "main", "index": 0}]]},
  "Extraer señales (senales.js)": {"main": [[{"node": "¿Se atiende?", "type": "main", "index": 0}, {"node": "Filas de señales", "type": "main", "index": 0}]]},
  "Filas de señales": {"main": [[{"node": "Guardar señales", "type": "main", "index": 0}]]},
  "¿Pausa por HUMANO?": {"main": [[{"node": "Pausar (HUMANO)", "type": "main", "index": 0}], []]},
  "¿Mensaje propio?": {"main": [[{"node": "Esperar 10 s", "type": "main", "index": 0}], []]},
  "Esperar 10 s": {"main": [[{"node": "¿Lo escribió una persona?", "type": "main", "index": 0}]]},
  "¿Lo escribió una persona?": {"main": [[{"node": "Esperar 10 s más", "type": "main", "index": 0}]]},
  "Esperar 10 s más": {"main": [[{"node": "¿Sigue sin anotar?", "type": "main", "index": 0}]]},
  "¿Sigue sin anotar?": {"main": [[{"node": "Pausar (mensaje propio)", "type": "main", "index": 0}]]},
  "¿Se atiende?": {"main": [[{"node": "Registrar en e15_entrada", "type": "main", "index": 0}, {"node": "¿Responder (prueba)?", "type": "main", "index": 0}, {"node": "¿Avisar a una persona?", "type": "main", "index": 0}, {"node": "¿Cambio de grupo?", "type": "main", "index": 0}, {"node": "¿Evento al backend?", "type": "main", "index": 0}, {"node": "¿Pausa por HUMANO?", "type": "main", "index": 0}], []]},
  "¿Evento al backend?": {"main": [[{"node": "Planes del grupo", "type": "main", "index": 0}], []]},
  "Planes del grupo": {"main": [[{"node": "Armar evento (evento-backend.js)", "type": "main", "index": 0}]]},
  "Armar evento (evento-backend.js)": {"main": [[{"node": "¿Hay plan vivo?", "type": "main", "index": 0}]]},
  "¿Hay plan vivo?": {"main": [[{"node": "evento (backend)", "type": "main", "index": 0}], []]},
  "¿Cambio de grupo?": {"main": [[{"node": "Leer grupo (Evolution)", "type": "main", "index": 0}], []]},
  "Leer grupo (Evolution)": {"main": [[{"node": "Código del grupo", "type": "main", "index": 0}]]},
  "Código del grupo": {"main": [[{"node": "¿Grupo sin bienvenida?", "type": "main", "index": 0}]]},
  "¿Grupo sin bienvenida?": {"main": [[{"node": "Guardar grupo", "type": "main", "index": 0}]]},
  "Guardar grupo": {"main": [[{"node": "Bienvenida (W0)", "type": "main", "index": 0}]]},
  "¿Avisar a una persona?": {"main": [[{"node": "Avisar a una persona", "type": "main", "index": 0}], []]},
  "¿Responder (prueba)?": {"main": [[{"node": "Responder en el grupo (prueba)", "type": "main", "index": 0}], []]},
}
# ── A8 · ag.F3: el Intérprete, apagado (interprete = false). El texto solo viaja en memoria a SW · Intérprete; nunca se guarda ──
for n in nodos:   # lo que sigue lee la entrada ya interpretada
    s = json.dumps(n["parameters"], ensure_ascii=False)
    if n["name"] != "Clasificar (entrada.js)" and "$('Clasificar (entrada.js)')" in s:
        n["parameters"] = json.loads(s.replace("$('Clasificar (entrada.js)')", "$('Entrada final')"))
nodos += [
  {"id": nid('int_if'), "name": "¿Intérprete?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [550, 60],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "i1", "leftValue": "={{ String($('Config').first().json.interprete) === 'true' && $json.accion === 'escalar' && $json.motivo === 'no_entendido' }}",
       "rightValue": True, "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}},
  {"id": nid('int_txt'), "name": "Texto para el Intérprete", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [660, -80],
   "parameters": {"jsCode": js_int + "\n// ── Uso en n8n: solo el texto, sin menciones, teléfonos ni correos. No sale de esta ejecución (sin datos guardados) ──\n"
     "const i = $('Evolution (entrada)').first().json || {};\nconst b = i.body && !i.event ? i.body : i;\nconst m = (b.data && b.data.message) || {};\n"
     "const texto = m.conversation || (m.extendedTextMessage && m.extendedTextMessage.text) || '';\n"
     "return [{ json: { texto: INTERPRETE.limpiar(texto), estado_plan: 'sin_dato', n_opciones: '3' } }];"}},
  {"id": nid('int_sw'), "name": "SW · Intérprete", "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": [880, -80],
   "parameters": {"source": "database", "workflowId": instancia.flujo_ref("SW · Intérprete"), "mode": "once",
     "workflowInputs": {"mappingMode": "defineBelow", "value": {k: "={{ $json." + k + " }}" for k in ["texto", "estado_plan", "n_opciones"]}, "matchingColumns": [],
       "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in ["texto", "estado_plan", "n_opciones"]]},
     "options": {"waitForSubWorkflow": True}}, "onError": "continueRegularOutput", "alwaysOutputData": True},
  {"id": nid('int_fin'), "name": "Entrada final", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [990, 200],
   "parameters": {"jsCode": js + "\n" + js_int + "\n// ── Uso en n8n: sin Intérprete, pasa igual; con él, su salida cerrada reemplaza «no_entendido» ──\n"
     "const c = $('Clasificar (entrada.js)').first().json;\n"
     "if (!$('SW · Intérprete').isExecuted) return [{ json: c }];\n"
     "const s = $input.first().json || {};\n"
     "if (!['voto', 'evento', 'escalar'].includes(s.accion)) return [{ json: c }];   // falló la llamada: sigue como no_entendido\n"
     "const r = INTERPRETE.fusionar(c, s);\n"
     "r.eco_texto = c.eco_texto ? ENTRADA.eco(r) : ''; r.aviso = ENTRADA.aviso(r);\n"
     "return [{ json: r }];"}},
  # Contexto temporal (29/11, agentes/contexto-temporal.md v0.2): lo que entrada.js y el Intérprete no entendieron puede dejar señales
  # (hechos del plan, sin texto). Si deja al menos una, se registra y NO escala; si no, escala como hoy con el resumen del grupo.
  {"id": nid('sen_if'), "name": "¿Señales?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [1100, 360],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": "s1", "leftValue": "={{ String($('Config').first().json.senales) === 'true' && $json.accion === 'escalar' && $json.motivo === 'no_entendido' }}",
       "rightValue": True, "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}},
  {"id": nid('sen_leer'), "name": "Señales del grupo", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1320, 300],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_senales"},
     "matchType": "allConditions", "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $json.grupo }}"}]}, "returnAll": True},
   "executeOnce": True, "alwaysOutputData": True, "onError": "continueRegularOutput"},
  {"id": nid('sen_ext'), "name": "Extraer señales (senales.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1540, 300],
   "parameters": {"jsCode": js + "\n" + js_sen + "\n// ── Uso en n8n: el texto vive solo aquí; sale la entrada sin texto y, aparte, las filas de e15_senales ──\n"
     "const c = $('Config').first().json, r = Object.assign({}, $('Entrada final').first().json);\n"
     "const i = $('Evolution (entrada)').first().json || {};\nconst b = i.body && !i.event ? i.body : i;\nconst m = (b.data && b.data.message) || {};\n"
     "const texto = m.conversation || (m.extendedTextMessage && m.extendedTextMessage.text) || '';\n"
     "const sal = String(c.sal_votante || '').startsWith('PEGAR_') ? '' : String(c.sal_votante || '');\n"
     "const votante = ENTRADA.seudonimo(r.autor, sal);\n"
     "const previas = $('Señales del grupo').all().map((x) => x.json).filter((f) => f && f.tipo);\n"
     "const ahora = new Date().toISOString();\n"
     "const sen = SENALES.extraer(texto, { previas, votante, ahora });\n"
     "const filas = sen.map((x) => SENALES.fila(x, { grupo_wa: r.grupo, votante, t: ahora }));\n"
     "if (filas.length) {\n"
     "  Object.assign(r, { accion: 'registrar', tipo: 'senal', motivo: 'senal', aviso: '', eco_texto: r.eco_texto ? '🧪 Prueba · anoté ' + sen.map((x) => x.tipo + ' · ' + x.tema + ' · ' + x.valor).join('; ') : '' });\n"
     "} else {\n"
     "  const res = SENALES.texto(SENALES.resumen(previas, { ahora }));   // ola.D4: el aviso a quien atiende lleva el resumen (conteos)\n"
     "  if (res && r.aviso) r.aviso = r.aviso + ' ' + res;\n"
     "}\n"
     "return [{ json: Object.assign(r, { senales_filas: filas }) }];"}},
  {"id": nid('sen_split'), "name": "Filas de señales", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1760, 200],
   "parameters": {"jsCode": "return ($input.first().json.senales_filas || []).map((f) => ({ json: f }));"}},
  {"id": nid('sen_ins'), "name": "Guardar señales", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1980, 200],
   "parameters": {"resource": "row", "operation": "insert", "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_senales"},
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $json." + k + " }}" for k in ("v", "grupo_wa", "grupo_id", "votante", "tipo", "tema", "valor", "origen", "t", "vence")},
       "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "notes": "Sin texto, sin nombre, sin número. Vence a las 24 h (SW · Pausa del grupo borra lo vencido) o al cerrar la votación (W3)."},
]
wf = {"name": "E15-00 · Entrada (modo prueba)", "nodes": nodos, "connections": con, "pinData": {},
      "settings": {"executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none",
                   "saveDataErrorExecution": "none", "saveManualExecutions": False, "errorWorkflow": ERRORES},
      "meta": {"templateCredsSetupCompleted": False}}
out = raiz.parent / 'E15-00-entrada.json'
instancia.escribir(out, wf)
print('✓', out.relative_to(raiz.parent.parent))
