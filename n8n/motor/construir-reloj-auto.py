#!/usr/bin/env python3
"""Opción A de n8n/CAPACIDAD.md (dec. José 8/12/2026): el reloj se prende al crear un grupo y se apaga solo sin trabajo pendiente.
Parcha n8n/flujos/sw-reloj.json y n8n/flujos/sw-crear-grupo.json. Correr DESPUÉS de construir-crear-grupo.py. v0.1. n = 0.
Uso: python3 n8n/motor/construir-reloj-auto.py   ·   Pruebas: node n8n/motor/prueba-reloj-auto.js

  SW · Reloj, al final de la vuelta: ¿reloj_auto? → e15_planes y e15_grupos → reloj-auto.js decide → si no queda trabajo:
    GET /api/v1/workflows/{reloj} → guarda la versión publicada en e15_motor (clave reloj_version) → POST …/deactivate.
  SW · Crear grupo, al llegar el aviso del backend (grp.G5): GET del reloj → si está apagado, POST …/activate con la versión
    guardada (nunca sin versionId: la API publicaría «la última», que puede ser un borrador sin revisar).
Ante la duda, prendido: cualquier error deja el reloj como estaba y avisa por `SW · Errores del motor`.
`reloj_auto = false` por defecto: con eso el reloj hace exactamente lo de hoy.
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
LIB = re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', (raiz / 'reloj-auto.js').read_text(encoding='utf-8'), flags=re.M)
CRED = {"httpHeaderAuth": {"name": "Sintonia n8n API"}}   # Header Auth: X-N8N-API-KEY = clave de la API de n8n (solo en n8n)
API_BASE = "PEGAR_URL_BASE_DE_N8N"                          # https://<instancia>.app.n8n.cloud/api/v1 (no es secreto, se pega en n8n)
RELOJ_ID = instancia.FLUJOS["SW · Reloj"]

def nid(n, f): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{f}/reloj-auto/{n}'))
def si(n, pos, expr, f):
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(n + 'c', f), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def code(n, pos, cuerpo, f, lib=True):
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos,
            "parameters": {"jsCode": (LIB + '\n' if lib else '') + cuerpo}}
def api(n, pos, metodo, ruta, f, cuerpo=None):
    p = {"method": metodo, "url": "={{ $('Config').first().json.n8n_api_base }}/workflows/{{ $('Config').first().json.reloj_id }}" + ruta,
         "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
         "options": {"response": {"response": {"fullResponse": True, "neverError": True}}, "timeout": 30000}}
    if cuerpo: p.update({"sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": cuerpo})
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": pos, "parameters": p,
            "credentials": CRED, "onError": "continueRegularOutput", "alwaysOutputData": True}
def tabla_get(n, pos, tabla, f, filtros=None):
    p = {"resource": "row", "operation": "get", "dataTableId": instancia.tabla(tabla), "returnAll": True}
    if filtros: p.update({"matchType": "allConditions", "filters": {"conditions": filtros}})
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": pos, "parameters": p,
            "alwaysOutputData": True, "executeOnce": True, "onError": "continueRegularOutput"}
def poner_cfg(d, f, valores):
    cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
    cfg[:] = [a for a in cfg if a["name"] not in valores] + [
        {"id": nid('c/' + k, f), "name": k, "value": v, "type": "string"} for k, v in valores.items()]
def unir(d, a, b, salida=0):
    m = d["connections"].setdefault(a, {"main": []})["main"]
    while len(m) <= salida: m.append([])
    m[salida] = [x for x in m[salida] if x["node"] != b] + [{"node": b, "type": "main", "index": 0}]
def limpiar(d, nombres):
    d["nodes"] = [n for n in d["nodes"] if n["name"] not in nombres]
    for k in nombres: d["connections"].pop(k, None)
    for k in d["connections"]:
        d["connections"][k]["main"] = [[x for x in s if x["node"] not in nombres] for s in d["connections"][k]["main"]]
FILAS = "$('{0}').all().map((i) => i.json).filter((j) => j && Object.keys(j).length)"

# ── SW · Reloj: apagarse solo al final de la vuelta ──
F = 'sw-reloj'; ruta = n8n / 'flujos' / (F + '.json'); d = json.loads(ruta.read_text(encoding='utf-8'))
NR = ["¿Apagado automático?", "Planes (reloj-auto)", "Grupos (reloj-auto)", "Decidir apagado (reloj-auto.js)", "¿Apagar?",
      "Leer reloj (API)", "Versión publicada (reloj-auto.js)", "Guardar versión", "Apagar reloj (API)", "Revisar apagado (reloj-auto.js)"]
limpiar(d, NR)
poner_cfg(d, F, {"reloj_auto": "false", "n8n_api_base": API_BASE, "reloj_id": RELOJ_ID, "gracia_h": "6", "cola_h": "48"})
y = 400
d["nodes"] += [
  si("¿Apagado automático?", [4180, y], "String($('Config').first().json.reloj_auto) === 'true'", F) | {"executeOnce": True},
  tabla_get("Planes (reloj-auto)", [4400, y], "e15_planes", F),
  tabla_get("Grupos (reloj-auto)", [4620, y], "e15_grupos", F),
  code("Decidir apagado (reloj-auto.js)", [4840, y],
       "const c = $('Config').first().json || {};\n"
       "let r; try { r = RELOJ_AUTO.decidir({ planes: " + FILAS.format("Planes (reloj-auto)") + ", grupos: " + FILAS.format("Grupos (reloj-auto)") + ", cfg: c }); }\n"
       "catch (e) { r = { apagar: false, motivo: 'error_' + e.message }; }   // ante la duda, prendido\n"
       "return [{ json: r }];", F),
  si("¿Apagar?", [5060, y], "$json.apagar === true", F),
  api("Leer reloj (API)", [5280, y - 100], "GET", "", F),
  code("Versión publicada (reloj-auto.js)", [5500, y - 100],
       "const v = RELOJ_AUTO.versionPublicada($json.statusCode, $json.body);\n"
       "if (!v) throw new Error('reloj-auto: no se pudo leer la versión publicada de SW · Reloj (status ' + $json.statusCode + '); el reloj sigue prendido');\n"
       "return [{ json: { clave: 'reloj_version', valor: v, t: new Date().toISOString() } }];", F),
  {"id": nid("Guardar versión", F), "name": "Guardar versión", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [5720, y - 100],
   "parameters": {"resource": "row", "operation": "upsert", "dataTableId": instancia.tabla("e15_motor"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "clave", "condition": "eq", "keyValue": "reloj_version"}]},
     "columns": {"mappingMode": "defineBelow", "value": {"clave": "={{ $json.clave }}", "valor": "={{ $json.valor }}", "t": "={{ $json.t }}"},
                 "matchingColumns": [], "schema": []}, "options": {}},
   "notes": "Tabla e15_motor (clave, valor, t; texto). Si no se guarda, el flujo se detiene aquí y el reloj no se apaga."},
  api("Apagar reloj (API)", [5940, y - 100], "POST", "/deactivate", F),
  code("Revisar apagado (reloj-auto.js)", [6160, y - 100],
       "const r = RELOJ_AUTO.leerCambio($json.statusCode, 'apagar');\n"
       "if (!r.ok) throw new Error('reloj-auto: no se pudo apagar SW · Reloj (' + r.motivo + '); sigue prendido');\n"
       "return [{ json: Object.assign(r, { motivo_decision: $('Decidir apagado (reloj-auto.js)').first().json.motivo }) }];", F),
]
unir(d, "¿Crear grupo?", "¿Apagado automático?", 1); unir(d, "SW · Crear grupo", "¿Apagado automático?")
for a, b in zip(NR[:-1], NR[1:]):
    if a != "¿Apagar?": unir(d, a, b)
unir(d, "¿Apagar?", "Leer reloj (API)")
instancia.escribir(ruta, d)
print('✓ SW · Reloj con el apagado automático (reloj_auto = false): %d nodos' % len(d["nodes"]))

# ── SW · Crear grupo: prender el reloj al llegar el aviso del backend ──
F = 'sw-crear-grupo'; ruta = n8n / 'flujos' / (F + '.json'); d = json.loads(ruta.read_text(encoding='utf-8'))
NC = ["Leer reloj (API)", "Versión guardada del reloj", "Pedido para prender (reloj-auto.js)", "Prender reloj (API)", "Revisar prendido (reloj-auto.js)"]
limpiar(d, NC)
y = 800
d["nodes"] += [
  api("Leer reloj (API)", [220, y], "GET", "", F) | {"executeOnce": True},
  tabla_get("Versión guardada del reloj", [440, y], "e15_motor", F, [{"keyName": "clave", "condition": "eq", "keyValue": "reloj_version"}]),
  code("Pedido para prender (reloj-auto.js)", [660, y],
       "const g = $('Leer reloj (API)').first().json;\n"
       "const r = RELOJ_AUTO.pedidoPrender(g.statusCode, g.body, " + FILAS.format("Versión guardada del reloj") + ");\n"
       "if (r.error) throw new Error('reloj-auto: no se pudo prender SW · Reloj (' + r.error + '): prenderlo a mano antes del plan 1');\n"
       "return r.prender ? [{ json: r }] : [];   // ya estaba prendido: nada más", F),
  api("Prender reloj (API)", [880, y], "POST", "/activate", F, "={{ JSON.stringify({ versionId: $json.versionId }) }}"),
  code("Revisar prendido (reloj-auto.js)", [1100, y],
       "const r = RELOJ_AUTO.leerCambio($json.statusCode, 'prender');\n"
       "if (!r.ok) throw new Error('reloj-auto: no se pudo prender SW · Reloj (' + r.motivo + '): prenderlo a mano antes del plan 1');\n"
       "return [{ json: r }];", F),
]
# La Config de este flujo viene después de «Normalizar entrada»; esta rama sale directo del webhook, así que lee la suya propia.
for n in d["nodes"]:
    if n["name"] in NC and n["type"] == "n8n-nodes-base.httpRequest":
        n["parameters"]["url"] = n["parameters"]["url"].replace("$('Config').first().json", "$('Config del reloj').first().json")
limpiar(d, ["Config del reloj"])
d["nodes"].append({"id": nid("Config del reloj", F), "name": "Config del reloj", "type": "n8n-nodes-base.set", "typeVersion": 3.4,
  "position": [220, y - 200], "executeOnce": True, "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
    {"id": nid('cr/' + k, F), "name": k, "value": v, "type": "string"} for k, v in {"n8n_api_base": API_BASE, "reloj_id": RELOJ_ID}.items()]}, "options": {}},
  "notes": "Mismos valores que n8n_api_base y reloj_id de la Config principal (reloj-auto, opción A)."})
unir(d, "Backend: parche completo", "Config del reloj"); unir(d, "Config del reloj", "Leer reloj (API)")
for a, b in zip(NC[:-1], NC[1:]): unir(d, a, b)
instancia.escribir(ruta, d)
print('✓ SW · Crear grupo prende el reloj al llegar el aviso del backend: %d nodos' % len(d["nodes"]))
