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
   "parameters": {"rule": {"interval": [{"field": "minutes", "minutesInterval": 5}]}}},
  {"id": nid('cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 0], "executeOnce": True,
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid('c/' + k), "name": k, "value": "true", "type": "string"} for k in W] + [
     # rec (pendiente 72): recorrido acelerado. Vacía por defecto = el reloj hace lo mismo que antes. Los mismos códigos que en W3
     {"id": nid('c/recorrido_grupos'), "name": "recorrido_grupos", "value": "", "type": "string"},
     {"id": nid('c/recorrido_min'), "name": "recorrido_min", "value": "3", "type": "string"},
     # vuelta 72 (dec. José 8/12): reloj cada 5 min para los parches de testers; el mismo número que el disparador
     {"id": nid('c/intervalo_min'), "name": "intervalo_min", "value": "5", "type": "string"}]}, "options": {}},
   "notes": "Un interruptor por paso (true/false). Para pruebas con relojes cortos se cambia el intervalo del disparador, no los flujos. recorrido_grupos y recorrido_min: iguales a los de W3 (n8n/PRUEBA-recorrido.md); con la lista llena, al final de la vuelta W4 y W5 corren cada minuto mientras haya un plan en recorrido."},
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
  # rec (pendiente 72): el día simulado dura ≈ 15 min y el reloj pasa cada 30. Con `recorrido_grupos` lleno, al final de la vuelta
  # se queda dando vueltas de 1 min (W4 → W5) mientras haya planes con `recorrido = si` sin terminar W5. Tope: recorrido_min + 12 vueltas,
  # nunca más de 25 (no se cruza con la vuelta siguiente). Sigue siendo una sola ejecución en el cupo de n8n.
  si("¿Recorrido?", [3300, 0], "String($('Config').first().json.recorrido_grupos || '').trim() !== ''", executeOnce=True),
  {"id": nid('rec_wait'), "name": "Esperar 1 min (recorrido)", "type": "n8n-nodes-base.wait", "typeVersion": 1.1, "position": [3520, -100],
   "parameters": {"amount": 1, "unit": "minutes"}, "webhookId": nid('rec_wait_hook'), "executeOnce": True},
  llamar("W4 · Día del plan (recorrido)", [3740, -100], "w4", entradas=RELOJ),
  llamar("W5 · En casa y pulso (recorrido)", [3960, -100], "w5", entradas=RELOJ),
  {"id": nid('rec_planes'), "name": "Planes en recorrido", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [4180, -100],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
     "matchType": "allConditions", "filters": {"conditions": [{"keyName": "recorrido", "condition": "eq", "keyValue": "si"},
                                                              {"keyName": "aviso_casa_enviado", "condition": "isEmpty"}]}, "returnAll": True},
   "alwaysOutputData": True, "executeOnce": True, "onError": "continueRegularOutput"},
  {"id": nid('rec_seguir'), "name": "¿Otra vuelta? (recorrido)", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [4400, -100],
   "parameters": {"jsCode": "// Sigue si hay planes en recorrido (o en las 2 primeras vueltas: W3 corre sin esperar y su salto puede llegar tarde).\n"
     "const c = $('Config').first().json || {};\n"
     "// v0.2 · vuelta 72 (8/12): con el reloj cada `intervalo_min` (5), esta ejecución termina antes de la siguiente vuelta (1,5 min de margen),\n"
     "// así dos ejecuciones no llaman a W4 y W5 a la vez; la siguiente vuelta sigue con el día simulado donde quedó (todo vive en e15_planes)\n"
     "const c = $('Config').first().json || {};\n"
     "const tope = Math.min(25, (Number(c.recorrido_min) || 3) + 12);\n"
     "const vuelta = $runIndex + 1;\n"
     "const activos = $('Planes en recorrido').all().filter((i) => i.json && i.json.plan_id).length;\n"
     "const intervalo = Number(c.intervalo_min) || 30;\n"
     "let inicio = 0; try { inicio = Date.parse(String($('Cada 30 minutos').first().json.timestamp || '')) || 0; } catch (e) { inicio = 0; }\n"
     "const pasado = inicio ? (Date.now() - inicio) / 60000 : 0;\n"
     "const a_tiempo = !inicio || pasado + 1.5 < intervalo;\n"
     "return [{ json: { vuelta, tope, activos, intervalo, pasado_min: Math.round(pasado * 10) / 10, seguir: a_tiempo && vuelta < tope && (activos > 0 || vuelta < 2) } }];"}},
  si("¿Seguir? (recorrido)", [4620, -100], "$json.seguir === true"),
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
con("¿Parada?", "SW · Parada E1.5"); con("¿Parada?", "¿Recorrido?", 1); con("SW · Parada E1.5", "¿Recorrido?")
con("¿Recorrido?", "Esperar 1 min (recorrido)"); con("Esperar 1 min (recorrido)", "W4 · Día del plan (recorrido)")
con("W4 · Día del plan (recorrido)", "W5 · En casa y pulso (recorrido)"); con("W5 · En casa y pulso (recorrido)", "Planes en recorrido")
con("Planes en recorrido", "¿Otra vuelta? (recorrido)"); con("¿Otra vuelta? (recorrido)", "¿Seguir? (recorrido)")
con("¿Seguir? (recorrido)", "Esperar 1 min (recorrido)")
flujo = {"name": "SW · Reloj", "nodes": nodos, "connections": C, "active": False, "pinData": {},
         "settings": {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none",
                      "saveDataErrorExecution": "none", "saveManualExecutions": False}}
instancia.escribir(n8n / 'flujos' / 'sw-reloj.json', flujo); b = (n8n / 'flujos' / 'sw-reloj.json').read_bytes()
print('✓ n8n/flujos/sw-reloj.json (%d nodos, sha %s)' % (len(nodos), hashlib.sha256(b).hexdigest()[:12]))
