#!/usr/bin/env python3
"""A7 · d6 en W5 (n8n.N19). Genera `SW · Pulso de quien atiende` (formulario NASA-TLX sin SUS, d6.4) y parcha W5 con la rama
que avisa, una vez por plan y aunque el plan se caiga, a quien atendió los escalamientos: «Mago in» = minutos declarados por plan
con los de reloj al lado (d6.1 = A). Lógica en motor/pulso.js. Correr DESPUÉS de construir-continuidad.py (que rehace W5).
Uso: python3 n8n/motor/construir-pulso.py
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB = js(raiz / 'pulso.js')
AJUSTES = {"errorWorkflow": instancia.FLUJOS["SW · Errores del motor"], "executionOrder": "v1", "timezone": "America/Bogota",
           "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
def nid(f, n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{f}/{n}'))
def si(f, n, pos, expr):
    return {"id": nid(f, n), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(f, n + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def code(f, n, pos, cuerpo, lib=True):
    return {"id": nid(f, n), "name": n, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos, "parameters": {"jsCode": (LIB + '\n' if lib else '') + cuerpo}}

# ── 1 · SW · Pulso de quien atiende (formulario) ─────────────────────────────────────────────────────────────
F = 'sw-pulso'
TLX = [("mental", "Exigencia mental: ¿cuánto tuviste que pensar, decidir y recordar?"), ("fisica", "Exigencia física: ¿cuánta actividad física requirió?"),
       ("temporal", "Exigencia temporal: ¿cuánta prisa sentiste?"), ("desempeno", "Desempeño: ¿qué tan bien crees que lo hiciste? (0 = muy bien, 100 = muy mal)"),
       ("esfuerzo", "Esfuerzo: ¿cuánto te costó lograrlo?"), ("frustracion", "Frustración: ¿qué tan irritado o estresado te sentiste?")]
campos = [{"fieldType": "hiddenField", "fieldName": "plan_id"}, {"fieldLabel": "Tu alias", "placeholder": "Sin números", "requiredField": True}]
campos += [{"fieldLabel": t, "fieldName": "tlx_" + k, "fieldType": "number", "requiredField": True, "placeholder": "0 a 100"} for k, t in TLX]
campos += [{"fieldLabel": "Comentario", "fieldName": "comentario", "fieldType": "textarea", "placeholder": "Opcional. Sin nombres ni números"}]
nodos = [
  {"id": nid(F, 'form'), "name": "Formulario «Pulso de quien atiende»", "type": "n8n-nodes-base.formTrigger", "typeVersion": 2.2, "position": [0, 0],
   "webhookId": nid(F, 'form-webhook'), "credentials": instancia.CRED["form_basic"],
   "parameters": {"authentication": "basicAuth", "formTitle": "Pulso de quien atiende · Sintonía E1.5",
     "formDescription": "Una vez por plan, aunque se haya caído (d6). NASA-TLX sin ponderar, de 0 a 100, sobre el trabajo de atender este plan. Sin SUS en E1.5 (d6.4).",
     "formFields": {"values": campos}, "responseMode": "lastNode", "options": {"path": "e15-pulso"}}},
  code(F, "Leer (pulso.js)", [220, 0], "const f = Object.assign({}, $input.first().json);\nreturn [{ json: PULSO.leerFormulario(f) }];"),
  si(F, "¿Válido?", [440, 0], "$json.ok === true"),
  {"id": nid(F, 'guardar'), "name": "Guardar en e15_pulso", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [660, -80],
   "parameters": {"resource": "row", "operation": "insert", "dataTableId": instancia.tabla("e15_pulso"),
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $json.fila." + k + " }}" for k in
       ["t", "plan_id", "quien", "condicion"] + ["tlx_" + k for k, _ in TLX] + ["tlx_raw", "comentario"]}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueErrorOutput"},
  {"id": nid(F, 'ok'), "name": "Respuesta", "type": "n8n-nodes-base.form", "typeVersion": 1, "position": [880, -120],
   "parameters": {"operation": "completion", "completionTitle": "Gracias", "completionMessage": "Quedó registrado el pulso de este plan."}},
  {"id": nid(F, 'nook'), "name": "Respuesta: no se guardó", "type": "n8n-nodes-base.form", "typeVersion": 1, "position": [880, 40],
   "parameters": {"operation": "completion", "completionTitle": "No se guardó", "completionMessage": "Revisa que estén los seis números (0 a 100) y vuelve a intentarlo desde el enlace del aviso."}},
  {"id": nid(F, 'nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -320],
   "parameters": {"width": 900, "height": 200, "content":
     "## SW · Pulso de quien atiende (d6 · n8n.N19) · generado por `n8n/motor/construir-pulso.py`\n"
     "El enlace llega en el aviso que manda W5 al terminar cada plan (`?plan_id=`). Guarda el NASA-TLX sin ponderar en `e15_pulso` (tabla nueva). "
     "Sin SUS (d6.4): la hoja `pulso_mago` del backend exige el SUS, así que E1.5 no escribe ahí (por decidir si se cambia al descongelar). n = 0."}},
]
C = {}
def con(a, b, s=0):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= s: m.append([])
    m[s].append({"node": b, "type": "main", "index": 0})
con("Formulario «Pulso de quien atiende»", "Leer (pulso.js)"); con("Leer (pulso.js)", "¿Válido?")
con("¿Válido?", "Guardar en e15_pulso"); con("¿Válido?", "Respuesta: no se guardó", 1)
con("Guardar en e15_pulso", "Respuesta"); con("Guardar en e15_pulso", "Respuesta: no se guardó", 1)
sha = instancia.escribir(n8n / 'flujos' / 'sw-pulso.json', {"name": "SW · Pulso de quien atiende", "nodes": nodos, "connections": C, "settings": AJUSTES, "active": False, "pinData": {}})
print('✓ n8n/flujos/sw-pulso.json (%d nodos, sha %s)' % (len(nodos), sha[:12]))

# ── 2 · W5: rama del pulso (después de cada plan, aunque se caiga; una vez por plan) ───────────────────────────
W = 'w5-pulso'
ruta = n8n / 'flujos' / 'w5-en-casa-y-pulso.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
NUEVOS = ["Planes (d6)", "Escalamientos (d6)", "Pulso de quien atendió (pulso.js)", "¿Hay pulso?", "Marcar pulso_avisado", "Avisar: pulso del mago"]
d["nodes"] = [n for n in d["nodes"] if n["name"] not in NUEVOS]
for k in NUEVOS: d["connections"].pop(k, None)
cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
cfg[:] = [a for a in cfg if a["name"] not in ("pulso", "pulso_form_url")] + [
  {"id": nid(W, 'c1'), "name": "pulso", "value": "true", "type": "string"}, {"id": nid(W, 'c2'), "name": "pulso_form_url", "value": "", "type": "string"}]
leer = lambda n, pos, t: {"id": nid(W, n), "name": n, "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": pos,
  "parameters": {"resource": "row", "operation": "get", "dataTableId": instancia.tabla(t), "returnAll": True},
  "alwaysOutputData": True, "executeOnce": True, "onError": "continueRegularOutput"}
d["nodes"] += [
  leer("Planes (d6)", [440, 560], "e15_planes"), leer("Escalamientos (d6)", [660, 560], "e15_escalamientos"),
  code(W, "Pulso de quien atendió (pulso.js)", [880, 560], """
// ── d6 (Néstor, 29/11): al terminar cada plan, aunque se caiga, una vez: «Mago in» y el enlace del NASA-TLX a quien atendió ──
const c = $('Config').first().json;
if (String(c.pulso) !== 'true') return [{ json: { saltar: true } }];
const filas = (n) => $(n).all().map(i => i.json).filter(r => r && Object.keys(r).length);
const p = PULSO.pendientes({ planes: filas('Planes (d6)'), escalamientos: filas('Escalamientos (d6)'), form_url: c.pulso_form_url });
return p.length ? p.map(x => ({ json: x })) : [{ json: { saltar: true } }];
"""),
  si(W, "¿Hay pulso?", [1100, 560], "$json.saltar !== true"),
  {"id": nid(W, 'marca'), "name": "Marcar pulso_avisado", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1320, 560],
   "parameters": {"resource": "row", "operation": "update", "dataTableId": instancia.tabla("e15_planes"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ $json.plan_id }}"}]},
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $json.marca." + k + " }}" for k in ["pulso_avisado", "mago_in_min", "mago_in_reloj_min", "n_escalamientos"]},
       "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "notes": "La marca va antes del aviso: si el aviso falla, no se repite cada 30 min (el revisor lo ve en el historial de SW · Avisar revisor)."},
  {"id": nid(W, 'avisar'), "name": "Avisar: pulso del mago", "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": [1540, 560],
   "parameters": {"source": "database", "workflowId": instancia.flujo_ref("SW · Avisar revisor"), "mode": "each",
     "workflowInputs": {"mappingMode": "defineBelow", "value": {"plan_id": "={{ $('Pulso de quien atendió (pulso.js)').item.json.plan_id }}",
       "motivo": "={{ $('Pulso de quien atendió (pulso.js)').item.json.aviso }}", "codigo": "pulso_mago"}, "matchingColumns": [],
       "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in ["plan_id", "motivo", "codigo"]]},
     "options": {"waitForSubWorkflow": True}}, "onError": "continueRegularOutput", "alwaysOutputData": True},
]
d["connections"].setdefault("Config", {"main": [[]]})["main"][0].append({"node": "Planes (d6)", "type": "main", "index": 0})
for a, b in [("Planes (d6)", "Escalamientos (d6)"), ("Escalamientos (d6)", "Pulso de quien atendió (pulso.js)"), ("Pulso de quien atendió (pulso.js)", "¿Hay pulso?"),
             ("Marcar pulso_avisado", "Avisar: pulso del mago")]:
    con(a, b); d["connections"][a] = C.pop(a)
con("¿Hay pulso?", "Marcar pulso_avisado"); d["connections"]["¿Hay pulso?"] = C.pop("¿Hay pulso?")
nota = next(n for n in d["nodes"] if n["name"] == "Nota")
txt = nota["parameters"]["content"].split("\n\n**Pulso (d6)")[0]
nota["parameters"]["content"] = txt + ("\n\n**Pulso (d6)** (`n8n/motor/construir-pulso.py`, `motor/pulso.js`): al terminar cada plan, aunque se caiga, una vez, "
  "avisa a quien atendió con «Mago in» (minutos declarados, con los de reloj al lado) y el enlace de `SW · Pulso de quien atiende` (`pulso_form_url`). "
  "Columnas nuevas en `e15_planes`: `pulso_avisado`, `mago_in_min`, `mago_in_reloj_min`, `n_escalamientos`.")
instancia.escribir(ruta, d)
print('✓ W5 con la rama del pulso (%d nodos)' % len(d["nodes"]))
