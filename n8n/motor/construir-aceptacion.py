#!/usr/bin/env python3
"""B3 · genera `SW · Aceptación` (n8n/flujos/sw-aceptacion.json) desde motor/aceptacion.js y agrega su paso a `SW · Reloj`
(interruptor `aceptacion = false`). Lee view=motor (backend 2.11.0).
v0.2 (29/11, D8, dec. equipo): textos acep.M1–M4 y salida sola con `enviar_solo = true`: los dos mensajes van a quien organiza por
`SW · Enviar a una persona` (persona.js v0.2, `grupo_wa` = g_…), el relay de salida v0.3 los acepta sin grupo de WhatsApp y el backend
2.12.0 solo le da al relay el número de quien organiza mientras el grupo recluta. Con `enviar_solo = false` (como queda) o si algo falla,
avisa a una persona con el texto listo, como hoy. Correr DESPUÉS de construir-reloj.py. Uso: python3 n8n/motor/construir-aceptacion.py
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB = js(raiz / 'aceptacion.js')
BACKEND = re.search(r'^BACKEND\s*=\s*"([^"]+)"', (raiz / 'construir-w1.py').read_text(encoding='utf-8'), re.M).group(1)
AJ = {"errorWorkflow": instancia.FLUJOS["SW · Errores del motor"], "executionOrder": "v1", "timezone": "America/Bogota",
      "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
F = 'sw-aceptacion'
def nid(n, f=F): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{f}/{n}'))
def si(n, pos, expr, f=F):
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(n + 'c', f), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def sub(n, pos, flujo, valores, modo="each", f=F):
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": pos,
      "parameters": {"source": "database", "workflowId": instancia.flujo_ref(flujo), "mode": modo,
        "workflowInputs": {"mappingMode": "defineBelow", "value": valores, "matchingColumns": [],
          "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in valores]},
        "options": {"waitForSubWorkflow": True}}, "onError": "continueRegularOutput", "alwaysOutputData": True}
CFG = [("activo", "true"), ("backend_url", BACKEND), ("textos", "acep"), ("max_recordatorios", "3"), ("intervalo_min", "120"), ("grupos_prueba", ""), ("enviar_solo", "false")]
nodos = [
  {"id": nid('in'), "name": "Desde SW · Reloj", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.1, "position": [0, 200],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": "origen", "type": "string"}]}}},
  {"id": nid('cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 200], "executeOnce": True,
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid('c/' + k), "name": k, "value": v, "type": "string"} for k, v in CFG]}, "options": {}},
   "notes": "textos = acep (acep.M1–M4, D8, dec. equipo 29/11; diferencia declarada con E1, que usa el texto de la consola 2.16.0) o consola. max 3 (d-acep.1), sin horario (d-acep.2). grupos_prueba: códigos g_… en modo prueba que sí entran. enviar_solo = true solo con el relay de salida ≥ v0.3, el backend ≥ 2.12.0 y SW · Enviar a una persona activo."},
  {"id": nid('motor'), "name": "Grupos (view=motor)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [440, 200],
   "parameters": {"method": "GET", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
     "sendQuery": True, "queryParameters": {"parameters": [{"name": "view", "value": "motor"}]},
     "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
   "credentials": {"httpCustomAuth": {"id": "wENvHiRm2KwdjAQ2", "name": "Sintonia MOTOR_KEY (qs)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True},
  {"id": nid('leer'), "name": "Leer e15_aceptacion", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [660, 200],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": instancia.tabla("e15_aceptacion"), "returnAll": True},
   "alwaysOutputData": True, "executeOnce": True, "onError": "continueRegularOutput"},
  {"id": nid('dec'), "name": "Decidir (aceptacion.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [880, 200],
   "parameters": {"jsCode": LIB + """
// ── Uso en n8n: copia E1 (2 h, reclutando, faltan); máximo 3; sin nombres ni números ──
const c = $('Config').first().json;
if (String(c.activo) !== 'true') return [{ json: { saltar: true } }];
const filas = $('Leer e15_aceptacion').all().map(i => i.json).filter(f => f && f.grupo_id);
const p = ACEPTACION.pendientes({ motor: $('Grupos (view=motor)').first().json, filas, cfg: c });
return p.length ? p.map(x => ({ json: x })) : [{ json: { saltar: true } }];"""}},
  si("¿Toca?", [1100, 200], "$json.saltar !== true"),
  {"id": nid('marca'), "name": "Marcar en e15_aceptacion", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1320, 120],
   "parameters": {"resource": "row", "operation": "upsert", "dataTableId": instancia.tabla("e15_aceptacion"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "grupo_id", "condition": "eq", "keyValue": "={{ $json.grupo_id }}"}]},
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $json.marca." + k + " }}" for k in ["grupo_id", "n_recordatorios", "t_ultimo"]}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "notes": "La marca va antes del aviso: si el aviso falla, no se repite cada 30 min."},
  {"id": nid('ev'), "name": "recordatorio_org (backend)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [1540, 120],
   "parameters": {"method": "POST", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
     "sendBody": True, "contentType": "json", "specifyBody": "json",
     "jsonBody": "={{ JSON.stringify({ action: 'evento', tipo: 'recordatorio_org', grupo_id: $('Decidir (aceptacion.js)').item.json.grupo_id, nota: (String($('Config').first().json.enviar_solo) === 'true' ? 'sale_solo_' : 'aviso_a_persona_') + $('Decidir (aceptacion.js)').item.json.n, req_id: $('Decidir (aceptacion.js)').item.json.req_id }) }}",
     "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
   "credentials": instancia.CRED["motor_body"], "onError": "continueRegularOutput", "alwaysOutputData": True, "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 3000,
   "notes": "Deja rastro en el backend (en E1 el recordatorio solo queda en el navegador del mago, aceptacion.md §2). nota = aviso_a_persona_N mientras no salga solo."},
  si("¿Sale solo?", [1760, 120], "String($('Config').first().json.enviar_solo) === 'true'"),
  {"id": nid('msjs'), "name": "Mensajes a quien organiza", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1980, 0],
   "parameters": {"jsCode": """// Un ítem por mensaje (acep.M1/M2 y luego el texto para reenviar, M3/M4), en orden: el relay los saca por el carril de esa persona
return $input.all().flatMap((it, k) => { const d = $('Decidir (aceptacion.js)').itemMatching(k).json;
  return d.mensajes.map((m, i) => ({ json: { pid: d.pid, grupo_wa: d.grupo_id, texto: m.texto, req_id: d.req_id + '_' + i, paso: '/aceptacion', plan_id: '', id: m.id, grupo_id: d.grupo_id } })); });"""}},
  sub("SW · Enviar a una persona", [2200, 0], "SW · Enviar a una persona",
      {k: "={{ $json." + k + " }}" for k in ("pid", "grupo_wa", "texto", "req_id", "paso", "plan_id")}),
  {"id": nid('todo'), "name": "¿Salieron todos?", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [2420, 0],
   "parameters": {"jsCode": """// Si uno no salió (relay apagado, pausa o rechazo), una persona lo manda a mano como hoy
const malos = $input.all().filter(i => !(i.json && i.json.ok));
const d = $('Decidir (aceptacion.js)').first().json;
return malos.length ? [{ json: { fallo: true, motivo: malos.map(i => i.json.error || 'sin_respuesta').join(','), grupo_id: d.grupo_id } }] : [];"""}},
  sub("Avisar revisor: aceptación no salió", [2640, 0], "SW · Avisar revisor",
      {"plan_id": "", "motivo": "={{ 'El recordatorio de aceptación no salió solo (' + $json.motivo + '). ' + $('Decidir (aceptacion.js)').first().json.aviso + '. Texto listo: «' + $('Decidir (aceptacion.js)').first().json.mensajes.map(m => m.texto.split('@@NOMBRE@@').join('(nombre)')).join('» · «') + '»' }}",
       "codigo": "aceptacion_no_salio"}),
  sub("Avisar revisor: aceptación", [1980, 200], "SW · Avisar revisor",
      {"plan_id": "", "motivo": "={{ $('Decidir (aceptacion.js)').item.json.aviso + '. Texto listo: «' + $('Decidir (aceptacion.js)').item.json.mensajes.map(m => m.texto.split('@@NOMBRE@@').join('(nombre)')).join('» · «') + '»' }}",
       "codigo": "aceptacion_recordatorio"}),
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -200],
   "parameters": {"width": 1200, "height": 220, "content":
     "## SW · Aceptación (B3; acep.M1–M4, d-acep.1–5) · generado por `n8n/motor/construir-aceptacion.py`; lógica en `motor/aceptacion.js`\n"
     "La llama `SW · Reloj` con `aceptacion = true` (hoy false). Lee view=motor (backend 2.11.0): grupos E1.5 en `reclutando` con faltantes y 2 h sin novedad; máximo 3 por grupo. "
     "Deja `recordatorio_org` en el backend. Con `enviar_solo = true` (v0.2, D8) manda acep.M1/M2 y el texto para reenviar (M3/M4) a quien organiza por `SW · Enviar a una persona`; "
     "si no sale o con `enviar_solo = false`, **avisa a una persona con el texto listo** (carril 3, sus minutos van a «Mago in»). Necesita backend ≥ 2.12.0 y relay de salida ≥ v0.3. Tabla `e15_aceptacion`. n = 0."}},
]
C = {}
def con(a, b, s=0, C=C):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= s: m.append([])
    m[s].append({"node": b, "type": "main", "index": 0})
for a, b in [("Desde SW · Reloj", "Config"), ("Config", "Grupos (view=motor)"), ("Grupos (view=motor)", "Leer e15_aceptacion"), ("Leer e15_aceptacion", "Decidir (aceptacion.js)"),
             ("Decidir (aceptacion.js)", "¿Toca?"), ("Marcar en e15_aceptacion", "recordatorio_org (backend)"), ("recordatorio_org (backend)", "¿Sale solo?"),
             ("Mensajes a quien organiza", "SW · Enviar a una persona"), ("SW · Enviar a una persona", "¿Salieron todos?"), ("¿Salieron todos?", "Avisar revisor: aceptación no salió")]:
    con(a, b)
con("¿Sale solo?", "Mensajes a quien organiza"); con("¿Sale solo?", "Avisar revisor: aceptación", 1)
con("¿Toca?", "Marcar en e15_aceptacion")
sha = instancia.escribir(n8n / 'flujos' / 'sw-aceptacion.json', {"name": "SW · Aceptación", "nodes": nodos, "connections": C, "settings": AJ, "active": False, "pinData": {}})
print('✓ n8n/flujos/sw-aceptacion.json (%d nodos, sha %s)' % (len(nodos), sha[:12]))

# ── SW · Reloj: paso de la aceptación, apagado ──
R = 'sw-reloj'
ruta = n8n / 'flujos' / 'sw-reloj.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
d["nodes"] = [n for n in d["nodes"] if n["name"] not in ("¿Aceptación?", "SW · Aceptación")]
for k in ("¿Aceptación?", "SW · Aceptación"): d["connections"].pop(k, None)
cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
cfg[:] = [a for a in cfg if a["name"] != "aceptacion"] + [{"id": nid('c/aceptacion', R), "name": "aceptacion", "value": "false", "type": "string"}]
d["nodes"] += [si("¿Aceptación?", [3300, 0], "String($('Config').first().json.aceptacion) === 'true'", f=R),
               sub("SW · Aceptación", [3520, -100], "SW · Aceptación", {"origen": "reloj"}, modo="once", f=R)]
d["nodes"][-1]["id"] = nid("SW · Aceptación", R)
c = d["connections"].setdefault("¿Parada?", {"main": [[]]})["main"]
while len(c) < 2: c.append([])
c[1] = [x for x in c[1] if x["node"] != "¿Aceptación?"] + [{"node": "¿Aceptación?", "type": "main", "index": 0}]
cp = d["connections"].setdefault("SW · Parada E1.5", {"main": [[]]})["main"]
cp[0] = [x for x in cp[0] if x["node"] != "¿Aceptación?"] + [{"node": "¿Aceptación?", "type": "main", "index": 0}]
d["connections"]["¿Aceptación?"] = {"main": [[{"node": "SW · Aceptación", "type": "main", "index": 0}]]}
instancia.escribir(ruta, d)
print('✓ SW · Reloj con el paso de la aceptación (apagado): %d nodos' % len(d["nodes"]))
