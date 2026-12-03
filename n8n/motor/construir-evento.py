#!/usr/bin/env python3
"""/evento y /asistencia del motor · genera `SW · Enviar evento` (n8n/flujos/sw-enviar-evento.json) y `SW · Respuestas al evento`
(n8n/flujos/sw-respuestas-evento.json) desde motor/evento-grupo.js. v0.1, 3/12/2026. n = 0, sin WhatsApp.
Decidido el 29/11 (ola.D6): /evento y /asistencia los hace una persona mientras `prueba.E1` (n8n/eventos/README.md) no pase.
Por eso todo queda APAGADO (`activo = false`): W3 llama a `SW · Enviar evento` y, apagado, este manda a quien atiende el mismo aviso
que W3 mandaba antes. Encendido (después de prueba.E1 y con decisión del equipo):
  armar (evento-grupo.js) → POST {eventos_url}/evento (servicio de eventos v0.2, cabecera x-clave) → anotar el id en e15_enviados
  (si no, E15-00 lo toma como escrito a mano y pausa el grupo) → e15_planes (evento_id, t_evento) → msg_evento al backend.
  Si el evento no sale: con `asistencia_sola = true` manda /asistencia (encuesta de la consola) por SW · Enviar mensaje y avisa;
  si no, avisa a una persona. El servicio de eventos avisa cada respuesta a `SW · Respuestas al evento` (solo conteos).
Uso: python3 n8n/motor/construir-evento.py (lo corre construir-todo.py después de construir-w3.py).
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB = js(raiz / 'evento-grupo.js')
BACKEND = re.search(r'^BACKEND\s*=\s*"([^"]+)"', (raiz / 'construir-w1.py').read_text(encoding='utf-8'), re.M).group(1)
AJ = {"errorWorkflow": instancia.FLUJOS["SW · Errores del motor"], "executionOrder": "v1", "timezone": "America/Bogota",
      "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}

def fabrica(F):
    def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{F}/{n}'))
    def si(n, pos, expr):
        return {"id": nid(n), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
            "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
            "conditions": [{"id": nid(n + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                            "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
    def sub(n, pos, flujo, valores, esperar=True):
        return {"id": nid(n), "name": n, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": pos,
          "parameters": {"source": "database", "workflowId": instancia.flujo_ref(flujo), "mode": "once",
            "workflowInputs": {"mappingMode": "defineBelow", "value": valores, "matchingColumns": [],
              "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in valores]},
            "options": {"waitForSubWorkflow": esperar}}, "onError": "continueRegularOutput", "alwaysOutputData": True}
    def code(n, pos, cuerpo, lib=True):
        return {"id": nid(n), "name": n, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos,
                "parameters": {"jsCode": (LIB + '\n' if lib else '') + cuerpo}}
    C = {}
    def con(a, b, s=0):
        C.setdefault(a, {"main": []}); m = C[a]["main"]
        while len(m) <= s: m.append([])
        m[s].append({"node": b, "type": "main", "index": 0})
    return nid, si, sub, code, C, con

# ══ SW · Enviar evento ══
F = 'sw-enviar-evento'
nid, si, sub, code, C, con = fabrica(F)
CFG = [("activo", "false"), ("eventos_url", "PEGAR_URL_DEL_SERVICIO_DE_EVENTOS"), ("asistencia_sola", "false"), ("backend_url", BACKEND)]
E = "$('Desde W3').first().json"
A = "$('Armar evento (evento-grupo.js)').first().json"
L = "$('Leer respuesta (evento-grupo.js)').first().json"
def avisar(n, pos, motivo, codigo):
    return sub(n, pos, "SW · Avisar revisor", {"plan_id": "={{ " + E + ".plan_id }}", "motivo": motivo, "codigo": codigo})
nodos = [
  {"id": nid('in'), "name": "Desde W3", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.1, "position": [0, 200],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": k, "type": "string"} for k in ("plan_id", "grupo_wa", "hora_encuentro", "evento")]}}},
  {"id": nid('cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 200], "executeOnce": True,
   "parameters": {"mode": "manual", "includeOtherFields": True, "assignments": {"assignments": [
     {"id": nid('c/' + k), "name": k, "value": v, "type": "string"} for k, v in CFG]}, "options": {}},
   "notes": "activo = false hasta prueba.E1 (n8n/eventos/README.md) y decisión del equipo (ola.D6: hoy /evento y /asistencia los hace una persona). "
            "eventos_url = https://… del servicio de eventos v0.2 (sin / al final). asistencia_sola = true solo si el equipo decide que /asistencia sale sola cuando el evento falla (regla del 27/11: las encuestas salen solas)."},
  si("¿Activo?", [440, 200], "String($('Config').first().json.activo) === 'true'"),
  avisar("Avisar: /evento o /asistencia", [660, 380], "={{ EVENTO_APAGADO }}", "evento_o_asistencia"),
  code("Armar evento (evento-grupo.js)", [660, 100], """
// ── Uso en n8n: sin nombres ni números. El evento viene de cierre.js (SINTONIA.texto('/evento')) por W3 ──
const x = """ + E + """;
return [{ json: Object.assign({ plan_id: x.plan_id }, EVENTO_GRUPO.armar({ plan_id: x.plan_id, grupo_wa: x.grupo_wa, hora_encuentro: x.hora_encuentro, evento: x.evento })) }];"""),
  si("¿Armado?", [880, 100], "$json.ok === true"),
  {"id": nid('http'), "name": "Servicio: crear evento", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [1100, 0],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.eventos_url + '/evento' }}",
     "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth", "sendBody": True, "contentType": "json", "specifyBody": "json",
     "jsonBody": "={{ JSON.stringify(" + A + ".cuerpo) }}", "options": {"response": {"response": {"fullResponse": True, "neverError": True}}, "timeout": 30000}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia eventos (x-clave)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True, "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 12000,
   "notes": "Credencial de cabecera: nombre x-clave, valor = CLAVE del servicio de eventos. Un reintento a los 12 s si la llamada se cae: el servicio frena un evento por grupo cada 10 s y con req_id responde ya_existia (no hay dos eventos)."},
  code("Leer respuesta (evento-grupo.js)", [1320, 0], """
const r = $input.first().json || {};
return [{ json: EVENTO_GRUPO.leer(r.statusCode, r.body) }];"""),
  si("¿Creado?", [1540, 0], "$json.ok === true"),
  {"id": nid('env'), "name": "Anotar en e15_enviados", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1760, -100],
   "parameters": {"resource": "row", "operation": "insert", "dataTableId": instancia.tabla("e15_enviados", "list"),
     "columns": {"mappingMode": "defineBelow", "value": {"id_mensaje": "={{ " + L + ".evento_id }}", "grupo_wa": "={{ " + E + ".grupo_wa }}",
       "paso": "/evento", "t": "={{ $now.toISO() }}"}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "alwaysOutputData": True,
   "notes": "pausa.P2: el evento sale del mismo número por otro dispositivo; si su id no está aquí a los 10–20 s, E15-00 lo toma como escrito a mano y pausa el grupo."},
  {"id": nid('plan'), "name": "Guardar en e15_planes", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1980, -100],
   "parameters": {"resource": "row", "operation": "update", "dataTableId": instancia.tabla("e15_planes"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + E + ".plan_id }}"}]},
     "columns": {"mappingMode": "defineBelow", "value": {"evento_id": "={{ " + L + ".evento_id }}", "t_evento": "={{ $now.toISO() }}"}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "alwaysOutputData": True,
   "notes": "Columnas nuevas de e15_planes (texto): evento_id, t_evento, ev_voy, ev_no_voy, ev_tal_vez, ev_respondieron, t_ev_respuesta."},
  {"id": nid('msg'), "name": "msg_evento (backend)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [2200, -100],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
     "sendBody": True, "contentType": "json", "specifyBody": "json",
     "jsonBody": "={{ JSON.stringify({ action: 'evento', plan_id: " + E + ".plan_id, pid: '', tipo: 'msg_evento', req_id: " + E + ".plan_id + '-msg_evento' }) }}",
     "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
   "credentials": instancia.CRED["motor_body"], "onError": "continueRegularOutput", "alwaysOutputData": True, "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 3000,
   "notes": "n8n.N4: el mismo evento msg_evento que registra la consola en E1 (backend: msg_evento en la lista de tipos)."},
  code("Por qué no salió", [1760, 200], """
// El motivo sale de armar (no se llamó al servicio) o de la respuesta del servicio
const a = """ + A + """;
const m = a.ok === true ? $('Leer respuesta (evento-grupo.js)').first().json.motivo : a.motivo;
return [{ json: { motivo: String(m || 'desconocido'), encuesta: EVENTO_GRUPO.asistencia() } }];"""),
  si("¿/asistencia sola?", [1980, 200], "String($('Config').first().json.asistencia_sola) === 'true'"),
  sub("Enviar /asistencia", [2200, 100], "SW · Enviar mensaje", {
    "paso": "/asistencia", "texto": "", "encuesta": "={{ $json.encuesta }}", "plan_id": "={{ " + E + ".plan_id }}",
    "evento_msg": "", "grupo_wa": "={{ " + E + ".grupo_wa }}", "evo_url": "", "evo_instancia": ""}),
  si("¿/asistencia enviada?", [2420, 100], "$json.ok === true"),
  avisar("Avisar: salió /asistencia", [2640, 0], "={{ EVENTO_GRUPO_AVISO_ASIS_OK }}", "evento_fallo_asistencia_ok"),
  avisar("Avisar: no salió nada", [2640, 200], "={{ EVENTO_GRUPO_AVISO_ASIS_MAL }}", "evento_fallo_asistencia_fallo"),
  avisar("Avisar: el evento no salió", [2200, 320], "={{ EVENTO_GRUPO_AVISO_FALLO }}", "evento_fallo"),
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -320],
   "parameters": {"width": 1300, "height": 240, "content":
     "## SW · Enviar evento (/evento y /asistencia, v0.1) · generado por `n8n/motor/construir-evento.py`; lógica en `motor/evento-grupo.js`\n"
     "Lo llama W3 al terminar `/confirmado`. **Apagado (`activo = false`)**: manda a quien atiende el mismo aviso de antes (ola.D6). "
     "Encendido (después de `prueba.E1`): crea el evento por el servicio de eventos v0.2, anota su id en `e15_enviados` (si no, E15-00 pausa el grupo), "
     "guarda `evento_id` en `e15_planes` y registra `msg_evento`. Si falla: `/asistencia` sola solo con `asistencia_sola = true`; si no, avisa a una persona. "
     "Sin `fin` (la consola no lo define). n8n nunca ve números ni nombres. n = 0."}},
]
# Las expresiones de aviso usan el código de evento-grupo.js; n8n no ve la librería en una expresión, así que van como texto armado aquí
P = E + ".plan_id"
M = "$('Por qué no salió').first().json.motivo"
EXPR = {
  "EVENTO_APAGADO": "'Plan ' + " + P + " + ' confirmado en el grupo. Toca /evento: crear el evento de WhatsApp con los datos del plan. ' + 'Si no lo creas, manda /asistencia (encuesta «¿Van?» · Me apunto / No puedo, una sola respuesta). Tus minutos van a «Mago in».'",
  "EVENTO_GRUPO_AVISO_FALLO": "'Plan ' + " + P + " + ' confirmado, pero el motor no pudo crear el evento del grupo (' + " + M + " + '). ' + 'Créalo a mano con los datos del plan; si no, manda /asistencia (encuesta «¿Van?» · Me apunto / No puedo). Tus minutos van a «Mago in».'",
  "EVENTO_GRUPO_AVISO_ASIS_OK": "'Plan ' + " + P + " + ': el evento del grupo no salió (' + " + M + " + ') y el motor mandó /asistencia («¿Van?»). ' + 'Revisa en el grupo que haya salido. El tercer mensaje de /confirmado habla del evento: si alguien pregunta, responde tú. Tus minutos van a «Mago in».'",
  "EVENTO_GRUPO_AVISO_ASIS_MAL": "'Plan ' + " + P + " + ': ni el evento (' + " + M + " + ') ni /asistencia (' + String($json.error || 'envio_fallido') + ') salieron. ' + 'Crea el evento o manda /asistencia desde la consola. Tus minutos van a «Mago in».'",
}
for n in nodos:
    v = n.get("parameters", {}).get("workflowInputs", {}).get("value", {})
    if isinstance(v.get("motivo"), str):
        for k, e in EXPR.items(): v["motivo"] = v["motivo"].replace(k, e)
for a, b, s in [("Desde W3", "Config", 0), ("Config", "¿Activo?", 0), ("¿Activo?", "Armar evento (evento-grupo.js)", 0), ("¿Activo?", "Avisar: /evento o /asistencia", 1),
                ("Armar evento (evento-grupo.js)", "¿Armado?", 0), ("¿Armado?", "Servicio: crear evento", 0), ("¿Armado?", "Por qué no salió", 1),
                ("Servicio: crear evento", "Leer respuesta (evento-grupo.js)", 0), ("Leer respuesta (evento-grupo.js)", "¿Creado?", 0),
                ("¿Creado?", "Anotar en e15_enviados", 0), ("¿Creado?", "Por qué no salió", 1),
                ("Anotar en e15_enviados", "Guardar en e15_planes", 0), ("Guardar en e15_planes", "msg_evento (backend)", 0),
                ("Por qué no salió", "¿/asistencia sola?", 0), ("¿/asistencia sola?", "Enviar /asistencia", 0), ("¿/asistencia sola?", "Avisar: el evento no salió", 1),
                ("Enviar /asistencia", "¿/asistencia enviada?", 0), ("¿/asistencia enviada?", "Avisar: salió /asistencia", 0), ("¿/asistencia enviada?", "Avisar: no salió nada", 1)]:
    con(a, b, s)
sha = instancia.escribir(n8n / 'flujos' / 'sw-enviar-evento.json', {"name": "SW · Enviar evento", "nodes": nodos, "connections": C, "settings": AJ, "active": False, "pinData": {}})
print('✓ n8n/flujos/sw-enviar-evento.json (%d nodos, sha %s)' % (len(nodos), sha[:12]))

# ══ SW · Respuestas al evento ══
F = 'sw-respuestas-evento'
nid, si, sub, code, C, con = fabrica(F)
def responder(n, pos, codigo, cuerpo):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.respondToWebhook", "typeVersion": 1.1, "position": pos,
            "parameters": {"respondWith": "json", "responseBody": cuerpo, "options": {"responseCode": codigo}}}
nodos = [
  {"id": nid('wh'), "name": "Servicio de eventos (respuesta)", "type": "n8n-nodes-base.webhook", "typeVersion": 2, "position": [0, 200], "webhookId": nid('webhook'),
   "parameters": {"httpMethod": "POST", "path": "sintonia-e15-evento", "authentication": "headerAuth", "responseMode": "responseNode", "options": {}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia eventos aviso (header)"}},
   "notes": "Credencial de cabecera: nombre x-sintonia-eventos, valor = WEBHOOK_CLAVE del servicio de eventos v0.2."},
  code("Leer aviso (evento-grupo.js)", [220, 200], """
// ── Uso en n8n: solo el cuerpo; nada de cabeceras ni IP. Solo conteos ──
return [{ json: EVENTO_GRUPO.respuesta($('Servicio de eventos (respuesta)').first().json.body) }];"""),
  si("¿Aviso válido?", [440, 200], "$json.ok === true"),
  {"id": nid('plan'), "name": "Conteos en e15_planes", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [660, 100],
   "parameters": {"resource": "row", "operation": "update", "dataTableId": instancia.tabla("e15_planes"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "evento_id", "condition": "eq", "keyValue": "={{ $json.evento_id }}"}]},
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $('Leer aviso (evento-grupo.js)').first().json.fila." + k + " }}" for k in
       ("ev_voy", "ev_no_voy", "ev_tal_vez", "ev_respondieron", "t_ev_respuesta")}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "alwaysOutputData": True, "notes": "Solo conteos (voy, no voy, tal vez). Sin seudónimo, nombre ni número."},
  responder("Listo (200)", [880, 100], 200, '={{ JSON.stringify({ ok: true }) }}'),
  responder("Rechazado (400)", [660, 320], 400, "={{ JSON.stringify({ ok: false, motivo: $json.motivo }) }}"),
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -160],
   "parameters": {"width": 900, "height": 200, "content":
     "## SW · Respuestas al evento (v0.1) · generado por `n8n/motor/construir-evento.py`\n"
     "Webhook `sintonia-e15-evento` que llama el servicio de eventos v0.2 (`WEBHOOK`) en cada respuesta al evento del grupo. "
     "Guarda los conteos en la fila del plan (`e15_planes`, por `evento_id`). No escribe al grupo ni al backend: los conteos son contexto, no reemplazan las llegadas de W4. "
     "Publicar **antes** de poner `WEBHOOK` en el servicio. n = 0."}},
]
for a, b, s in [("Servicio de eventos (respuesta)", "Leer aviso (evento-grupo.js)", 0), ("Leer aviso (evento-grupo.js)", "¿Aviso válido?", 0),
                ("¿Aviso válido?", "Conteos en e15_planes", 0), ("¿Aviso válido?", "Rechazado (400)", 1), ("Conteos en e15_planes", "Listo (200)", 0)]:
    con(a, b, s)
sha = instancia.escribir(n8n / 'flujos' / 'sw-respuestas-evento.json', {"name": "SW · Respuestas al evento", "nodes": nodos, "connections": C, "settings": AJ, "active": False, "pinData": {}})
print('✓ n8n/flujos/sw-respuestas-evento.json (%d nodos, sha %s)' % (len(nodos), sha[:12]))
