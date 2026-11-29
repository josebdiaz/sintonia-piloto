#!/usr/bin/env python3
"""Reloj único del motor E1.5 (dec. equipo 28/11, noche, pendiente 55). Genera n8n/flujos/sw-reloj.json.
Se genera, no se edita a mano. Uso: python3 n8n/motor/construir-reloj.py

Antes: W2, W3, W4 y W5 con un reloj cada 15 min y SW · Pausa del grupo cada hora ≈ 12.200 ejecuciones al mes, frente a las
2.500 del plan de n8n. En n8n Cloud solo cuenta la ejecución de arriba: lo que se llama con «Execute Sub-workflow» no suma
(docs.n8n.io, «Understand executions»). Ahora un solo reloj cada 30 min (≈ 1.440 al mes si queda prendido todo el mes) llama:
  W2 → (planes votando) W3 una vez por plan, sin esperar (W3 se queda en «Esperar hasta 2 h antes») → W4 → W5
  → SW · Pausa del grupo (accion = reloj: aviso cada 2 h y borrado de e15_enviados) → SW · Parada E1.5 (d3).
Retraso máximo de 30 min en cada paso: el aviso de /no_llega queda entre 30 y 60 min después del checkpoint.
Cada paso tiene su interruptor en Config; un paso que falla no frena a los demás. Inactivo: se activa con E1.5 y planes vivos.
"""
import json, pathlib, uuid, hashlib
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
ERRORES = "ZtjMHX8opJzakkm0"
T_PLANES = "Y4jUSn8qX988jY2A"
W = {"w2": ("7jbtq83MWI5hpjEH", "W2 · Recordatorio de voto"), "w3": ("FJWe5nW8N3D29QUi", "W3 · Cierre y salida"),
     "w4": ("9t0tnr9joYVHyuk7", "W4 · Día del plan"), "w5": ("Zbw7kUrEgrIZjAMJ", "W5 · En casa y pulso"),
     "pausa": ("PEGAR_ID_SW_PAUSA", "SW · Pausa del grupo"), "parada": ("PEGAR_ID_SW_PARADA", "SW · Parada E1.5")}
F = 'sw-reloj'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{F}/{n}'))
def wf(k): return {"__rl": True, "mode": "id", "value": W[k][0], "cachedResultName": W[k][1]}
def si(nombre, pos, expr, **extra):
    d = {"id": nid(nombre), "name": nombre, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos,
         "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
           "conditions": [{"id": nid(nombre + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                           "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
    d.update(extra); return d
def llamar(nombre, pos, k, modo="once", esperar=True, entradas=None):
    p = {"source": "database", "workflowId": wf(k), "mode": modo, "options": {"waitForSubWorkflow": esperar}}
    if entradas is not None:
        p["workflowInputs"] = {"mappingMode": "defineBelow", "value": entradas, "matchingColumns": [],
            "schema": [{"id": c, "displayName": c, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for c in entradas]}
    return {"id": nid(nombre), "name": nombre, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": pos,
            "parameters": p, "onError": "continueRegularOutput", "alwaysOutputData": True}
RELOJ = {"origen": "reloj"}
flag = lambda k: "String($('Config').first().json." + k + ") === 'true'"

nodos = [
  {"id": nid('reloj'), "name": "Cada 30 minutos", "type": "n8n-nodes-base.scheduleTrigger", "typeVersion": 1.2, "position": [0, 0],
   "parameters": {"rule": {"interval": [{"field": "minutes", "minutesInterval": 30}]}}},
  {"id": nid('cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 0], "executeOnce": True,
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid('c/' + k), "name": k, "value": "true", "type": "string"} for k in W]}, "options": {}},
   "notes": "Un interruptor por paso (true/false). Para pruebas con relojes cortos se cambia el intervalo del disparador, no los flujos."},
  si("¿W2?", [440, 0], flag("w2"), executeOnce=True),
  llamar("W2 · Recordatorio de voto", [660, -100], "w2", entradas=RELOJ),
  {"id": nid('votando'), "name": "Planes votando", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [880, 0],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
     "matchType": "allConditions", "filters": {"conditions": [{"keyName": "estado", "condition": "eq", "keyValue": "votando"},
                                                              {"keyName": "t_confirmado", "condition": "isEmpty"}]}, "returnAll": True},
   "alwaysOutputData": True, "executeOnce": True, "onError": "continueRegularOutput"},
  si("¿W3?", [1100, 0], flag("w3") + " && !!$json.plan_id"),
  llamar("W3 · Cierre (un plan por llamada)", [1320, -100], "w3", modo="each", esperar=False,
         entradas={k: "={{ String($json." + k + " || '') }}" for k in ["plan_id", "pid_organizador", "grupo_wa", "t_publicado", "fechas"]}),
  si("¿W4?", [1540, 0], flag("w4"), executeOnce=True),
  llamar("W4 · Día del plan", [1760, -100], "w4", entradas=RELOJ),
  si("¿W5?", [1980, 0], flag("w5"), executeOnce=True),
  llamar("W5 · En casa y pulso", [2200, -100], "w5", entradas=RELOJ),
  si("¿Pausa?", [2420, 0], flag("pausa"), executeOnce=True),
  llamar("SW · Pausa del grupo (reloj)", [2640, -100], "pausa", entradas={"accion": "reloj", "motivo": "", "por": "", "grupo_wa": "", "grupo_id": ""}),
  si("¿Parada?", [2860, 0], flag("parada"), executeOnce=True),
  llamar("SW · Parada E1.5", [3080, -100], "parada", entradas=RELOJ),
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -480],
   "parameters": {"width": 1260, "height": 330, "content":
     "## SW · Reloj (v0.1 · 28/11, noche) · el único reloj del motor E1.5 (pendiente 55)\n"
     "Cada 30 min llama, en orden: **W2** → **W3** una vez por plan votando (sin esperar: W3 se queda hasta 2 h antes del encuentro) → **W4** → **W5** "
     "→ **SW · Pausa del grupo** (`accion = reloj`) → **SW · Parada E1.5** (d3). Solo esta ejecución cuenta en el cupo de n8n: los subflujos no suman.\n\n"
     "- ≈ 48 ejecuciones al día; ≈ 1.440 al mes si queda prendido todo el mes (antes, ≈ 12.200 con cuatro relojes de 15 min y la pausa cada hora).\n"
     "- Retraso máximo de 30 min por paso: el aviso de `/no_llega` queda entre 30 y 60 min después del checkpoint (decidido por el equipo el 28/11, noche).\n"
     "- Un interruptor por paso en Config; un paso que falla sigue al siguiente (y avisa por `SW · Errores del motor`).\n"
     "- **Inactivo** hasta E1.5 con planes vivos. Pegar los ids de `SW · Pausa del grupo` y `SW · Parada E1.5` al importarlos.\n\n"
     "Generado por `n8n/motor/construir-reloj.py`. n = 0."}},
]
C = {}
def con(a, b, salida=0):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= salida: m.append([])
    m[salida].append({"node": b, "type": "main", "index": 0})
con("Cada 30 minutos", "Config"); con("Config", "¿W2?")
con("¿W2?", "W2 · Recordatorio de voto"); con("¿W2?", "Planes votando", 1); con("W2 · Recordatorio de voto", "Planes votando")
con("Planes votando", "¿W3?")
con("¿W3?", "W3 · Cierre (un plan por llamada)"); con("¿W3?", "¿W4?", 1); con("W3 · Cierre (un plan por llamada)", "¿W4?")
con("¿W4?", "W4 · Día del plan"); con("¿W4?", "¿W5?", 1); con("W4 · Día del plan", "¿W5?")
con("¿W5?", "W5 · En casa y pulso"); con("¿W5?", "¿Pausa?", 1); con("W5 · En casa y pulso", "¿Pausa?")
con("¿Pausa?", "SW · Pausa del grupo (reloj)"); con("¿Pausa?", "¿Parada?", 1); con("SW · Pausa del grupo (reloj)", "¿Parada?")
con("¿Parada?", "SW · Parada E1.5")
flujo = {"name": "SW · Reloj", "nodes": nodos, "connections": C, "active": False, "pinData": {},
         "settings": {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none",
                      "saveDataErrorExecution": "none", "saveManualExecutions": False}}
instancia.escribir(n8n / 'flujos' / 'sw-reloj.json', flujo); b = (n8n / 'flujos' / 'sw-reloj.json').read_bytes()
print('✓ n8n/flujos/sw-reloj.json (%d nodos, sha %s)' % (len(nodos), hashlib.sha256(b).hexdigest()[:12]))
