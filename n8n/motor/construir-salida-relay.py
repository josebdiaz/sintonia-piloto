#!/usr/bin/env python3
"""B5 · paso B3 del pendiente 38: parcha `SW · Enviar mensaje` para que, con `salida_relay = true`, los TEXTOS se firmen con relay.D2
(`n8n/relay/firma.js`) y vayan a `POST /out` del relay de salida en vez de directo a Evolution. Con `salida_relay = false` (como queda)
todo sigue igual que hoy. Las encuestas siguen directo a Evolution: su id (`key.id`) hace falta para `e15_encuestas` y el relay
encola sin devolverlo. Correr DESPUÉS de construir-pausa.py y construir-registro.py. Uso: python3 n8n/motor/construir-salida-relay.py
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
FIRMA = js(n8n / 'relay' / 'firma.js')
E = 'sw-enviar-relay'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{E}/{n}'))
def si(n, pos, expr):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(n + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
ruta = n8n / 'flujos' / 'sw-enviar-mensaje.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
NUEVOS = ["¿Por el relay?", "Firmar (firma.js)", "Enviar al relay (/out)", "¿Relay aceptó?"]
d["nodes"] = [n for n in d["nodes"] if n["name"] not in NUEVOS]
for k in NUEVOS: d["connections"].pop(k, None)
d["connections"]["¿Hay texto?"]["main"][0] = [{"node": "Enviar al grupo (Evolution)", "type": "main", "index": 0}]   # cableado de hoy
cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
cfg[:] = [a for a in cfg if a["name"] not in ("salida_relay", "relay_url", "firma_clave")] + [
  {"id": "c6", "name": "salida_relay", "value": "false", "type": "string"},
  {"id": "c7", "name": "relay_url", "value": "PEGAR_URL_DE_SALIDA_DEL_RELAY", "type": "string"},
  {"id": "c8", "name": "firma_clave", "value": "PEGAR_EN_N8N", "type": "string"}]
ev = next(n for n in d["nodes"] if n["name"] == "Enviar al grupo (Evolution)"); x, y = ev["position"]
d["nodes"] += [
  si("¿Por el relay?", [x, y - 220], "String($('Config').first().json.salida_relay) === 'true'"),
  {"id": nid('firmar'), "name": "Firmar (firma.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [x + 220, y - 300],
   "parameters": {"jsCode": FIRMA + """
// ── Uso en n8n: relay.D2. Se firma el texto exacto que sale, el grupo y el req_id; si algo cambia después, el relay no lo deja salir ──
const c = $('Config').first().json, e = $('Entrada').first().json;
const req_id = String(e.req_id || ('e15_' + String(e.plan_id || 'sin_plan') + '_' + String(e.paso || 'msg').replace(/[^\\w-]+/g, '') + '_' + Date.now())).slice(0, 120);
const m = { req_id, grupo: $('Preparar envío').first().json.grupo, tipo: 'texto', texto: String(e.texto || '') };
m.firma = FIRMA.firmar(m, String(c.firma_clave || ''));   // sin clave (o PEGAR_…) lanza error: falla cerrado
return [{ json: m }];"""}, "onError": "continueErrorOutput"},
  {"id": nid('out'), "name": "Enviar al relay (/out)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [x + 440, y - 300],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.relay_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
     "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json) }}",
     "options": {"response": {"response": {"fullResponse": True, "neverError": True}}, "timeout": 20000}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia relay salida (bearer)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True},
  si("¿Relay aceptó?", [x + 660, y - 300], "[202, 409].includes(Number($json.statusCode))"),
]
d["connections"]["¿Hay texto?"]["main"][0] = [{"node": "¿Por el relay?", "type": "main", "index": 0}]
d["connections"]["¿Por el relay?"] = {"main": [[{"node": "Firmar (firma.js)", "type": "main", "index": 0}], [{"node": "Enviar al grupo (Evolution)", "type": "main", "index": 0}]]}
d["connections"]["Firmar (firma.js)"] = {"main": [[{"node": "Enviar al relay (/out)", "type": "main", "index": 0}], [{"node": "Avisar: envío fallido", "type": "main", "index": 0}]]}
d["connections"]["Enviar al relay (/out)"] = {"main": [[{"node": "¿Relay aceptó?", "type": "main", "index": 0}]]}
d["connections"]["¿Relay aceptó?"] = {"main": [[{"node": "¿Es encuesta?", "type": "main", "index": 0}], [{"node": "Avisar: envío fallido", "type": "main", "index": 0}]]}
nota = next(n for n in d["nodes"] if n["name"] == "Nota")
txt = nota["parameters"]["content"].split("\n\n**Relay (B5)")[0]
nota["parameters"]["content"] = txt + ("\n\n**Relay (B5, paso B3 del pendiente 38)** (`n8n/motor/construir-salida-relay.py`): con `salida_relay = true`, el texto se firma (relay.D2) "
  "y va a `/out` del relay; las encuestas siguen directo (hace falta su id para `e15_encuestas`). Con `false`, todo igual que hoy. "
  "**No encender** hasta que el relay devuelva el id de cada texto enviado: sin él no queda en `e15_enviados` y E15-00 lo tomaría como escrito a mano (pausa.P2).")
instancia.escribir(ruta, d)
print('✓ SW · Enviar con la salida por el relay (apagada): %d nodos' % len(d["nodes"]))
