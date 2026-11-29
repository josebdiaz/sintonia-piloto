#!/usr/bin/env python3
"""Genera n8n/flujos/w1-plan-creado-opciones.json (W1 v2) desde motor/opciones.js y snippets/sintonia-e1.js.
Se genera, no se edita a mano. Uso: python3 n8n/motor/construir-w1.py

W1 v2 (28/11): los textos y la secuencia de la consola 2.16.0 (/opciones, /opcion_1..3, /dia si hay 2 o más fechas,
/encuesta nativa), `publicar_plan` antes de enviar (n8n.B5), req_id (n8n.N20), freno de corchetes (n8n.N3) y, con
`redactar` = true en Config, cada texto pasa por SW · Redactar (Ruta B). En false (Ruta A) salen las plantillas de E1.
Dos entradas que llegan al mismo flujo: el formulario «Plan creado» (temporal, la persona del equipo) y «Desde el motor»
(cuando exista `crear_plan` para el motor, pendiente 37). El formulario se apaga con el pendiente 49.
Sin claves: las credenciales se eligen en n8n; aquí solo van sus IDs de la instancia, como en los otros flujos del repo.
"""
import json, os, pathlib, re, uuid
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p):
    t = p.read_text(encoding='utf-8')
    return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', t, flags=re.M)
LIB = js(n8n / 'snippets' / 'sintonia-e1.js') + '\n' + js(raiz / 'opciones.js')

BACKEND = "https://script.google.com/macros/s/AKfycbwbh_qzXHXpeY5Z3LiTsoH855lDFE3Ezd45PFQqyKRjEFQaRkydhHFto_-OSae_U9Mf/exec"
CRED_MOTOR = {"httpCustomAuth": {"id": "Ejk44b6kRLGGSchK", "name": "Sintonia MOTOR_KEY (body)"}}
T_PLANES = "Y4jUSn8qX988jY2A"
SW_ENVIAR, SW_AVISAR = "tI8cHPMw88jpu5XY", "vH5Q2DxwhLl7rP4p"
SW_REDACTAR = os.environ.get("SW_REDACTAR_ID", "x0K2uJGrLhbwKSlm")
SW_AGENDA = "QyGlYm3lAo8SOJEK"
ERRORES = "ZtjMHX8opJzakkm0"   # SW · Errores del motor

F = 'w1'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{F}/{n}'))
def nodo(nombre, tipo, ver, pos, params, **extra):
    d = {"id": nid(nombre), "name": nombre, "type": tipo, "typeVersion": ver, "position": pos, "parameters": params}
    d.update(extra); return d
def code(nombre, pos, cuerpo, lib=False):
    return nodo(nombre, "n8n-nodes-base.code", 2, pos, {"jsCode": (LIB + '\n' if lib else '') + cuerpo})
def si(nombre, pos, expr):
    return nodo(nombre, "n8n-nodes-base.if", 2.2, pos, {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(nombre + '/c'), "leftValue": expr, "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}})
def http(nombre, pos, cuerpo):
    return nodo(nombre, "n8n-nodes-base.httpRequest", 4.2, pos, {
        "method": "POST", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType",
        "genericAuthType": "httpCustomAuth", "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": cuerpo,
        "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
        credentials=CRED_MOTOR, onError="continueRegularOutput", retryOnFail=True, maxTries=2, waitBetweenTries=3000)
def sub(nombre, pos, wid, cache, entradas):
    return nodo(nombre, "n8n-nodes-base.executeWorkflow", 1.2, pos, {
        "source": "database", "workflowId": {"__rl": True, "mode": "id", "value": wid, "cachedResultName": cache}, "mode": "once",
        "workflowInputs": {"mappingMode": "defineBelow", "value": entradas, "matchingColumns": [],
            "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in entradas]},
        "options": {"waitForSubWorkflow": True}})
def avisar(nombre, pos, motivo, codigo):
    return sub(nombre, pos, SW_AVISAR, "SW · Avisar revisor", {"plan_id": "={{ $('Normalizar entrada').first().json.plan_id }}", "motivo": motivo, "codigo": codigo})

E = "$('Normalizar entrada').first().json"
ENTRADAS = ["plan_id", "pid_organizador", "grupo_wa", "fechas", "total", "conteos", "franjas", "ronda", "evo_url", "evo_instancia"]
nodos = [
    nodo("Plan creado", "n8n-nodes-base.formTrigger", 2.2, [0, 200], {
        "formTitle": "Plan creado", "formDescription": "Sintonía E1.5 · Pide opciones al motor y las publica en el grupo. Temporal: se apaga cuando el motor cree el plan (pendiente 49).",
        "path": "e15-plan-creado", "formFields": {"values": [
            {"fieldLabel": "plan_id", "fieldType": "text", "requiredField": True},
            {"fieldLabel": "pid_organizador", "fieldType": "text", "requiredField": True},
            {"fieldLabel": "grupo_wa", "fieldType": "text", "requiredField": True, "placeholder": "el JID del grupo (termina en @g.us)"},
            {"fieldLabel": "fechas", "fieldType": "text", "requiredField": False, "placeholder": "2026-12-06, 2026-12-07 (las de la consola; vacío si no hay)"}]},
        "responseMode": "onReceived", "options": {"respondWithOptions": {"values": {"formSubmittedText": "Listo. Estamos preparando las opciones para el grupo."}}}},
        webhookId=nid('form')),
    nodo("Desde el motor (automático)", "n8n-nodes-base.executeWorkflowTrigger", 1.1, [0, 400],
         {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": k, "type": "string"} for k in ENTRADAS]}}),
    code("Normalizar entrada", [220, 300],
         "// Las dos entradas dejan los mismos campos; el resto del flujo no sabe cuál fue.\n"
         "const i = $input.first().json || {};\n"
         "const s = (v) => String(v === undefined || v === null ? '' : v).trim();\n"
         "return [{ json: { plan_id: s(i.plan_id), pid_organizador: s(i.pid_organizador), grupo_wa: s(i.grupo_wa), fechas: s(i.fechas),\n"
         "  total: s(i.total), conteos: s(i.conteos), franjas: s(i.franjas), ronda: s(i.ronda),\n"
         "  evo_url: s(i.evo_url), evo_instancia: s(i.evo_instancia), entrada: i.formMode !== undefined || i.submittedAt ? 'formulario' : 'motor' } }];"),
    nodo("Config", "n8n-nodes-base.set", 3.4, [440, 300], {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
        {"id": "c1", "name": "backend_url", "value": BACKEND, "type": "string"},
        {"id": "c2", "name": "redactar", "value": "false", "type": "string"},
        {"id": "c3", "name": "pausa_s", "value": "3", "type": "string"},
        {"id": "c4", "name": "opcion_n", "value": "inventario", "type": "string"}]}, "options": {}}),
    nodo("Buscar plan", "n8n-nodes-base.dataTable", 1.1, [660, 300], {
        "resource": "row", "operation": "get", "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions", "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + E + ".plan_id }}"}]},
        "returnAll": False, "limit": 1}, alwaysOutputData=True),
    si("¿Plan sin publicar?", [880, 300], "={{ !!" + E + ".plan_id && !!" + E + ".grupo_wa && !$json.t_publicado }}"),
    si("¿Cruzar agendas?", [990, 200], "={{ !!" + E + ".conteos }}"),
    sub("SW · Cruce de agendas", [1100, 100], SW_AGENDA, "SW · Cruce de agendas", {
        "plan_id": "={{ " + E + ".plan_id }}", "grupo_wa": "={{ " + E + ".grupo_wa }}", "total": "={{ " + E + ".total }}",
        "conteos": "={{ " + E + ".conteos }}", "franjas": "={{ " + E + ".franjas }}", "ronda": "={{ " + E + ".ronda || '1' }}",
        "evo_url": "={{ " + E + ".evo_url }}", "evo_instancia": "={{ " + E + ".evo_instancia }}"}),
    si("¿Seguir a opciones?", [1210, 100], "={{ $json.seguir_w1 === true }}"),
    http("proponer_ia", [1100, 280], "={{ JSON.stringify({ action: 'proponer_ia', plan_id: " + E + ".plan_id, fechas: (" + E + ".conteos ? $('SW · Cruce de agendas').first().json.fechas : " + E + ".fechas) || undefined, req_id: SINTONIA_REQ }) }}".replace('SINTONIA_REQ', "'e15_' + " + E + ".plan_id.replace(/[^\\w-]+/g, '-') + '_proponer_ia'")),
    code("Armar mensajes", [1320, 280],
         "// opciones.js v0.2 sobre los snippets de la consola 2.16.0. Un solo ítem con la secuencia completa.\n"
         "// d4 = B (28/11, noche): con opcion_n = inventario, /opcion_n sale sin el «por qué» y con el precio del inventario, sin Redactor.\n"
         "const e = " + E + ";\n"
         "const cruce = e.conteos ? $('SW · Cruce de agendas').first().json : null;\n"
         "const fechas = cruce ? cruce.fechas : e.fechas;\n"
         "const incluir_dia = cruce ? cruce.dia_w1 !== false : true;\n"
         "const r = OPCIONES.armar({ plan_id: e.plan_id, respuesta: $input.first().json, fechas, incluir_dia,\n"
         "  redactar: String($('Config').first().json.redactar) === 'true', opcion_n: String($('Config').first().json.opcion_n || 'inventario') });\n"
         "return [{ json: Object.assign(r, { req_publicar: SINTONIA.reqId(e.plan_id, 'publicar_plan', 1) }) }];", lib=True),
    si("¿Hay mensajes?", [1540, 280], "={{ $json.ok === true && $json.mensajes.length > 0 }}"),
    avisar("Avisar revisor: sin opciones", [1760, 460],
           "={{ 'W1 no envió nada al grupo (' + $json.motivo + '). Usa «Pasar al mago» en la consola' }}", "={{ $json.motivo }}"),
    http("publicar_plan", [1760, 260], "={{ JSON.stringify({ action: 'publicar_plan', plan_id: " + E + ".plan_id, req_id: $json.req_publicar }) }}"),
    si("¿Plan publicado?", [1980, 260], "={{ (typeof $json.data === 'string' ? JSON.parse($json.data) : $json).ok === true }}"),
    avisar("Avisar revisor: publicar falló", [2200, 440],
           "={{ 'publicar_plan falló: no se envió nada al grupo. Usa «Pasar al mago» en la consola' }}", "={{ String($json.error || 'publicar_fallido') }}"),
    nodo("Guardar plan", "n8n-nodes-base.dataTable", 1.1, [2200, 240], {
        "resource": "row", "operation": "upsert", "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions", "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + E + ".plan_id }}"}]},
        "columns": {"mappingMode": "defineBelow", "value": {
            "plan_id": "={{ " + E + ".plan_id }}", "pid_organizador": "={{ " + E + ".pid_organizador }}",
            "grupo_wa": "={{ " + E + ".grupo_wa }}", "estado": "votando", "t_publicado": "={{ $now.toISO() }}"},
            "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True,
                "type": "dateTime" if k == 't_publicado' else "string", "canBeUsedToMatch": True}
                for k in ["plan_id", "pid_organizador", "grupo_wa", "estado", "t_publicado"]]}, "options": {}}),
    code("Un mensaje por ítem", [2420, 240], "return $('Armar mensajes').first().json.mensajes.map((m, k) => ({ json: Object.assign({ orden: k + 1 }, m) }));"),
    nodo("Uno por uno", "n8n-nodes-base.splitInBatches", 3, [2640, 240], {"batchSize": 1, "options": {}}),
    si("¿Redactar?", [2860, 260], "={{ !!$json.redactar && String($('Config').first().json.redactar) === 'true' }}"),
    sub("SW · Redactar", [3080, 160], SW_REDACTAR, "SW · Redactar", {k: "={{ $json.redactar." + k + " }}" for k in
        ["tipo", "a_quien", "carril", "momento", "describe", "bloque_json", "plantilla", "plan_id", "flujo", "req_id"]}),
    code("Mensaje a enviar", [3300, 260],
         "// Con Redactor: su texto (si escaló, va vacío y SW · Enviar avisa a una persona). Sin Redactor: la plantilla de E1.\n"
         "const x = $input.first().json || {};\n"
         "const redactado = Object.prototype.hasOwnProperty.call(x, 'origen') && !Object.prototype.hasOwnProperty.call(x, 'paso');\n"
         "const m = redactado ? $('¿Redactar?').first(0).json : x;   // rama «sí» del IF = el mensaje de esta vuelta\n"
         "return [{ json: Object.assign({}, m, { texto: redactado ? String(x.texto || '') : m.texto, origen: redactado ? x.origen : 'plantilla' }) }];"),
    sub("Enviar al grupo", [3520, 260], SW_ENVIAR, "SW · Enviar mensaje", {
        "paso": "={{ $json.paso }}", "texto": "={{ $json.texto }}", "encuesta": "={{ $json.encuesta }}",
        "plan_id": "={{ " + E + ".plan_id }}", "evento_msg": "={{ $json.evento_msg }}", "grupo_wa": "={{ " + E + ".grupo_wa }}",
        "evo_url": "={{ " + E + ".evo_url }}", "evo_instancia": "={{ " + E + ".evo_instancia }}"}),
    si("¿Enviado?", [3740, 260], "={{ $json.ok === true }}"),
    nodo("Pausa corta", "n8n-nodes-base.wait", 1.1, [3960, 240], {"amount": "={{ Number($('Config').first().json.pausa_s) || 3 }}", "unit": "seconds"}, webhookId=nid('wait')),
    avisar("Avisar revisor: secuencia cortada", [3960, 440],
           "={{ 'W1 paró en ' + $('Mensaje a enviar').first().json.paso + ' (' + ($('Mensaje a enviar').first().json.orden) + ' de ' + $('Armar mensajes').first().json.mensajes.length + '): lo que sigue no salió. Termina desde la consola' }}",
           "={{ String($json.error || 'envio_fallido') }}"),
    nodo("Nota", "n8n-nodes-base.stickyNote", 1, [0, -100], {"width": 900, "height": 240, "content":
        "## W1 v2 · opciones (generado por `n8n/motor/construir-w1.py`; no editar a mano)\n"
        "Secuencia de la consola 2.16.0: /opciones → /opcion_1..3 → /dia (2+ fechas) → /encuesta nativa (con `msg_opciones`).\n"
        "`publicar_plan` antes de enviar (n8n.B5). Si un mensaje falla, la secuencia para y avisa (no salen opciones sueltas).\n"
        "Config `redactar`: false = Ruta A (plantillas de E1); true = Ruta B (SW · Redactar). Votos: los lee E15-00; el backend solo recibe la decisión en W3, como en E1.\n"
        "Config `opcion_n`: `inventario` (d4 = B, 28/11) = /opcion_n sale sola sin el «por qué» y con el precio del inventario, nunca por el Redactor; `consola` = como E1."}),
]
C = {}
def con(a, b, salida=0):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= salida: m.append([])
    m[salida].append({"node": b, "type": "main", "index": 0})
for a, b in [("Plan creado", "Normalizar entrada"), ("Desde el motor (automático)", "Normalizar entrada"), ("Normalizar entrada", "Config"),
             ("Config", "Buscar plan"), ("Buscar plan", "¿Plan sin publicar?"), ("SW · Cruce de agendas", "¿Seguir a opciones?"),
             ("proponer_ia", "Armar mensajes"), ("Armar mensajes", "¿Hay mensajes?"),
             ("publicar_plan", "¿Plan publicado?"), ("Guardar plan", "Un mensaje por ítem"), ("Un mensaje por ítem", "Uno por uno"),
             ("SW · Redactar", "Mensaje a enviar"), ("Mensaje a enviar", "Enviar al grupo"), ("Enviar al grupo", "¿Enviado?"), ("Pausa corta", "Uno por uno")]:
    con(a, b)
con("¿Plan sin publicar?", "¿Cruzar agendas?")
con("¿Cruzar agendas?", "SW · Cruce de agendas"); con("¿Cruzar agendas?", "proponer_ia", 1)
con("¿Seguir a opciones?", "proponer_ia")
con("¿Hay mensajes?", "publicar_plan"); con("¿Hay mensajes?", "Avisar revisor: sin opciones", 1)
con("¿Plan publicado?", "Guardar plan"); con("¿Plan publicado?", "Avisar revisor: publicar falló", 1)
con("Uno por uno", "¿Redactar?", 1)   # salida 0 = terminó; 1 = el ítem de esta vuelta
con("¿Redactar?", "SW · Redactar"); con("¿Redactar?", "Mensaje a enviar", 1)
con("¿Enviado?", "Pausa corta"); con("¿Enviado?", "Avisar revisor: secuencia cortada", 1)

flujo = {"name": "W1 · Plan creado → opciones", "nodes": nodos, "connections": C,
         "settings": {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none",
                      "saveDataErrorExecution": "none", "saveManualExecutions": False}, "id": "I79tvrKvhyZr8rbo"}
instancia.escribir(n8n / 'flujos' / 'w1-plan-creado-opciones.json', flujo)
print('✓ W1 v2:', len(nodos), 'nodos' + ('' if SW_REDACTAR else ' (SW_REDACTAR_ID vacío: se elige en n8n)'))
