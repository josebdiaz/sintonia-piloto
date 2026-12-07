#!/usr/bin/env python3
"""B2 · n8n.N18: parcha W5 para mandar los enlaces personales de /retro por `SW · Enviar a una persona` (B1), detrás de
`retro_al_grupo` (hoy false: lo hace una persona). Lee los pid con view=motor (backend 2.11.0). Correr DESPUÉS de
construir-continuidad.py y construir-pulso.py. Uso: python3 n8n/motor/construir-retro.py
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB = js(n8n / 'snippets' / 'sintonia-e1.js') + '\n' + js(raiz / 'cierre.js') + '\n' + js(raiz / 'continuidad.js')
W = 'w5-retro'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{W}/{n}'))
def si(n, pos, expr):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(n + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def sub(n, pos, flujo, valores):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": pos,
      "parameters": {"source": "database", "workflowId": instancia.flujo_ref(flujo), "mode": "each",
        "workflowInputs": {"mappingMode": "defineBelow", "value": valores, "matchingColumns": [],
          "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in valores]},
        "options": {"waitForSubWorkflow": True}}, "onError": "continueRegularOutput", "alwaysOutputData": True}
ruta = n8n / 'flujos' / 'w5-en-casa-y-pulso.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
NUEVOS = ["¿Retro personal?", "Miembros (view=motor)", "Enlaces personales (continuidad.js)", "¿Hay enlaces?", "SW · Enviar a una persona", "¿Faltó alguno?", "Avisar revisor: enlaces"]
d["nodes"] = [n for n in d["nodes"] if n["name"] not in NUEVOS]
for k in NUEVOS: d["connections"].pop(k, None)
cred_qs = {"httpCustomAuth": {"id": "wENvHiRm2KwdjAQ2", "name": "Sintonia MOTOR_KEY (qs)"}}
d["nodes"] += [
  si("¿Retro personal?", [3960, -160], "$('Decidir').item.json.retro_personal === true && $('Mensaje a enviar').item.json.paso === '/retro'"),   # rec (pendiente 72): por plan; continuidad.js v0.4 lo pone con retro_al_grupo de Config o con recorrido = si
  {"id": nid('motor'), "name": "Miembros (view=motor)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [4180, -240],
   "parameters": {"method": "GET", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
     "sendQuery": True, "queryParameters": {"parameters": [{"name": "view", "value": "motor"}]},
     "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
   "credentials": cred_qs, "onError": "continueRegularOutput", "alwaysOutputData": True},
  {"id": nid('enl'), "name": "Enlaces personales (continuidad.js)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [4400, -240],
   "parameters": {"jsCode": LIB + """
// ── B2 · n8n.N18: un enlace por persona que no ha respondido; sin número ni nombre (los pone el relay) ──
const out = [];
$input.all().forEach((i, k) => {
  const m = $('Mensaje a enviar').itemMatching(k).json;
  const r = CONTINUIDAD.retroPersonal({ plan_id: m.plan_id, motor: i.json });
  if (!r.ok) { out.push({ json: { saltar: true, plan_id: m.plan_id, error: r.error } }); return; }
  r.personas.forEach((p) => out.push({ json: Object.assign({ grupo_wa: m.grupo_wa }, p) }));
});
return out.length ? out : [{ json: { saltar: true } }];"""}},
  si("¿Hay enlaces?", [4620, -240], "$json.saltar !== true"),
  sub("SW · Enviar a una persona", [4840, -320], "SW · Enviar a una persona",
      {k: "={{ $json." + k + " }}" for k in ["pid", "grupo_wa", "texto", "req_id", "paso", "plan_id"]}),
  {"id": nid('falto'), "name": "¿Faltó alguno?", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [5060, -240],
   "parameters": {"jsCode": """// Si algún enlace no salió (o el envío a una persona está apagado), una persona lo manda desde la consola, como en E1
const items = $('¿Hay enlaces?').all().map(i => i.json);
const malos = $input.all().map((i, k) => ({ r: i.json || {}, e: items[k] || {} })).filter(x => !x.r.ok || x.e.saltar);
if (!malos.length) return [];
const planes = [...new Set(malos.map(x => x.e.plan_id).filter(Boolean))];
return planes.map(p => ({ json: { plan_id: p, n: malos.filter(x => x.e.plan_id === p).length,
  error: (malos.find(x => x.e.plan_id === p).r.error || malos.find(x => x.e.plan_id === p).e.error || 'sin_detalle') } }));"""}},
  sub("Avisar revisor: enlaces", [5280, -240], "SW · Avisar revisor",
      {"plan_id": "={{ $json.plan_id }}", "motivo": "={{ '/retro: ' + $json.n + ' enlace(s) personal(es) no salieron (' + $json.error + '). Mándalos desde la consola, como en E1' }}", "codigo": "retro_por_persona"}),
]
d["connections"]["¿Hay enlaces?"] = {"main": [[{"node": "SW · Enviar a una persona", "type": "main", "index": 0}], [{"node": "¿Faltó alguno?", "type": "main", "index": 0}]]}
c = d["connections"].setdefault("¿Enviado?", {"main": [[], []]})["main"]
while len(c) < 2: c.append([])
c[0] = [x for x in c[0] if x["node"] != "¿Retro personal?"] + [{"node": "¿Retro personal?", "type": "main", "index": 0}]
for a, b in [("¿Retro personal?", "Miembros (view=motor)"), ("Miembros (view=motor)", "Enlaces personales (continuidad.js)"),
             ("Enlaces personales (continuidad.js)", "¿Hay enlaces?"), ("SW · Enviar a una persona", "¿Faltó alguno?"), ("¿Faltó alguno?", "Avisar revisor: enlaces")]:
    d["connections"][a] = {"main": [[{"node": b, "type": "main", "index": 0}]]}
nota = next(n for n in d["nodes"] if n["name"] == "Nota")
txt = nota["parameters"]["content"].split("\n\n**/retro personal (B2)")[0]
nota["parameters"]["content"] = txt + ("\n\n**/retro personal (B2, n8n.N18)** (`n8n/motor/construir-retro.py`): con `retro_al_grupo = true`, después del aviso al grupo "
  "manda a cada persona que no ha respondido su enlace `retro.html` por `SW · Enviar a una persona` (pid de view=motor; el relay pone número y nombre). "
  "Encender solo junto con `SW · Enviar a una persona` (`activo = true`): si un enlace no sale, avisa a una persona.")
instancia.escribir(ruta, d)
print('✓ W5 con /retro personal (B2): %d nodos' % len(d["nodes"]))
