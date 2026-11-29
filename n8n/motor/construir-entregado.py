#!/usr/bin/env python3
"""relay.D4 · genera `SW · Entregado` (n8n/flujos/sw-entregado.json) desde motor/entregado.js. v0.1, 29/11/2026. n = 0.
Decisión del equipo (29/11): el relay de salida «avisa» cada entrega con el id que WhatsApp le dio al mensaje. Este flujo:
  · anota el id en `e15_enviados` (pausa.P2: así E15-00 sabe que el texto lo mandó el motor y no una persona del equipo);
  · si es encuesta, le pone `encuesta_id` a la fila que `SW · Enviar` reservó por `req_id` en `e15_encuestas`;
  · si el relay no trajo id, avisa a una persona (sin texto): ese mensaje pausará el grupo por pausa.P2 y hay que revisarlo.
Webhook POST `sintonia-e15-entregado` con la credencial de cabecera «Sintonia relay entregado (header)» (x-sintonia-relay =
ENTREGADO_TOKEN del relay). Se publica ANTES de encender `salida_relay`. Uso: python3 n8n/motor/construir-entregado.py
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB = js(raiz / 'entregado.js')
AJ = {"errorWorkflow": instancia.FLUJOS["SW · Errores del motor"], "executionOrder": "v1", "timezone": "America/Bogota",
      "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
F = 'sw-entregado'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{F}/{n}'))
def si(n, pos, expr):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(n + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def responder(n, pos, code, cuerpo):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.respondToWebhook", "typeVersion": 1.1, "position": pos,
            "parameters": {"respondWith": "json", "responseBody": cuerpo, "options": {"responseCode": code}}}
nodos = [
  {"id": nid('wh'), "name": "Relay (entregado)", "type": "n8n-nodes-base.webhook", "typeVersion": 2, "position": [0, 200], "webhookId": nid('webhook'),
   "parameters": {"httpMethod": "POST", "path": "sintonia-e15-entregado", "authentication": "headerAuth", "responseMode": "responseNode", "options": {}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia relay entregado (header)"}}},
  {"id": nid('leer'), "name": "Leer aviso (entregado.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [220, 200],
   "parameters": {"jsCode": LIB + """
// ── Uso en n8n: solo el cuerpo; nada de cabeceras ni IP. Sin texto, número ni nombre ──
return [{ json: ENTREGADO.leer($('Relay (entregado)').first().json.body) }];"""}},
  si("¿Aviso válido?", [440, 200], "$json.ok === true"),
  si("¿Trae id?", [660, 100], "$json.sin_id !== true"),
  si("¿Al grupo?", [880, 0], "!!$json.fila_enviados"),
  {"id": nid('env'), "name": "Anotar en e15_enviados", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1100, -60],
   "parameters": {"resource": "row", "operation": "insert", "dataTableId": instancia.tabla("e15_enviados", "list"),
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $('Leer aviso (entregado.js)').first().json.fila_enviados." + k + " }}" for k in ("id_mensaje", "grupo_wa", "paso", "t")},
                 "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "alwaysOutputData": True, "notes": "pausa.P2: E15-00 busca aquí el id (dos miradas, a los 10 y a los 20 s). Sin texto."},
  si("¿Es encuesta?", [1320, -60], "!!$('Leer aviso (entregado.js)').first().json.encuesta"),
  {"id": nid('enc'), "name": "Poner id a la encuesta", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1540, -140],
   "parameters": {"resource": "row", "operation": "update", "dataTableId": instancia.tabla("e15_encuestas", "list"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "req_id", "condition": "eq", "keyValue": "={{ $('Leer aviso (entregado.js)').first().json.encuesta.req_id }}"}]},
     "columns": {"mappingMode": "defineBelow", "value": {
       "encuesta_id": "={{ $('Leer aviso (entregado.js)').first().json.encuesta.encuesta_id }}",
       "t_envio": "={{ $('Leer aviso (entregado.js)').first().json.encuesta.t_envio }}"}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "alwaysOutputData": True, "notes": "La fila la reservó SW · Enviar («Reservar encuesta») antes de mandarla al relay."},
  responder("Listo (200)", [1760, 0], 200, '={{ JSON.stringify({ ok: true }) }}'),
  {"id": nid('aviso'), "name": "Avisar: entrega sin id", "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": [880, 220],
   "parameters": {"source": "database", "workflowId": instancia.flujo_ref("SW · Avisar revisor"),
     "workflowInputs": {"mappingMode": "defineBelow", "value": {
       "plan_id": "", "codigo": "relay_entrega_sin_id",
       "motivo": "={{ 'El relay entregó ' + $('Leer aviso (entregado.js)').first().json.req_id + ' sin id: E15-00 lo tomará como escrito a mano y pausará el grupo. Revisar y reanudar.' }}"},
       "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in ("plan_id", "motivo", "codigo")]},
     "options": {"waitForSubWorkflow": False}}, "onError": "continueRegularOutput"},
  responder("Rechazado (400)", [660, 340], 400, "={{ JSON.stringify({ ok: false, motivo: $json.motivo }) }}"),
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -260],
   "parameters": {"width": 640, "height": 220, "content": "## SW · Entregado (relay.D4, v0.1)\n"
     "El relay de salida (≥ v0.3) avisa aquí cada mensaje que Evolution entregó, con el id que le dio WhatsApp. **Sin texto, número ni nombre** "
     "(`entregado.js` rechaza cualquier otro campo).\n\n1. Anota el id en `e15_enviados` (pausa.P2).\n2. Si es encuesta, le pone `encuesta_id` a la fila reservada por `req_id` en `e15_encuestas`.\n"
     "3. Sin id → avisa a una persona.\n\nPublicar **antes** de encender `salida_relay` en `SW · Enviar`. Credencial: «Sintonia relay entregado (header)», cabecera `x-sintonia-relay`."}},
]
C = {
  "Relay (entregado)": {"main": [[{"node": "Leer aviso (entregado.js)", "type": "main", "index": 0}]]},
  "Leer aviso (entregado.js)": {"main": [[{"node": "¿Aviso válido?", "type": "main", "index": 0}]]},
  "¿Aviso válido?": {"main": [[{"node": "¿Trae id?", "type": "main", "index": 0}], [{"node": "Rechazado (400)", "type": "main", "index": 0}]]},
  "¿Trae id?": {"main": [[{"node": "¿Al grupo?", "type": "main", "index": 0}], [{"node": "Avisar: entrega sin id", "type": "main", "index": 0}]]},
  "Avisar: entrega sin id": {"main": [[{"node": "Listo (200)", "type": "main", "index": 0}]]},
  "¿Al grupo?": {"main": [[{"node": "Anotar en e15_enviados", "type": "main", "index": 0}], [{"node": "Listo (200)", "type": "main", "index": 0}]]},
  "Anotar en e15_enviados": {"main": [[{"node": "¿Es encuesta?", "type": "main", "index": 0}]]},
  "¿Es encuesta?": {"main": [[{"node": "Poner id a la encuesta", "type": "main", "index": 0}], [{"node": "Listo (200)", "type": "main", "index": 0}]]},
  "Poner id a la encuesta": {"main": [[{"node": "Listo (200)", "type": "main", "index": 0}]]},
}
sha = instancia.escribir(n8n / 'flujos' / 'sw-entregado.json', {"name": "SW · Entregado", "nodes": nodos, "connections": C, "settings": AJ, "active": False, "pinData": {}})
print('✓ SW · Entregado: %d nodos · sha %s' % (len(nodos), sha[:12]))
