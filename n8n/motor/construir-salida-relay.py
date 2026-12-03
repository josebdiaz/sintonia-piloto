#!/usr/bin/env python3
"""B5 · paso B3 del pendiente 38: parcha `SW · Enviar mensaje` para que, con `salida_relay = true`, los textos Y las encuestas se
firmen con relay.D2 (`n8n/relay/firma.js`) y vayan a `POST /out` del relay de salida en vez de directo a Evolution. Con
`salida_relay = false` (como queda) todo sigue igual que hoy.
v0.2 (29/11, relay.D4 = «que avise», dec. equipo): el relay encola y no conoce el id del mensaje hasta que Evolution responde. Ahora lo
avisa a `SW · Entregado` (n8n/motor/construir-entregado.py), que anota `e15_enviados` y completa `e15_encuestas`. Por eso:
  · la encuesta también va por el relay (mismo carril del grupo: sale después de su texto, no antes);
  · antes de mandarla, aquí se RESERVA su fila en `e15_encuestas` con `req_id` y `encuesta_id` vacío (pregunta, opciones y huellas);
    `SW · Entregado` le pone el id. Si el relay la rechaza, la reserva se borra.
  · el `paso` viaja al relay y vuelve en el aviso (sin texto).
v0.3 (3/12, pendiente 69, hallazgo 1 del verificador · n8n.N20): «Entrada» recibe `req_id`. W0, W1 y W3 lo mandan fijo por mensaje;
  sin él, el respaldo ya no usa la hora: es fijo por plan, paso, grupo y contenido (el mismo mensaje da el mismo req_id), así que un
  «Retry» o un formulario enviado dos veces recibe 409 del relay y sale una sola vez. Los HTTP al relay reintentan solos (deduplica).
Correr DESPUÉS de construir-pausa.py y construir-registro.py. Uso: python3 n8n/motor/construir-salida-relay.py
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
NUEVOS = ["¿Por el relay?", "Firmar (firma.js)", "Enviar al relay (/out)", "¿Relay aceptó?",
          "¿Encuesta por el relay?", "Firmar encuesta (firma.js)", "Reservar encuesta", "Enviar encuesta al relay (/out)",
          "¿Relay aceptó la encuesta?", "Borrar reserva de la encuesta"]
d["nodes"] = [n for n in d["nodes"] if n["name"] not in NUEVOS]
for k in NUEVOS: d["connections"].pop(k, None)
d["connections"]["¿Hay texto?"]["main"][0] = [{"node": "Enviar al grupo (Evolution)", "type": "main", "index": 0}]   # cableado de hoy
d["connections"]["¿Es encuesta?"]["main"][0] = [{"node": "Enviar encuesta (Evolution)", "type": "main", "index": 0}]
ent = next(n for n in d["nodes"] if n["name"] == "Entrada")["parameters"]["workflowInputs"]["values"]
if not any(v["name"] == "req_id" for v in ent): ent.append({"name": "req_id", "type": "string"})   # v0.3 · pendiente 69
cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
cfg[:] = [a for a in cfg if a["name"] not in ("salida_relay", "relay_url", "firma_clave")] + [
  {"id": "c6", "name": "salida_relay", "value": "false", "type": "string"},
  {"id": "c7", "name": "relay_url", "value": "PEGAR_URL_DE_SALIDA_DEL_RELAY", "type": "string"},
  {"id": "c8", "name": "firma_clave", "value": "PEGAR_EN_N8N", "type": "string"}]
# v0.3 · req_id fijo: el del llamador o, sin él, uno que sale del contenido (nunca de la hora)
REQ = ("""
// pendiente 69 (n8n.N20): mismo mensaje → mismo req_id. Sin el del llamador, sale de plan, paso, grupo y contenido (sin la hora)
function reqFijo(e, grupo, contenido) {
  if (String(e.req_id || '').trim()) return String(e.req_id).trim().slice(0, 112);
  const h = require('crypto').createHash('sha256').update(String(grupo) + '\\n' + String(contenido), 'utf8').digest('hex').slice(0, 16);
  return ('e15_' + String(e.plan_id || 'sin_plan') + '_' + String(e.paso || 'msg') + '_' + h).replace(/[^\\w.:-]+/g, '-').slice(0, 112);
}""")
ev = next(n for n in d["nodes"] if n["name"] == "Enviar al grupo (Evolution)"); x, y = ev["position"]
d["nodes"] += [
  si("¿Por el relay?", [x, y - 220], "String($('Config').first().json.salida_relay) === 'true'"),
  {"id": nid('firmar'), "name": "Firmar (firma.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [x + 220, y - 300],
   "parameters": {"jsCode": FIRMA + REQ + """
// ── Uso en n8n: relay.D2. Se firma el texto exacto que sale, el grupo y el req_id; si algo cambia después, el relay no lo deja salir ──
const c = $('Config').first().json, e = $('Entrada').first().json;
const grupo = $('Preparar envío').first().json.grupo, texto = String(e.texto || '');
const m = { req_id: reqFijo(e, grupo, texto), grupo, tipo: 'texto', texto, paso: String(e.paso || '') };
m.firma = FIRMA.firmar(m, String(c.firma_clave || ''));   // sin clave (o PEGAR_…) lanza error: falla cerrado
return [{ json: m }];"""}, "onError": "continueErrorOutput"},
  {"id": nid('out'), "name": "Enviar al relay (/out)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [x + 440, y - 300],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.relay_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
     "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json) }}",
     "options": {"response": {"response": {"fullResponse": True, "neverError": True}}, "timeout": 20000}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia relay salida (bearer)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True,
   "retryOnFail": True, "maxTries": 3, "waitBetweenTries": 5000},   # v0.3: el relay deduplica por req_id (409)
  si("¿Relay aceptó?", [x + 660, y - 300], "[202, 409].includes(Number($json.statusCode))"),
]
d["connections"]["¿Hay texto?"]["main"][0] = [{"node": "¿Por el relay?", "type": "main", "index": 0}]
d["connections"]["¿Por el relay?"] = {"main": [[{"node": "Firmar (firma.js)", "type": "main", "index": 0}], [{"node": "Enviar al grupo (Evolution)", "type": "main", "index": 0}]]}
d["connections"]["Firmar (firma.js)"] = {"main": [[{"node": "Enviar al relay (/out)", "type": "main", "index": 0}], [{"node": "Avisar: envío fallido", "type": "main", "index": 0}]]}
d["connections"]["Enviar al relay (/out)"] = {"main": [[{"node": "¿Relay aceptó?", "type": "main", "index": 0}]]}
d["connections"]["¿Relay aceptó?"] = {"main": [[{"node": "¿Es encuesta?", "type": "main", "index": 0}], [{"node": "Avisar: envío fallido", "type": "main", "index": 0}]]}
# ── v0.2 · la encuesta por el relay (relay.D4) ──
ee = next(n for n in d["nodes"] if n["name"] == "Enviar encuesta (Evolution)"); ex, ey = ee["position"]
ge = next(n for n in d["nodes"] if n["name"] == "Guardar encuesta")
reserva = json.loads(json.dumps(ge["parameters"]))
col = reserva["columns"]["value"]
col["encuesta_id"] = ""                                           # la pone SW · Entregado con el id que devuelve Evolution
col["req_id"] = "={{ $('Firmar encuesta (firma.js)').first().json.req_id }}"
col["t_envio"] = ""
d["nodes"] += [
  si("¿Encuesta por el relay?", [ex, ey - 220], "String($('Config').first().json.salida_relay) === 'true'"),
  {"id": nid('firmar_enc'), "name": "Firmar encuesta (firma.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [ex + 220, ey - 300],
   "parameters": {"jsCode": FIRMA + REQ + """
// ── Uso en n8n: relay.D2 + relay.D4. La encuesta va por el mismo carril del grupo que su texto; el id lo avisa el relay a SW · Entregado ──
const c = $('Config').first().json, e = $('Entrada').first().json, v = $('Validar encuesta').first().json;
const grupo = $('Preparar envío').first().json.grupo;
const base = reqFijo(e, grupo, JSON.stringify([v.poll.name, v.poll.values, v.poll.selectableCount]));
const m = { req_id: base + '_enc', grupo, tipo: 'encuesta', paso: String(e.paso || ''),
  encuesta: { pregunta: v.poll.name, opciones: v.poll.values, multiple: v.poll.selectableCount > 1 } };
m.firma = FIRMA.firmar(m, String(c.firma_clave || ''));   // sin clave lanza error: falla cerrado
return [{ json: m }];"""}, "onError": "continueErrorOutput"},
  {"id": nid('reserva'), "name": "Reservar encuesta", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [ex + 440, ey - 300],
   "parameters": reserva, "onError": "continueErrorOutput",
   "notes": "relay.D4: la fila queda antes de que salga, con req_id y sin encuesta_id. SW · Entregado le pone el id. Requiere la columna req_id en e15_encuestas."},
  {"id": nid('out_enc'), "name": "Enviar encuesta al relay (/out)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [ex + 660, ey - 300],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.relay_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
     "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": "={{ JSON.stringify($('Firmar encuesta (firma.js)').first().json) }}",
     "options": {"response": {"response": {"fullResponse": True, "neverError": True}}, "timeout": 20000}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia relay salida (bearer)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True,
   "retryOnFail": True, "maxTries": 3, "waitBetweenTries": 5000},   # v0.3: el relay deduplica por req_id (409)
  si("¿Relay aceptó la encuesta?", [ex + 880, ey - 300], "[202, 409].includes(Number($json.statusCode))"),
  {"id": nid('borrar_res'), "name": "Borrar reserva de la encuesta", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [ex + 1100, ey - 200],
   "parameters": {"resource": "row", "operation": "deleteRows", "dataTableId": instancia.tabla("e15_encuestas", "list"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "req_id", "condition": "eq", "keyValue": "={{ $('Firmar encuesta (firma.js)').first().json.req_id }}"}]}},
   "onError": "continueRegularOutput", "alwaysOutputData": True},
]
d["connections"]["¿Es encuesta?"]["main"][0] = [{"node": "¿Encuesta por el relay?", "type": "main", "index": 0}]
d["connections"]["¿Encuesta por el relay?"] = {"main": [[{"node": "Firmar encuesta (firma.js)", "type": "main", "index": 0}], [{"node": "Enviar encuesta (Evolution)", "type": "main", "index": 0}]]}
d["connections"]["Firmar encuesta (firma.js)"] = {"main": [[{"node": "Reservar encuesta", "type": "main", "index": 0}], [{"node": "Avisar: envío fallido", "type": "main", "index": 0}]]}
d["connections"]["Reservar encuesta"] = {"main": [[{"node": "Enviar encuesta al relay (/out)", "type": "main", "index": 0}], [{"node": "Avisar: envío fallido", "type": "main", "index": 0}]]}
d["connections"]["Enviar encuesta al relay (/out)"] = {"main": [[{"node": "¿Relay aceptó la encuesta?", "type": "main", "index": 0}]]}
d["connections"]["¿Relay aceptó la encuesta?"] = {"main": [[{"node": "¿Registrar evento?", "type": "main", "index": 0}], [{"node": "Borrar reserva de la encuesta", "type": "main", "index": 0}]]}
d["connections"]["Borrar reserva de la encuesta"] = {"main": [[{"node": "Avisar: envío fallido", "type": "main", "index": 0}]]}
nota = next(n for n in d["nodes"] if n["name"] == "Nota")
txt = nota["parameters"]["content"].split("\n\n**Relay (B5)")[0]
nota["parameters"]["content"] = txt + ("\n\n**Relay (B5, paso B3 del pendiente 38)** (`n8n/motor/construir-salida-relay.py`): con `salida_relay = true`, el texto se firma (relay.D2) "
  "y va a `/out` del relay; la encuesta también, con su fila reservada en `e15_encuestas` (`req_id`, sin id). Con `false`, todo igual que hoy. "
  "**relay.D4 (v0.2):** el relay avisa cada entrega a `SW · Entregado` con el id del mensaje; ese flujo anota `e15_enviados` y le pone el id a la encuesta. "
  "Encender solo con `SW · Entregado` publicado, la columna `req_id` en `e15_encuestas` y el relay ≥ v0.3.")
instancia.escribir(ruta, d)
print('✓ SW · Enviar con la salida por el relay v0.2 (apagada, con la encuesta): %d nodos' % len(d["nodes"]))
