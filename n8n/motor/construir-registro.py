#!/usr/bin/env python3
"""Registro de acciones y escalamientos, y parada de E1.5 al 40 % (d3 = B, dec. equipo 28/11, noche).
Genera n8n/flujos/sw-escalamientos.json y n8n/flujos/sw-parada.json, y parchea n8n/flujos/sw-enviar-mensaje.json y
n8n/flujos/sw-avisar-revisor.json. Se genera, no se edita a mano. Se puede correr varias veces: quita lo que agregó y lo vuelve a poner.
Orden: python3 n8n/motor/construir-pausa.py y después este (los dos parchean SW · Enviar).
Uso: python3 n8n/motor/construir-registro.py

- SW · Enviar: cada resultado deja una fila en e15_acciones (enviado, bloqueado, fallo_envio o frenado), sin texto.
- SW · Avisar revisor: cada aviso abre un escalamiento en e15_escalamientos (salvo pausa_*, grupo_pausado*, parada_*) y lleva
  su código y el enlace del formulario «Cerrar escalamiento».
- SW · Escalamientos: formulario al cerrar (causa y minutos: «Mago in»; d6 decide cómo se mide). Sin aviso, con el código del
  grupo, registra un mensaje del motor que hubo que corregir (error visible).
- SW · Parada E1.5: la llama SW · Reloj; al cierre de cada etapa calcula el acumulado (motor/parada.js) y, si supera el umbral,
  pausa los grupos contados con SW · Pausa del grupo (motivo parada) y avisa.
Sin claves ni números: credenciales, tablas y la URL del formulario se eligen en n8n. n = 0 (verificación técnica).
"""
import json, pathlib, re, uuid, hashlib
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB_REG = js(raiz / 'registro.js')
LIB_PAR = LIB_REG + '\n' + js(raiz / 'parada.js')
AVISAR_ID = "vH5Q2DxwhLl7rP4p"
AVISAR = {"__rl": True, "mode": "id", "value": AVISAR_ID, "cachedResultName": "SW · Avisar revisor"}
PAUSA = {"__rl": True, "mode": "id", "value": "PEGAR_ID_SW_PAUSA", "cachedResultName": "SW · Pausa del grupo"}
ERRORES = "ZtjMHX8opJzakkm0"
T_PLANES = "Y4jUSn8qX988jY2A"
AJUSTES = {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
CRED_FORM = {"httpBasicAuth": {"name": "Sintonia formulario pausa (basic)"}}
def dt(nombre):
    if nombre == "e15_planes": return {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": nombre}
    if nombre == "e15_grupos": return {"__rl": True, "mode": "id", "value": "MOFzZjdD3zSGjoDr", "cachedResultName": nombre}   # instancia.py
    return {"__rl": True, "mode": "list", "value": "", "cachedResultName": nombre}   # se enlaza en el editor
def nid(f, n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{f}/{n}'))
def esquema(cols): return [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in cols]
def code(f, nombre, pos, cuerpo, lib=''):
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos,
            "parameters": {"jsCode": (lib + '\n' if lib else '') + cuerpo}}
def si(f, nombre, pos, expr, **extra):
    d = {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos,
         "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
           "conditions": [{"id": nid(f, nombre + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                           "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
    d.update(extra); return d
def insertar(f, nombre, pos, tabla, valores, **extra):
    d = {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": pos,
         "parameters": {"resource": "row", "operation": "insert", "dataTableId": dt(tabla),
           "columns": {"mappingMode": "defineBelow", "value": valores, "matchingColumns": [], "schema": esquema(valores)}, "options": {}},
         "onError": "continueRegularOutput", "alwaysOutputData": True}
    d.update(extra); return d
def leer(f, nombre, pos, tabla, filtros=None, limite=None):
    p = {"resource": "row", "operation": "get", "dataTableId": dt(tabla), "matchType": "allConditions",
         "filters": {"conditions": filtros or []}, "returnAll": limite is None}
    if limite: p["limit"] = limite
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": pos,
            "parameters": p, "alwaysOutputData": True, "executeOnce": True, "onError": "continueRegularOutput"}
def sub(f, nombre, pos, wf, valores, modo="once", **extra):
    d = {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": pos,
         "parameters": {"source": "database", "workflowId": wf, "mode": modo,
           "workflowInputs": {"mappingMode": "defineBelow", "value": valores, "matchingColumns": [], "schema": esquema(valores)},
           "options": {"waitForSubWorkflow": True}}, "onError": "continueRegularOutput", "alwaysOutputData": True}
    d.update(extra); return d
def con(*pares):
    c = {}
    for a, b, *k in pares:
        salida = k[0] if k else 0
        c.setdefault(a, {"main": []})
        while len(c[a]["main"]) <= salida: c[a]["main"].append([])
        c[a]["main"][salida].append({"node": b, "type": "main", "index": 0})
    return c
def escribir(nombre_archivo, d):
    instancia.escribir(n8n / 'flujos' / nombre_archivo, d); b = (n8n / 'flujos' / nombre_archivo).read_bytes()
    print('✓ n8n/flujos/%s (%d nodos, sha %s)' % (nombre_archivo, len(d["nodes"]), hashlib.sha256(b).hexdigest()[:12]))

# ── 1 · Parche de SW · Enviar mensaje: una fila en e15_acciones por resultado ─────────────────────────────
E = 'sw-enviar-registro'
ruta = n8n / 'flujos' / 'sw-enviar-mensaje.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
RESULTADOS = {"Resultado: enviado y registrado": "enviado", "Resultado: enviado (sin evento)": "enviado", "Resultado: enviado, evento falló": "enviado",
              "Resultado: envío fallido": "fallo_envio", "Resultado: sin grupo": "bloqueado", "Resultado: pausado": "frenado", "Resultado: grupo en pausa": "frenado"}
CAUSA = {"fallo_envio": "envio_fallido", "bloqueado": "={{ $('Validar encuesta').first().json.encuesta_valida === false ? 'encuesta_invalida' : 'sin_grupo_o_texto' }}",
         "frenado": "={{ $('¿Envíos activos?').isExecuted && String($('Config').first().json.envios_pausados) === 'true' ? 'envios_pausados' : 'grupo_pausado' }}", "enviado": ""}
nombre_reg = lambda r: "Anotar acción (" + r.split(': ', 1)[1] + ")"
mios = {n["name"] for n in d["nodes"] if n["name"].startswith("Anotar acción (")}
# Quitar lo de antes: quien apuntaba a «Anotar acción (x)» vuelve a apuntar a su resultado
siguiente = {m: d["connections"].get(m, {"main": [[]]})["main"][0][0]["node"] for m in mios if d["connections"].get(m)}
for a, c in d["connections"].items():
    for rama in c["main"]:
        for x in rama:
            if x["node"] in siguiente: x["node"] = siguiente[x["node"]]
d["nodes"] = [n for n in d["nodes"] if n["name"] not in mios]
for m in mios: d["connections"].pop(m, None)
ETAPA = ("(p => /^\\/(opciones|opcion_\\d|dia|encuesta|recordatorio|empate)/.test(p) ? 'votacion' : /^\\/(confirmado|salida|reprogramar)/.test(p) ? 'confirmacion'"
         " : /^\\/(hoy|checkpoint|todos|llegaron|no_llega)/.test(p) ? 'dia' : /^\\/(en_casa|retro|pulso)/.test(p) ? 'cierre' : /^\\/(ingreso|bienvenida)/.test(p) ? 'entrada' : 'otra')"
         "(String($('Entrada').first().json.paso || ''))")   # igual que REGISTRO.etapaDe (motor/registro.js)
pos = {n["name"]: n["position"] for n in d["nodes"]}
for r, res in RESULTADOS.items():
    if r not in pos: continue
    nn = nombre_reg(r)
    for a, c in d["connections"].items():
        for rama in c["main"]:
            for x in rama:
                if x["node"] == r: x["node"] = nn
    vals = {"t": "={{ $now.toUTC().toISO() }}",
            "grupo_id": "={{ $('Leer pausa del grupo').isExecuted ? ($('Leer pausa del grupo').first()?.json?.grupo_id || '') : '' }}",
            "plan_id": "={{ $('Entrada').first().json.plan_id || '' }}", "flujo": "", "etapa": "={{ " + ETAPA + " }}",
            "tipo": "={{ $('Entrada').first().json.paso || '' }}", "resultado": res, "causa": CAUSA[res],
            "ref": "={{ ($('Enviar al grupo (Evolution)').isExecuted ? $('Enviar al grupo (Evolution)').first()?.json?.key?.id : '') || ($('Enviar encuesta (Evolution)').isExecuted ? $('Enviar encuesta (Evolution)').first()?.json?.key?.id : '') || '' }}"}
    x, y = pos[r]
    d["nodes"].append(dict(insertar(E, nn, [x - 112, y + 112], "e15_acciones", vals),
                           notes="d3: una fila por resultado, sin texto (motor/registro.js). Si la tabla no está enlazada, sigue al resultado igual."))
    d["connections"][nn] = {"main": [[{"node": r, "type": "main", "index": 0}]]}
nota = next(n for n in d["nodes"] if n["name"] == "Nota")
txt = nota["parameters"]["content"].split("\n\n**Registro (d3)")[0]
nota["parameters"]["content"] = txt + ("\n\n**Registro (d3)** (`n8n/motor/construir-registro.py`): cada resultado deja una fila en `e15_acciones` "
  "(`enviado`, `bloqueado`, `fallo_envio` o `frenado`) con el paso, la etapa y el id del mensaje, sin texto. La lee `SW · Parada E1.5`.")
instancia.escribir(ruta, d)
print('✓ n8n/flujos/sw-enviar-mensaje.json (%d nodos, sha %s)' % (len(d["nodes"]), hashlib.sha256(ruta.read_bytes()).hexdigest()[:12]))

# ── 2 · Parche de SW · Avisar revisor: cada aviso abre un escalamiento ────────────────────────────────────
A = 'sw-avisar-registro'
ruta = n8n / 'flujos' / 'sw-avisar-revisor.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
NUEVOS = ["Abrir escalamiento (registro.js)", "¿Abre escalamiento?", "Guardar escalamiento", "¿Enviar aviso?", "Planes del grupo", "Grupo del aviso"]
# v0.3 (hallazgo D, 4/12): la entrada recibe grupo_wa para resolver el plan de los avisos que llegan sin plan_id
ent = next(n for n in d["nodes"] if n["name"] == "Entrada")["parameters"]["workflowInputs"]["values"]
if not any(v["name"] == "grupo_wa" for v in ent): ent.append({"name": "grupo_wa", "type": "string"})
d["nodes"] = [n for n in d["nodes"] if n["name"] not in NUEVOS]
for k in NUEVOS: d["connections"].pop(k, None)
cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
cfg[:] = [a for a in cfg if a["name"] not in ("form_url", "enviar_aviso")] + [{"id": "c4", "name": "form_url", "value": "", "type": "string"},
    # 4/12 (dec. José): sin mensajes al revisor en este sprint; el escalamiento se sigue registrando en e15_escalamientos
    {"id": "c5", "name": "enviar_aviso", "value": "false", "type": "string"}]
for a in cfg: a["value"] = a["value"].replace("$('Entrada').item.", "$('Entrada').first().") if isinstance(a["value"], str) else a["value"]
comp = next(n for n in d["nodes"] if n["name"] == "Componer aviso")
comp["parameters"]["assignments"]["assignments"][0]["value"] = (
    "={{ '⚠️ Sintonía E1.5' + ($('Entrada').first().json.plan_id ? ' · plan ' + $('Entrada').first().json.plan_id : '') + ': ' + ($('Entrada').first().json.motivo || 'error desconocido')"
    " + ($('Entrada').first().json.codigo ? ' (código: ' + $('Entrada').first().json.codigo + ')' : '') + '.'"
    " + ($('Entrada').first().json.plan_id && !String($('Entrada').first().json.codigo || '').startsWith('pulso_') ? ' Usa «Pasar al mago» en la consola. No se envió nada al grupo.' : '')"
    " + ($('Abrir escalamiento (registro.js)').isExecuted ? ($('Abrir escalamiento (registro.js)').first().json.sufijo || '') : '') }}")
env = next(n for n in d["nodes"] if n["name"] == "Enviar al revisor (Evolution)")
for k in ("url", "jsonBody"):
    env["parameters"][k] = env["parameters"][k].replace("$('Config').item.", "$('Config').first().").replace("$('Entrada').item.", "$('Entrada').first().")
d["nodes"] += [
  code(A, "Abrir escalamiento (registro.js)", [440, 200], """
// ── Uso en n8n: ¿este aviso abre un escalamiento? (d3 y minutos de «Mago in»). Sin texto del grupo ni nombres ──
const e = $('Entrada').first().json, c = $('Config').first().json;
const g = REGISTRO.delGrupo(e.grupo_wa, $('Planes del grupo').all().map((i) => i.json), $('Grupo del aviso').all().map((i) => i.json));
return [{ json: REGISTRO.abrir({ plan_id: e.plan_id || g.plan_id, grupo_id: g.grupo_id, motivo: e.motivo, codigo: e.codigo }, { form_url: c.form_url }) }];
""", LIB_REG),
  si(A, "¿Abre escalamiento?", [660, 200], "$json.abre === true"),
  leer(A, "Planes del grupo", [220, 380], "e15_planes", [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $('Entrada').first().json.grupo_wa || '-' }}"}]),
  leer(A, "Grupo del aviso", [440, 380], "e15_grupos", [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $('Entrada').first().json.grupo_wa || '-' }}"}]),
  si(A, "¿Enviar aviso?", [1210, 0], "String($('Config').first().json.enviar_aviso) === 'true'"),
  insertar(A, "Guardar escalamiento", [880, 120], "e15_escalamientos",
           {k: "={{ $('Abrir escalamiento (registro.js)').first().json.fila." + k + " }}" for k in
            ["esc_id", "t_abre", "grupo_id", "plan_id", "flujo", "motivo", "codigo", "t_cierre", "causa", "minutos", "minutos_reloj", "quien"]},
           notes="Si la tabla no está enlazada, el aviso sale igual (con su código)."),
]
for n in d["nodes"]:
    if n["name"] == "Componer aviso": n["position"] = [1100, 0]
    if n["name"] == "Enviar al revisor (Evolution)": n["position"] = [1430, 0]
    if n["name"] == "Resultado OK": n["position"] = [1540, -80]
    if n["name"] == "Resultado fallo": n["position"] = [1540, 120]
d["connections"] = con(("Entrada", "Config"), ("Config", "Planes del grupo"), ("Planes del grupo", "Grupo del aviso"), ("Grupo del aviso", "Abrir escalamiento (registro.js)"), ("Abrir escalamiento (registro.js)", "¿Abre escalamiento?"),
  ("¿Abre escalamiento?", "Guardar escalamiento", 0), ("¿Abre escalamiento?", "Componer aviso", 1), ("Guardar escalamiento", "Componer aviso"),
  ("Componer aviso", "¿Enviar aviso?"), ("¿Enviar aviso?", "Enviar al revisor (Evolution)", 0), ("¿Enviar aviso?", "Resultado OK", 1),
  ("Enviar al revisor (Evolution)", "Resultado OK"), ("Enviar al revisor (Evolution)", "Resultado fallo", 1))
d.setdefault("settings", {}).update({"errorWorkflow": ERRORES})
nota = next(n for n in d["nodes"] if n["name"] == "Nota")
txt = nota["parameters"]["content"].split("\n\n**Escalamientos (d3)")[0]
nota["parameters"]["content"] = txt + ("\n\n**Escalamientos (d3)** (`n8n/motor/construir-registro.py`): cada aviso abre una fila en `e15_escalamientos` "
  "(menos `pausa_*`, `grupo_pausado*` y `parada_*`) y lleva su código y, con `form_url` en Config, el enlace de «Cerrar escalamiento».")
instancia.escribir(ruta, d)
print('✓ n8n/flujos/sw-avisar-revisor.json (%d nodos, sha %s)' % (len(d["nodes"]), hashlib.sha256(ruta.read_bytes()).hexdigest()[:12]))

# ── 3 · SW · Escalamientos: formulario «Cerrar escalamiento» ───────────────────────────────────────────────
F = 'sw-escalamientos'
CAUSAS = ["El motor falló (no entendió, se trabó o salió mal)", "Corregí o retiré un mensaje del motor",
          "La persona pidió HUMANO por su cuenta", "Por diseño (este paso lo hace una persona)"]
COLS_CIERRE = ["t_cierre", "causa", "minutos", "minutos_reloj", "quien"]
COLS_TODAS = ["esc_id", "t_abre", "grupo_id", "plan_id", "flujo", "motivo", "codigo"] + COLS_CIERRE
C = "$('Cerrar (registro.js)').first().json"
nodos = [
  {"id": nid(F, 'form'), "name": "Formulario «Cerrar escalamiento»", "type": "n8n-nodes-base.formTrigger", "typeVersion": 2.2, "position": [0, 0],
   "webhookId": nid(F, 'form-webhook'),
   "parameters": {"authentication": "basicAuth", "formTitle": "Cerrar escalamiento · Sintonía E1.5",
     "formDescription": "Al terminar de atender un aviso del motor. La causa decide si cuenta como error en la parada de E1.5 (d3) y los minutos van a «Mago in». Sin nombres ni números de nadie.",
     "formFields": {"values": [
       {"fieldType": "hiddenField", "fieldName": "esc_id"},
       {"fieldLabel": "Código del aviso", "placeholder": "e_… (si no vino en el enlace)"},
       {"fieldLabel": "Código del grupo", "placeholder": "g_… (solo si no hubo aviso: un mensaje del motor que corregiste)"},
       {"fieldLabel": "Causa", "fieldType": "dropdown", "fieldOptions": {"values": [{"option": c} for c in CAUSAS]}, "requiredField": True},
       {"fieldLabel": "Minutos que le dedicaste", "fieldType": "number", "requiredField": True},
       {"fieldLabel": "Tu alias", "placeholder": "Sin números"}]},
     "responseMode": "lastNode", "options": {"path": "e15-cerrar-escalamiento"}},
   "credentials": CRED_FORM,
   "notes": "esc_id llega por el enlace del aviso (?esc_id=…, campo oculto). Si el campo oculto no existe en esta versión de n8n, se borra y se usa «Código del aviso»."},
  code(F, "Pedido (registro.js)", [220, 0], """
// ── Uso en n8n: formulario → pedido. Sin código de aviso pero con el del grupo, registra una corrección (error visible de d3) ──
const f = Object.assign({}, $input.first().json);
if (!f.esc_id && f['Código del aviso']) f.esc_id = f['Código del aviso'];
return [{ json: REGISTRO.leerFormulario(f) }];
""", LIB_REG),
  si(F, "¿Pedido válido?", [440, 0], "$json.ok === true"),
  si(F, "¿Corrección sin aviso?", [660, -80], "$json.nueva === true"),
  leer(F, "Buscar escalamiento", [880, 0], "e15_escalamientos", [{"keyName": "esc_id", "condition": "eq", "keyValue": "={{ $('Pedido (registro.js)').first().json.esc_id }}"}], limite=1),
  code(F, "Cerrar (registro.js)", [1100, -80], """
// ── Uso en n8n: cierra la fila (o crea y cierra una corrección sin aviso). Volver a cerrar corrige causa y minutos ──
const p = $('Pedido (registro.js)').first().json;
const fila = p.nueva ? null : ($('Buscar escalamiento').all().map(i => i.json).find(r => r && r.esc_id) || null);
return [{ json: REGISTRO.cerrar(fila, p) }];
""", LIB_REG),
  si(F, "¿Cerró?", [1320, -80], "$json.ok === true"),
  si(F, "¿Fila nueva?", [1540, -160], "$json.nueva === true"),
  insertar(F, "Guardar corrección", [1760, -240], "e15_escalamientos", {k: "={{ " + C + ".fila." + k + " }}" for k in COLS_TODAS}, onError="continueErrorOutput"),
  {"id": nid(F, 'upd'), "name": "Guardar cierre", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1760, -80],
   "parameters": {"resource": "row", "operation": "update", "dataTableId": dt("e15_escalamientos"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "esc_id", "condition": "eq", "keyValue": "={{ " + C + ".fila.esc_id }}"}]},
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ " + C + ".fila." + k + " }}" for k in COLS_CIERRE}, "matchingColumns": [], "schema": esquema(COLS_CIERRE)},
     "options": {}}, "onError": "continueErrorOutput"},
  {"id": nid(F, 'resp'), "name": "Respuesta", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [2000, 0],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid(F, 'r1'), "name": "mensaje", "value": "={{ $('Cerrar (registro.js)').isExecuted ? " + C + ".mensaje : $('Pedido (registro.js)').first().json.mensaje }}", "type": "string"}]}, "options": {}}},
  {"id": nid(F, 'resp-mal'), "name": "Respuesta: no se guardó", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [2000, 160],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid(F, 'r2'), "name": "mensaje", "value": "No se pudo guardar en e15_escalamientos: revisa que la tabla esté enlazada y vuelve a enviar.", "type": "string"}]}, "options": {}}},
  {"id": nid(F, 'nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -460],
   "parameters": {"width": 980, "height": 300, "content":
     "## SW · Escalamientos (v0.1 · 28/11, noche) · formulario «Cerrar escalamiento»\n"
     "Quien atendió un aviso del motor marca **la causa** y **sus minutos** (dec. equipo 28/11, noche). La causa decide si cuenta como error en la parada de E1.5 "
     "(d3 = B, la valida Néstor): «el motor falló» y «corregí o retiré un mensaje» cuentan; HUMANO por su cuenta y los pasos por diseño no. "
     "Los minutos van a «Mago in»; cómo se comparan con E1 lo decide Néstor (d6). También se guarda el tiempo de reloj desde el aviso.\n\n"
     "- **Con el enlace del aviso** (`?esc_id=…`): cierra ese escalamiento. Volver a enviarlo corrige.\n"
     "- **Sin aviso**, con el código del grupo: registra un mensaje del motor que hubo que corregir (error visible).\n\n"
     "Generado por `n8n/motor/construir-registro.py` (lógica en `n8n/motor/registro.js`). Tabla `e15_escalamientos`, sin texto del grupo ni nombres. n = 0."}},
]
conexiones = con(("Formulario «Cerrar escalamiento»", "Pedido (registro.js)"), ("Pedido (registro.js)", "¿Pedido válido?"),
  ("¿Pedido válido?", "¿Corrección sin aviso?", 0), ("¿Pedido válido?", "Respuesta", 1),
  ("¿Corrección sin aviso?", "Cerrar (registro.js)", 0), ("¿Corrección sin aviso?", "Buscar escalamiento", 1),
  ("Buscar escalamiento", "Cerrar (registro.js)"), ("Cerrar (registro.js)", "¿Cerró?"),
  ("¿Cerró?", "¿Fila nueva?", 0), ("¿Cerró?", "Respuesta", 1),
  ("¿Fila nueva?", "Guardar corrección", 0), ("¿Fila nueva?", "Guardar cierre", 1),
  ("Guardar corrección", "Respuesta", 0), ("Guardar corrección", "Respuesta: no se guardó", 1),
  ("Guardar cierre", "Respuesta", 0), ("Guardar cierre", "Respuesta: no se guardó", 1))
escribir('sw-escalamientos.json', {"name": "SW · Escalamientos", "nodes": nodos, "connections": conexiones, "settings": AJUSTES, "active": False, "pinData": {}})

# ── 4 · SW · Parada E1.5 ────────────────────────────────────────────────────────────────────────────────────
F = 'sw-parada'
# d3 aprobada por Néstor el 29/11 (A4): con d3 = nestor_29_11, parada.js v0.3 no calcula si un valor cambia. minimo_acciones = 10 (d3.3 = A, dec. equipo 3/12, antes de los datos);
# grupos_contados vacío en el repo (en pruebas, el código del grupo del equipo; con el grupo real, el suyo)
CFG = [("activo", "true"), ("d3", "nestor_29_11"), ("umbral", "0.40"), ("supera", "mayor_que"), ("alcance", "global"), ("calculo", "etapa_acumulado"),
       ("cuadre_votos", "true"), ("dudosos", "no_cuentan"), ("minimo_acciones", "10"), ("grupos_contados", ""), ("pausar", "true"),
       ("codigos_error", ""), ("codigos_diseno", "")]
R = "$('Calcular (parada.js)').first().json"
LECTURAS = [("Leer planes", "e15_planes"), ("Leer grupos", "e15_grupos"), ("Leer acciones", "e15_acciones"), ("Leer escalamientos", "e15_escalamientos"),
            ("Leer entrada", "e15_entrada"), ("Leer encuestas", "e15_encuestas"), ("Leer paradas", "e15_parada")]
nodos = [
  {"id": nid(F, 'in'), "name": "Desde SW · Reloj", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.1, "position": [0, 0],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": "origen", "type": "string"}]}}},
  {"id": nid(F, 'cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 0], "executeOnce": True,
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid(F, 'c/' + k), "name": k, "value": v, "type": "string"} for k, v in CFG]}, "options": {}},
   "notes": "grupos_contados: códigos g_… de los grupos que cuentan (vacío = no calcula; los grupos en modo prueba no cuentan). En pruebas, el del grupo del equipo. umbral, alcance y códigos: d3, los valida Néstor antes del grupo de E1.5."},
  si(F, "¿Activo?", [440, 0], "String($('Config').first().json.activo) === 'true'"),
]
x = 660
for nom, tabla in LECTURAS:
    nodos.append(leer(F, nom, [x, 0], tabla)); x += 220
nodos += [
  code(F, "Calcular (parada.js)", [x, 0], """
// ── Uso en n8n: d3 = B. Al cierre de cada etapa, acumulado desde el inicio; sin texto del grupo ni nombres ──
const filas = (n) => $(n).all().map(i => i.json).filter(r => r && Object.keys(r).length);
const r = PARADA.evaluar({ planes: filas('Leer planes'), grupos: filas('Leer grupos'), acciones: filas('Leer acciones'),
  escalamientos: filas('Leer escalamientos'), entradas: filas('Leer entrada'), encuestas: filas('Leer encuestas'),
  previas: filas('Leer paradas'), cfg: $('Config').first().json });
return [{ json: r }];
""", LIB_PAR),
  si(F, "¿Etapas nuevas?", [x + 220, 0], "($json.filas || []).length > 0"),
  si(F, "¿Config fuera de d3?", [x + 440, 160], R + ".motivo === 'config_fuera_de_d3'"),
  code(F, "Filas a guardar", [x + 440, -80], "return " + R + ".filas.map(f => ({ json: f }));"),
  insertar(F, "Guardar en e15_parada", [x + 660, -80], "e15_parada",
           {k: "={{ $json." + k + " }}" for k in ["t", "alcance", "etapa", "plan_id", "n_acciones", "n_errores", "tasa", "umbral", "supera", "accion"]}),
  si(F, "¿Supera?", [x + 880, -80], R + ".motivo === 'supera'", executeOnce=True),
  code(F, "Grupos a pausar", [x + 1100, -160], "const g = " + R + ".pausar || [];\nreturn g.length ? g.map(x => ({ json: x })) : [{ json: { saltar: true } }];"),
  si(F, "¿Pausar este?", [x + 1320, -160], "$json.saltar !== true"),
  sub(F, "Pausar (SW · Pausa del grupo)", [x + 1540, -240], PAUSA,
      {"accion": "pausar", "motivo": "parada", "por": "motor", "grupo_wa": "={{ $json.grupo_wa }}", "grupo_id": "={{ $json.grupo_id }}"}, modo="each"),
  sub(F, "Avisar: parada", [x + 1760, -120], AVISAR, {"plan_id": "", "motivo": "={{ " + R + ".aviso }}", "codigo": "={{ " + R + ".codigo_aviso }}"},
      executeOnce=True),
  {"id": nid(F, 'nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -480],
   "parameters": {"width": 1200, "height": 330, "content":
     "## SW · Parada E1.5 (parada.js v0.3 · 29/11: d3 aprobada por Néstor) · regla: se para si el error supera el 40 % frente a lo ejecutado\n"
     "Definición construida con la propuesta del equipo (d3 = B; **la valida Néstor antes del grupo de E1.5** y no se mueve después de ver datos):\n"
     "- **Error:** escalamiento forzado (el motor falló) o mensaje que hubo que corregir, según la causa del formulario «Cerrar escalamiento»; sin causa, el código del aviso (provisional). "
     "HUMANO por su cuenta y los pasos por diseño no cuentan.\n"
     "- **Base:** mensajes enviados + bloqueados + envíos fallidos (`e15_acciones`) + votos de las encuestas nativas (`e15_entrada`). Lo frenado por una pausa no cuenta.\n"
     "- **Cuándo:** al cierre de cada etapa (votación, confirmación, día, cierre), con el acumulado; `minimo_acciones` = 10 (d3.3 = A, 3/12). Una fila por plan y etapa en `e15_parada`.\n"
     "- **Config fija (d3 = nestor_29_11):** umbral 0,40, supera = mayor que, global, por etapa acumulado, cuadre de votos, dudosos sin formulario no cuentan. Si algo cambia, no calcula y avisa.\n"
     "- **Al superarlo** (dec. equipo 28/11, noche): pausa los grupos contados (`SW · Pausa del grupo`, motivo `parada`) y avisa. Solo una persona la quita.\n\n"
     "Solo cuentan los grupos de `grupos_contados` (vacío = no calcula). La llama `SW · Reloj`. Generado por `n8n/motor/construir-registro.py` "
     "(lógica en `n8n/motor/parada.js`). Pegar el id de `SW · Pausa del grupo` en «Pausar». n = 0."}},
]
pares = [("Desde SW · Reloj", "Config"), ("Config", "¿Activo?"), ("¿Activo?", LECTURAS[0][0], 0)]
pares += [(LECTURAS[i][0], LECTURAS[i + 1][0]) for i in range(len(LECTURAS) - 1)]
pares += [(LECTURAS[-1][0], "Calcular (parada.js)"), ("Calcular (parada.js)", "¿Etapas nuevas?"), ("¿Etapas nuevas?", "Filas a guardar", 0), ("¿Etapas nuevas?", "¿Config fuera de d3?", 1), ("¿Config fuera de d3?", "Avisar: parada", 0),
          ("Filas a guardar", "Guardar en e15_parada"), ("Guardar en e15_parada", "¿Supera?"), ("¿Supera?", "Grupos a pausar", 0),
          ("Grupos a pausar", "¿Pausar este?"), ("¿Pausar este?", "Pausar (SW · Pausa del grupo)", 0), ("¿Pausar este?", "Avisar: parada", 1),
          ("Pausar (SW · Pausa del grupo)", "Avisar: parada")]
escribir('sw-parada.json', {"name": "SW · Parada E1.5", "nodes": nodos, "connections": con(*pares), "settings": AJUSTES, "active": False, "pinData": {}})
