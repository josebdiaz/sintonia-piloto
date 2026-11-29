#!/usr/bin/env python3
"""B1 · genera `SW · Enviar a una persona` (n8n/flujos/sw-enviar-persona.json) desde motor/persona.js y relay/firma.js.
Por pid: el número lo resuelve el relay de salida v0.2 con view=miembros_relay (backend 2.11.0), nunca n8n ni el modelo.
Inactivo detrás de Config `activo = false`; necesita el paso B3 del pendiente 38 (relay /out expuesto, `FIRMA_CLAVE` en n8n).
Uso: python3 n8n/motor/construir-persona.py
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB = js(n8n / 'relay' / 'firma.js') + '\n' + js(raiz / 'persona.js')
AJ = {"errorWorkflow": instancia.FLUJOS["SW · Errores del motor"], "executionOrder": "v1", "timezone": "America/Bogota",
      "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
F = 'sw-enviar-persona'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{F}/{n}'))
def code(n, pos, cuerpo, lib=True): return {"id": nid(n), "name": n, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos, "parameters": {"jsCode": (LIB + '\n' if lib else '') + cuerpo}}
def si(n, pos, expr):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(n + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
ENT = ["pid", "grupo_wa", "texto", "req_id", "paso", "plan_id"]
nodos = [
  {"id": nid('in'), "name": "Entrada", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.1, "position": [0, 200],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": k, "type": "string"} for k in ENT]}}},
  {"id": nid('cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 200], "executeOnce": True,
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid('c/' + k), "name": k, "value": v, "type": "string"} for k, v in
     [("activo", "false"), ("relay_url", "PEGAR_URL_DE_SALIDA_DEL_RELAY"), ("firma_clave", "PEGAR_EN_N8N")]]}, "options": {}},
   "notes": "activo = false hasta el paso B3 del pendiente 38 (relay /out expuesto y reanudado). firma_clave = FIRMA_CLAVE del relay (relay.D2), solo en n8n. El token va en la credencial «Sintonia relay salida (bearer)»."},
  code("Preparar (persona.js)", [440, 200], """
// ── Uso en n8n: sin número, sin nombre (los pone el relay), firmado con relay.D2 ──
const e = $('Entrada').first().json, c = $('Config').first().json;
return [{ json: PERSONA.preparar(e, c) }];
"""),
  si("¿Sale?", [660, 200], "$json.ok === true"),
  {"id": nid('out'), "name": "Relay /out", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [880, 100],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.relay_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
     "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.mensaje) }}",
     "options": {"response": {"response": {"fullResponse": True, "neverError": True}}, "timeout": 20000}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia relay salida (bearer)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True,
   "notes": "El relay deduplica por req_id (409): un reintento no manda dos veces."},
  code("Leer respuesta", [1100, 100], "const r = $input.first().json || {};\nreturn [{ json: PERSONA.leer(r.statusCode, r.body) }];"),
  {"id": nid('acc'), "name": "Anotar acción", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1320, 100],
   "parameters": {"resource": "row", "operation": "insert", "dataTableId": instancia.tabla("e15_acciones"),
     "columns": {"mappingMode": "defineBelow", "value": {
       "t": "={{ $now.toUTC().toISO() }}", "grupo_id": "", "plan_id": "={{ $('Entrada').first().json.plan_id || '' }}", "flujo": "persona",
       "etapa": "={{ REGISTRO_ETAPA }}", "tipo": "={{ $('Entrada').first().json.paso || '' }}", "resultado": "={{ $json.resultado }}", "causa": "={{ $json.motivo }}", "ref": "={{ $('Entrada').first().json.req_id }}"},
       "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "alwaysOutputData": True, "notes": "d3: una fila por intento, sin texto ni número. Lo frenado por la pausa del relay no entra a la base."},
  code("Resultado", [1540, 200], """// Lo que recibe el flujo que llamó
const p = $('Preparar (persona.js)').first().json;
if (!p.ok) return [{ json: { ok: false, error: p.error } }];
const r = $('Leer respuesta').first().json;
return [{ json: { ok: r.ok, error: r.ok ? '' : r.motivo, resultado: r.resultado } }];""", lib=False),
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -220],
   "parameters": {"width": 1100, "height": 200, "content":
     "## SW · Enviar a una persona (B1) · generado por `n8n/motor/construir-persona.py`; lógica en `motor/persona.js`\n"
     "Por `pid`: n8n nunca ve el número; el relay de salida v0.2 lo resuelve con `view=miembros_relay` (backend 2.11.0) y pone el nombre de pila en `@@NOMBRE@@` (d-acep.3). "
     "Lo usan W5 (`/retro` personal, n8n.N18) y `SW · Aceptación`. `activo = false` hasta B3 del pendiente 38. Devuelve `{ ok, error }`: con `persona_apagado`, quien llamó avisa a una persona como hoy. n = 0."}},
]
# La etapa de la acción, como en SW · Enviar (registro.js)
for n in nodos:
    if n["name"] == "Anotar acción":
        n["parameters"]["columns"]["value"]["etapa"] = "={{ (({ '/retro': 'cierre', '/aceptacion': 'entrada' })[$('Entrada').first().json.paso]) || 'otra' }}"
C = {}
def con(a, b, s=0):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= s: m.append([])
    m[s].append({"node": b, "type": "main", "index": 0})
con("Entrada", "Config"); con("Config", "Preparar (persona.js)"); con("Preparar (persona.js)", "¿Sale?")
con("¿Sale?", "Relay /out"); con("¿Sale?", "Resultado", 1); con("Relay /out", "Leer respuesta"); con("Leer respuesta", "Anotar acción"); con("Anotar acción", "Resultado")
sha = instancia.escribir(n8n / 'flujos' / 'sw-enviar-persona.json', {"name": "SW · Enviar a una persona", "nodes": nodos, "connections": C, "settings": AJ, "active": False, "pinData": {}})
print('✓ n8n/flujos/sw-enviar-persona.json (%d nodos, sha %s)' % (len(nodos), sha[:12]))
