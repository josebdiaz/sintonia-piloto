#!/usr/bin/env python3
"""Parcha n8n/flujos/w0-ingreso.json (W0 · Ingreso). Idempotente: correrlo dos veces da lo mismo.
v0.1 (3/12/2026):
  · pendiente 69 (hallazgo 1 del verificador, n8n.N20): «Enviar /ingreso» manda un req_id fijo por grupo (`e15_<grupo>_envio_ingreso`),
    así que un «Retry» o un formulario enviado dos veces no repite la bienvenida (el relay responde 409). También frena el hallazgo 5.
  · pendiente 49 (dec. equipo, José, 3/12): el plan 1 nace cuando el grupo ya está creado con los inscritos. Después de que /ingreso
    sale bien, W0 llama a W1 «Desde el motor» con el grupo (sin plan_id) y W1 crea el plan con view=motor + crear_plan.
    Queda APAGADO con dos interruptores: `crear_plan_motor` en «Textos» de W0 y el de la Config de W1. Se encienden juntos después
    de probar que las dos entradas de W1 dan lo mismo (IMPORTAR-resto.md, fila 20).
Uso: python3 n8n/motor/construir-w0.py
"""
import json, pathlib, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
ruta = raiz.parent / 'flujos' / 'w0-ingreso.json'
W1 = "I79tvrKvhyZr8rbo"
E = 'w0-ingreso-v01'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{E}/{n}'))
def esquema(campos): return [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in campos]

d = json.loads(ruta.read_text(encoding='utf-8'))
nodo = lambda nombre: next(n for n in d["nodes"] if n["name"] == nombre)

# 1 · req_id fijo de la bienvenida (por grupo; sin grupo_id, por el JID del grupo)
env = nodo("Enviar /ingreso")["parameters"]["workflowInputs"]
env["value"]["req_id"] = ("={{ 'e15_' + String($('Normalizar entrada').item.json.grupo_id || $('Normalizar entrada').item.json.grupo_wa || 'sin_grupo')"
                          ".replace(/[^\\w-]+/g, '-') + '_envio_ingreso' }}")
env["schema"] = esquema(list(env["value"].keys()))

# 2 · interruptor del plan 1 (apagado)
asig = nodo("Textos")["parameters"]["assignments"]["assignments"]
asig[:] = [a for a in asig if a["name"] != "crear_plan_motor"] + [{"id": "t4", "name": "crear_plan_motor", "value": "false", "type": "string"}]

NUEVOS = ["¿Crear el plan 1?", "Crear el plan 1 (W1 · Desde el motor)"]
d["nodes"] = [n for n in d["nodes"] if n["name"] not in NUEVOS]
for k in NUEVOS: d["connections"].pop(k, None)
x, y = nodo("Enviar /ingreso")["position"]
entradas = {"grupo_id": "={{ $('Textos').first().json.grupo_id }}", "grupo_wa": "={{ $('Textos').first().json.grupo_wa }}",
            "evo_url": "={{ $('Normalizar entrada').first().json.evo_url }}", "evo_instancia": "={{ $('Normalizar entrada').first().json.evo_instancia }}",
            "ronda": "1", "plan_id": ""}
d["nodes"] += [
  {"id": nid('si_plan'), "name": "¿Crear el plan 1?", "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": [x + 224, y],
   "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
     "conditions": [{"id": nid('si_plan_c'), "leftValue": "={{ String($('Textos').first().json.crear_plan_motor) === 'true' && $json.ok === true && !!$('Textos').first().json.grupo_id }}",
                     "rightValue": True, "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}},
   "notes": "Pendiente 49 (dec. equipo 3/12): el plan 1 nace cuando el grupo ya está creado con los inscritos y la bienvenida salió. Apagado: crear_plan_motor = false aquí y en W1."},
  {"id": nid('w1'), "name": "Crear el plan 1 (W1 · Desde el motor)", "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": [x + 448, y - 20],
   "parameters": {"workflowId": {"__rl": True, "mode": "id", "value": W1, "cachedResultName": "W1 · Plan creado → opciones"},
     "workflowInputs": {"mappingMode": "defineBelow", "value": entradas, "matchingColumns": [], "schema": esquema(list(entradas.keys()))},
     "options": {"waitForSubWorkflow": False}}},
]
d["connections"]["Enviar /ingreso"] = {"main": [[{"node": "¿Crear el plan 1?", "type": "main", "index": 0}]]}
d["connections"]["¿Crear el plan 1?"] = {"main": [[{"node": "Crear el plan 1 (W1 · Desde el motor)", "type": "main", "index": 0}], []]}

nota = nodo("Nota")["parameters"]
base = nota["content"].split("\n\n**v0.1 (3/12)")[0]
nota["content"] = base + ("\n\n**v0.1 (3/12)** (`n8n/motor/construir-w0.py`): la bienvenida lleva un `req_id` fijo por grupo (un reintento no la repite). "
  "Después de /ingreso, con `crear_plan_motor = true` aquí y en W1, W0 llama a W1 «Desde el motor» y nace el plan 1 (pendiente 49). Hoy, apagado.")
instancia.escribir(ruta, d)
print('✓ W0 con req_id fijo y el plan 1 por el motor (apagado): %d nodos' % len(d["nodes"]))
