#!/usr/bin/env python3
"""Pausa por grupo (n8n/PAUSA-grupo.md, pausa.P1–P3 = a). Genera n8n/flujos/sw-pausa-grupo.json y parchea n8n/flujos/sw-enviar-mensaje.json.
Se genera, no se edita a mano. Se puede correr varias veces: quita lo que agregó antes y lo vuelve a poner.
Uso: python3 n8n/motor/construir-pausa.py
Apagado por defecto: `pausa_por_grupo = false` en la Config de SW · Enviar. Importar no cambia nada hasta encenderlo
(y hasta que existan las columnas y la tabla de PAUSA-grupo.md §4). Sin claves ni números: la credencial del formulario se elige en n8n.
"""
import json, pathlib, re, uuid, hashlib
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
LIB = re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', (raiz / 'pausa.js').read_text(encoding='utf-8'), flags=re.M)
AVISAR = {"__rl": True, "mode": "id", "value": "vH5Q2DxwhLl7rP4p", "cachedResultName": "SW · Avisar revisor"}
ERRORES = "ZtjMHX8opJzakkm0"   # SW · Errores del motor
AJUSTES = {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
def dt(nombre): return {"__rl": True, "mode": "list", "value": "", "cachedResultName": nombre}   # se enlaza en el editor (como en E15-00)
def nid(f, n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{f}/{n}'))
def code(f, nombre, pos, cuerpo, lib=True):
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos,
            "parameters": {"jsCode": (LIB + '\n' if lib else '') + cuerpo}}
def si(f, nombre, pos, expr):
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos,
            "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
              "conditions": [{"id": nid(f, nombre + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                              "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def esquema(cols): return [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in cols]
def avisar(f, nombre, pos, motivo, codigo, plan='', destino="={{ String($('Config').first().json.avisos_al_grupo) === 'true' ? ($json.grupo_wa || '') : '' }}"):
    v = {"plan_id": plan, "motivo": motivo, "codigo": codigo}
    if destino: v["destino"] = destino
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": pos,
            "parameters": {"source": "database", "workflowId": AVISAR, "mode": "each",
              "workflowInputs": {"mappingMode": "defineBelow", "value": v, "matchingColumns": [], "schema": esquema(v)},
              "options": {"waitForSubWorkflow": True}}, "onError": "continueRegularOutput"}
def actualizar(f, nombre, pos, cols):
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": pos,
            "parameters": {"resource": "row", "operation": "update", "dataTableId": dt("e15_grupos"), "matchType": "allConditions",
              "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $json.fila_grupo.grupo_wa }}"}]},
              "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $json.fila_grupo." + k + " }}" for k in cols}, "matchingColumns": [], "schema": []},
              "options": {}}, "onError": "continueRegularOutput"}
def con(*pares):
    c = {}
    for a, b, *k in pares:
        salida = k[0] if k else 0
        c.setdefault(a, {"main": []})
        while len(c[a]["main"]) <= salida: c[a]["main"].append([])
        c[a]["main"][salida].append({"node": b, "type": "main", "index": 0})
    return c
COLS_PAUSA = ["pausa", "pausa_desde", "pausa_motivo", "pausa_por", "pausa_aviso", "pausa_frenados"]

# ── SW · Pausa del grupo ────────────────────────────────────────────────────────────────
F = 'sw-pausa-grupo'
ENTRADAS = ["accion", "motivo", "por", "grupo_wa", "grupo_id"]
nodos = [
  {"id": nid(F, 'in'), "name": "Entrada (E15-00)", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.3, "position": [0, 0],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": n, "type": "string"} for n in ENTRADAS]}}},
  {"id": nid(F, 'form'), "name": "Formulario «Pausa del grupo»", "type": "n8n-nodes-base.formTrigger", "typeVersion": 2.2, "position": [0, 220],
   "webhookId": nid(F, 'form-webhook'),
   "parameters": {"authentication": "basicAuth", "formTitle": "Pausa del grupo · Sintonía E1.5",
     "formDescription": "Para hablar como Sintonía desde su teléfono sin que el motor mande nada encima. Usa el código del grupo (g_…, está en su descripción). Al reanudar no se reenvía nada solo.",
     "formFields": {"values": [
       {"fieldLabel": "Código del grupo", "placeholder": "g_0a1b2c3d4e", "requiredField": True},
       {"fieldLabel": "Qué hacer", "fieldType": "dropdown", "fieldOptions": {"values": [{"option": "Pausar"}, {"option": "Reanudar"}]}, "requiredField": True},
       {"fieldLabel": "Tu alias", "placeholder": "Sin números"}]},
     "responseMode": "lastNode", "options": {}},
   "credentials": {"httpBasicAuth": {"name": "Sintonia formulario pausa (basic)"}},
   "notes": "Con usuario y clave (credencial Basic Auth, se crea en n8n): sin ella cualquiera con el enlace podría pausar o reanudar un grupo."},
  {"id": nid(F, 'cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 560],
   "parameters": {"mode": "manual", "includeOtherFields": True, "assignments": {"assignments": [
     {"id": nid(F, 'c1'), "name": "avisos_al_grupo", "value": "true", "type": "string"}]}, "options": {}},
   "notes": "avisos_al_grupo = true: en pruebas el aviso va al grupo del equipo (como E15-00, decisión de José 27/11). En el piloto real, false: va a revisor_wa."},
  code(F, "Pedido (E15-00)", [220, 0], """
// ── Uso en n8n: pedido de E15-00 (HUMANO o mensaje propio), de SW · Parada E1.5 (motivo parada) o el reloj (accion reloj) ──
const x = $input.first().json;
return [{ json: { ok: !!x.grupo_wa && ['pausar', 'reanudar'].includes(x.accion), accion: x.accion, motivo: x.motivo || 'mano', por: x.por || '',
  grupo_wa: x.grupo_wa || '', grupo_id: x.grupo_id || '', mensaje: '' } }];
"""),
  code(F, "Pedido (formulario)", [220, 220], """
// ── Uso en n8n: el formulario solo acepta el código g_… (nunca un JID ni un número) ──
const r = PAUSA.leerFormulario($input.first().json);
return [{ json: Object.assign({ grupo_wa: '' }, r) }];
"""),
  si(F, "¿Pedido válido?", [440, 100], "$json.ok === true"),
  {"id": nid(F, 'buscar'), "name": "Buscar grupo", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [660, 60],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": dt("e15_grupos"), "matchType": "anyCondition",
     "filters": {"conditions": [
       {"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $json.grupo_wa || '__sin_grupo__' }}"},
       {"keyName": "grupo_id", "condition": "eq", "keyValue": "={{ $json.grupo_id || '__sin_codigo__' }}"}]},
     "returnAll": False, "limit": 1}, "alwaysOutputData": True, "onError": "continueRegularOutput"},
  code(F, "Decidir (pausa.js)", [880, 60], """
// ── Uso en n8n: decide el cambio. Idempotente: pausar dos veces no mueve la hora ni el motivo ──
const p = $('¿Pedido válido?').first().json;
const g = ($input.all().map(i => i.json).find(f => f && f.grupo_wa)) || null;
const r = PAUSA.cambio(g, p);
return [{ json: Object.assign({ grupo_wa: g ? g.grupo_wa : '', mensaje: r.mensaje || (r.error === 'grupo_no_encontrado' ? 'No encontré ese grupo en e15_grupos.' : 'No se cambió nada.') }, r) }];
"""),
  si(F, "¿Cambia?", [1100, 60], "$json.cambia === true"),
  actualizar(F, "Guardar pausa", [1320, 0], COLS_PAUSA),
  {"id": nid(F, 'hist'), "name": "Anotar en e15_entrada", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1540, 0],
   "parameters": {"resource": "row", "operation": "insert", "dataTableId": dt("e15_entrada"),
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $('Decidir (pausa.js)').first().json.fila_entrada." + k + " }}" for k in ("hora", "id_mensaje", "accion", "tipo", "motivo", "grupo_id")},
       "matchingColumns": [], "schema": []}, "options": {}}, "onError": "continueRegularOutput",
   "notes": "Necesita la columna grupo_id en e15_entrada (PAUSA-grupo.md §4): así se reconstruye cuánto estuvo cada grupo en pausa."},
  avisar(F, "Avisar (cambio)", [1760, 0], "={{ $('Decidir (pausa.js)').first().json.aviso }}", "={{ $('Decidir (pausa.js)').first().json.codigo_aviso }}",
         destino="={{ String($('Config').first().json.avisos_al_grupo) === 'true' ? $('Decidir (pausa.js)').first().json.grupo_wa : '' }}"),
  {"id": nid(F, 'resp'), "name": "Respuesta", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [1980, 160],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid(F, 'r1'), "name": "mensaje", "value": "={{ $('Decidir (pausa.js)').isExecuted ? $('Decidir (pausa.js)').first().json.mensaje : ($json.mensaje || 'No se cambió nada.') }}", "type": "string"},
     {"id": nid(F, 'r2'), "name": "cambia", "value": "={{ $('Decidir (pausa.js)').isExecuted ? $('Decidir (pausa.js)').first().json.cambia === true : false }}", "type": "boolean"}]}, "options": {}}},
  # ── Reloj: aviso cada 2 h y borrado de e15_enviados ──
  {"id": nid(F, 'todos'), "name": "Grupos", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [440, 560],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": dt("e15_grupos"), "matchType": "allConditions",
     "filters": {"conditions": []}, "returnAll": True},   # todos: pocos grupos; el código filtra la pausa (true o «true»)
   "alwaysOutputData": True, "onError": "continueRegularOutput"},
  code(F, "Recordatorios (pausa.js)", [660, 560], """
// ── Uso en n8n: un ítem por grupo que lleva 2 h o más sin aviso (pausa.P3 = a). Sin grupos en pausa no sale nada ──
return PAUSA.recordatorios($input.all().map(i => i.json).filter(f => f && f.grupo_wa)).map(r => ({ json: r }));
"""),
  actualizar(F, "Correr hora del aviso", [880, 560], ["pausa_aviso"]),
  avisar(F, "Avisar (sigue en pausa)", [1100, 560], "={{ $('Recordatorios (pausa.js)').item.json.aviso }}", "={{ $('Recordatorios (pausa.js)').item.json.codigo_aviso }}",
         destino="={{ String($('Config').first().json.avisos_al_grupo) === 'true' ? $('Recordatorios (pausa.js)').item.json.grupo_wa : '' }}"),
  {"id": nid(F, 'purga'), "name": "Borrar e15_enviados de más de 7 días", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [440, 760],
   "parameters": {"resource": "row", "operation": "deleteRows", "dataTableId": dt("e15_enviados"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "t", "condition": "lt", "keyValue": "={{ $now.toUTC().minus({ days: 7 }).toISO() }}"}]}, "options": {}},
   "onError": "continueRegularOutput", "notes": "[Por verificar en el editor] nombre exacto de la operación y del filtro «menor que» en Data Tables."},
  {"id": nid(F, 'purga_sen'), "name": "Borrar señales vencidas", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [440, 960],
   "parameters": {"resource": "row", "operation": "deleteRows", "dataTableId": dt("e15_senales"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "vence", "condition": "lt", "keyValue": "={{ $now.toUTC().toISO() }}"}]}, "options": {}},
   "onError": "continueRegularOutput", "notes": "Contexto temporal (señales, 29/11): vencen a las 24 h; W3 borra las de la votación al cerrar el plan."},
  {"id": nid(F, 'nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -320],
   "parameters": {"width": 900, "height": 280, "content":
     "## SW · Pausa del grupo (v0.2 · 28/11, noche) · `n8n/PAUSA-grupo.md`\n"
     "Con la pausa puesta (`e15_grupos.pausa`), **nada automático sale a ese grupo**; lo que el grupo escribe se sigue leyendo. Decidido: `pausa.P1–P3` = (a).\n\n"
     "- **Entrada (E15-00):** HUMANO (P1) o un texto escrito a mano desde el teléfono de Sintonía (P2) → pausa.\n"
     "- **Formulario:** pausar o reanudar con el código `g_…`. Reanudar es solo a mano (P3) y **no reenvía nada**: lista los pasos frenados.\n"
     "- **SW · Reloj** (cada 30 min, `accion = reloj` por la misma entrada): aviso si un grupo lleva 2 h o más en pausa sin aviso; borra `e15_enviados` de más de 7 días.\n"
     "- **SW · Parada E1.5** pausa con `motivo = parada` cuando el error supera el umbral (d3).\n\n"
     "Generado por `n8n/motor/construir-pausa.py` (lógica en `n8n/motor/pausa.js`). Sin texto, nombres ni números en tablas ni avisos. n = 0."}},
]
conexiones = con(
  ("Entrada (E15-00)", "Pedido (E15-00)"), ("Formulario «Pausa del grupo»", "Pedido (formulario)"),
  ("Pedido (E15-00)", "Config"), ("Pedido (formulario)", "Config"),
  ("Grupos", "Recordatorios (pausa.js)"), ("Recordatorios (pausa.js)", "Correr hora del aviso"), ("Correr hora del aviso", "Avisar (sigue en pausa)"),
  ("¿Pedido válido?", "Buscar grupo", 0), ("¿Pedido válido?", "Respuesta", 1),
  ("Buscar grupo", "Decidir (pausa.js)"), ("Decidir (pausa.js)", "¿Cambia?"),
  ("¿Cambia?", "Guardar pausa", 0), ("¿Cambia?", "Respuesta", 1),
  ("Guardar pausa", "Anotar en e15_entrada"), ("Anotar en e15_entrada", "Avisar (cambio)"), ("Avisar (cambio)", "Respuesta"))
# Config es común a los tres disparadores; después se separa: el reloj va a Grupos y al borrado, el pedido a la validación
conexiones["Config"] = {"main": [[{"node": "¿Es el reloj?", "type": "main", "index": 0}]]}
# Reloj único (dec. equipo 28/11, noche): SW · Reloj llama por la misma entrada con accion = reloj, cada 30 min
nodos.append(si(F, "¿Es el reloj?", [440, 360], "$('Pedido (E15-00)').isExecuted && $('Pedido (E15-00)').first().json.accion === 'reloj'"))
conexiones["¿Es el reloj?"] = {"main": [[{"node": "Grupos", "type": "main", "index": 0}, {"node": "Borrar e15_enviados de más de 7 días", "type": "main", "index": 0}, {"node": "Borrar señales vencidas", "type": "main", "index": 0}],
                                         [{"node": "¿Pedido válido?", "type": "main", "index": 0}]]}
sw = {"name": "SW · Pausa del grupo", "nodes": nodos, "connections": conexiones, "settings": AJUSTES, "active": False, "pinData": {}}
instancia.escribir(n8n / 'flujos' / 'sw-pausa-grupo.json', sw)

# ── Parche de SW · Enviar mensaje ───────────────────────────────────────────────────────
E = 'sw-enviar-pausa'
ruta = n8n / 'flujos' / 'sw-enviar-mensaje.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
NUEVOS = ["Leer pausa del grupo", "¿Grupo pausado? (pausa.js)", "¿Frenar?", "Anotar paso frenado", "Avisar: grupo en pausa", "Resultado: grupo en pausa", "Anotar en e15_enviados"]
d["nodes"] = [n for n in d["nodes"] if n["name"] not in NUEVOS]
for k in NUEVOS: d["connections"].pop(k, None)
# Volver al cableado original antes de parchear
d["connections"]["¿Hay grupo y mensaje?"]["main"][0] = [{"node": "¿Hay texto?", "type": "main", "index": 0}]
d["connections"]["Enviar al grupo (Evolution)"]["main"][0] = [{"node": "¿Es encuesta?", "type": "main", "index": 0}]
cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
cfg[:] = [a for a in cfg if a["name"] != "pausa_por_grupo"] + [{"id": "c5", "name": "pausa_por_grupo", "value": "false", "type": "string"}]
d["nodes"] += [
  {"id": nid(E, 'leer'), "name": "Leer pausa del grupo", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1024, 800],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": dt("e15_grupos"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $('Preparar envío').first().json.grupo || '__sin_grupo__' }}"}]},
     "returnAll": False, "limit": 1}, "alwaysOutputData": True, "onError": "continueRegularOutput"},
  code(E, "¿Grupo pausado? (pausa.js)", [1248, 800], """
// ── Uso en n8n: pausa por grupo (PAUSA-grupo.md §3). Con pausa_por_grupo = false no frena nada ──
const g = ($input.all().map(i => i.json).find(f => f && f.grupo_wa)) || null;
const e = $('Entrada').first().json;
const r = PAUSA.frenar(g, { paso: e.paso, texto: e.texto }, $('Config').first().json);   // el texto solo se mira por el 123; no sale de aquí
return [{ json: Object.assign({}, $('¿Hay grupo y mensaje?').first().json, { pausa: r }) }];
"""),
  si(E, "¿Frenar?", [1472, 800], "$json.pausa.frenar === true"),
  dict(actualizar(E, "Anotar paso frenado", [1696, 720], ["pausa_frenados"]), parameters=dict(actualizar(E, "x", [0, 0], ["pausa_frenados"])["parameters"],
    filters={"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $json.pausa.fila_grupo.grupo_wa }}"}]},
    columns={"mappingMode": "defineBelow", "value": {"pausa_frenados": "={{ $json.pausa.fila_grupo.pausa_frenados }}"}, "matchingColumns": [], "schema": []})),
  avisar(E, "Avisar: grupo en pausa", [1920, 720], "={{ $('¿Grupo pausado? (pausa.js)').first().json.pausa.aviso }}",
         "={{ $('¿Grupo pausado? (pausa.js)').first().json.pausa.codigo_aviso }}", plan="={{ $('Entrada').first().json.plan_id || '' }}", destino=""),
  {"id": nid(E, 'res'), "name": "Resultado: grupo en pausa", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [2144, 720],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": "rgp0", "name": "ok", "value": False, "type": "boolean"},
     {"id": "rgp1", "name": "error", "value": "grupo_pausado", "type": "string"},
     {"id": "rgp2", "name": "urgente", "value": "={{ $('¿Grupo pausado? (pausa.js)').first().json.pausa.urgente === true }}", "type": "boolean"},
     {"id": "rgp3", "name": "paso", "value": "={{ $('Entrada').first().json.paso }}", "type": "string"}]}, "options": {}}},
  {"id": nid(E, 'env'), "name": "Anotar en e15_enviados", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1136, 160],
   "parameters": {"resource": "row", "operation": "insert", "dataTableId": dt("e15_enviados"),
     "columns": {"mappingMode": "defineBelow", "value": {"id_mensaje": "={{ $json.key && $json.key.id || '' }}", "grupo_wa": "={{ $('Preparar envío').first().json.grupo }}",
       "paso": "={{ $('Entrada').first().json.paso || '' }}", "t": "={{ $now.toUTC().toISO() }}"}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput", "notes": "pausa.P2: E15-00 busca aquí el id de cada mensaje propio. Sin texto. Se borra a los 7 días (SW · Pausa del grupo)."},
]
# «Avisar: grupo en pausa» va al revisor: aquí no hay destino de prueba (el grupo está en pausa; el aviso sale con su prefijo y no la vuelve a disparar)
d["connections"]["¿Hay grupo y mensaje?"]["main"][0] = [{"node": "Leer pausa del grupo", "type": "main", "index": 0}]
d["connections"].update(con(("Leer pausa del grupo", "¿Grupo pausado? (pausa.js)"), ("¿Grupo pausado? (pausa.js)", "¿Frenar?"),
  ("¿Frenar?", "Anotar paso frenado", 0), ("¿Frenar?", "¿Hay texto?", 1), ("Anotar paso frenado", "Avisar: grupo en pausa"),
  ("Avisar: grupo en pausa", "Resultado: grupo en pausa"), ("Anotar en e15_enviados", "¿Es encuesta?")))
d["connections"]["Enviar al grupo (Evolution)"]["main"][0] = [{"node": "Anotar en e15_enviados", "type": "main", "index": 0}]
nota = next(n for n in d["nodes"] if n["name"] == "Nota")
txt = nota["parameters"]["content"].split("\n\n**Pausa por grupo")[0]
nota["parameters"]["content"] = txt + ("\n\n**Pausa por grupo** (`n8n/PAUSA-grupo.md`, parche de `n8n/motor/construir-pausa.py`): con `pausa_por_grupo = true` y "
  "`e15_grupos.pausa` puesta, no sale nada a ese grupo: anota el paso frenado y avisa (urgente si es de seguridad). Cada texto enviado deja su `id` en `e15_enviados` (sin texto).")
instancia.escribir(ruta, d)
for f in ('sw-pausa-grupo.json', 'sw-enviar-mensaje.json'):
    b = (n8n / 'flujos' / f).read_bytes()
    print('✓ n8n/flujos/%s (%d nodos, sha %s)' % (f, len(json.loads(b)["nodes"]), hashlib.sha256(b).hexdigest()[:12]))
