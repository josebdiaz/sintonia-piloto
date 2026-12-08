#!/usr/bin/env python3
"""grp.G1 = B · genera `SW · Crear grupo` (n8n/flujos/sw-crear-grupo.json) desde motor/crear-grupo.js y relay/firma.js, y agrega su
paso a `SW · Reloj` (interruptor `crear_grupo = false`). v0.1, 29/11/2026. n = 0. Plan: n8n/PLAN-grupos.md §8; pruebas: n8n/PRUEBA-grupos.md.
Decidido (equipo, 29/11): flujo completo con el grupo del equipo; cuando funcione, se migra el número y va a una persona real.
Dos entradas al mismo «Normalizar entrada» (PRUEBA-E2E.md §5): el reloj (cada 30 min) y un formulario con `grupo_id` para las pruebas.
  view=motor → candidatos (crear-grupo.js) → cerrar_reclutamiento del motor (si estaba en reclutando; el backend nunca excluye) →
  relay POST /grupo (firmado) → e15_grupos (origen = motor, t_bienvenida) → relay POST /grupo/confirmar (recién ahí el filtro lo deja
  pasar) → eventos grupo_creado / invitacion_enviada → bienvenida (W0) → aviso a una persona con los conteos.
Correr DESPUÉS de construir-aceptacion.py (comparte la cadena de SW · Reloj). Uso: python3 n8n/motor/construir-crear-grupo.py
"""
import json, pathlib, re, uuid, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import instancia
raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p): return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
FIRMA = js(n8n / 'relay' / 'firma.js')
LIB = js(raiz / 'crear-grupo.js')
BACKEND = re.search(r'^BACKEND\s*=\s*"([^"]+)"', (raiz / 'construir-w1.py').read_text(encoding='utf-8'), re.M).group(1)
AJ = {"errorWorkflow": instancia.FLUJOS["SW · Errores del motor"], "executionOrder": "v1", "timezone": "America/Bogota",
      "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
F = 'sw-crear-grupo'
def nid(n, f=F): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{f}/{n}'))
def si(n, pos, expr, f=F):
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos, "parameters": {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(n + 'c', f), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def sub(n, pos, flujo, valores, modo="each", esperar=True, f=F):
    return {"id": nid(n, f), "name": n, "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": pos,
      "parameters": {"source": "database", "workflowId": instancia.flujo_ref(flujo), "mode": modo,
        "workflowInputs": {"mappingMode": "defineBelow", "value": valores, "matchingColumns": [],
          "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in valores]},
        "options": {"waitForSubWorkflow": esperar}}, "onError": "continueRegularOutput", "alwaysOutputData": True}
def code(n, pos, cuerpo, lib=''):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos, "parameters": {"jsCode": (lib + '\n' if lib else '') + cuerpo}}
def http_relay(n, pos, cuerpo_expr):
    return {"id": nid(n), "name": n, "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": pos,
      "parameters": {"method": "POST", "url": "={{ $('Config').first().json.relay_base }}" + ("/grupo" if "confirmar" not in n else "/grupo/confirmar"),
        "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth", "sendBody": True, "contentType": "json", "specifyBody": "json",
        "jsonBody": cuerpo_expr, "options": {"response": {"response": {"fullResponse": True, "neverError": True}}, "timeout": 90000}},
      "credentials": {"httpHeaderAuth": {"name": "Sintonia relay salida (bearer)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True}
def backend(n, pos, cuerpo_expr, nota=""):
    d = {"id": nid(n), "name": n, "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": pos,
      "parameters": {"method": "POST", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
        "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": cuerpo_expr,
        "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
      "credentials": instancia.CRED["motor_body"], "onError": "continueRegularOutput", "alwaysOutputData": True, "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 3000}
    if nota: d["notes"] = nota
    return d
CFG = [("activo", "false"), ("backend_url", BACKEND), ("relay_base", "PEGAR_URL_BASE_DEL_RELAY_DE_SALIDA"), ("firma_clave", "PEGAR_EN_N8N"),
       ("solo_grupos", ""), ("todos", "false"), ("avisar_siempre", "true")]
X = "$('Candidatos (crear-grupo.js)').item.json"
R = "$('Leer respuesta (crear-grupo.js)').item.json"
nodos = [
  {"id": nid('in'), "name": "Desde SW · Reloj", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.1, "position": [0, 100],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": "origen", "type": "string"}]}}},
  {"id": nid('form'), "name": "Formulario (pruebas)", "type": "n8n-nodes-base.formTrigger", "typeVersion": 2.2, "position": [0, 300], "webhookId": nid('form_hook'),
   "parameters": {"formTitle": "Crear grupo (E1.5, pruebas)", "formDescription": "Sintonía E1.5 · El motor crea el grupo de WhatsApp de un grupo_id de prueba del equipo (solo_grupos).",
     "formFields": {"values": [{"fieldLabel": "grupo_id", "placeholder": "g_0000000000", "requiredField": True}]},
     "authentication": "basicAuth", "options": {"path": "sintonia-e15-crear-grupo", "respondWithOptions": {"values": {"formSubmittedText": "Listo. Si el grupo_id está en solo_grupos y su parche está completo, el motor crea el grupo; el resultado llega como aviso."}}}},
   "credentials": instancia.CRED["form_basic"]},
  # v0.2 · grp.G5 (dec. José, 7/12): el backend 2.14.0 avisa cuando un parche de E1.5 queda completo y el grupo se crea solo
  {"id": nid('hook'), "name": "Backend: parche completo", "type": "n8n-nodes-base.webhook", "typeVersion": 2, "position": [0, 500], "webhookId": nid('hook_id'),
   "parameters": {"httpMethod": "POST", "path": "sintonia-e15-parche-completo", "authentication": "headerAuth", "responseMode": "onReceived", "options": {}},
   "credentials": {"httpHeaderAuth": {"name": "Sintonia backend parche completo (header)"}},
   "notes": "Credencial Header Auth: nombre X-Sintonia-Hook, valor = MOTOR_HOOK_KEY del backend (solo en n8n y en las propiedades del script). Responde al instante; el backend no espera."},
  code("Normalizar entrada", [220, 200], """
// Una sola forma para las dos entradas (regla de PRUEBA-E2E.md §5)
const reloj = $('Desde SW · Reloj').isExecuted, f = $('Formulario (pruebas)').isExecuted ? $('Formulario (pruebas)').first().json : {};
const h = $('Backend: parche completo').isExecuted ? ($('Backend: parche completo').first().json.body || {}) : null;   // v0.2 · grp.G5
const pedido = String((h ? h.grupo_id : f.grupo_id) || '').trim().toLowerCase();
return [{ json: { origen: reloj ? 'reloj' : h ? 'backend' : 'formulario', pedido: /^g_[0-9a-f]{10}$/.test(pedido) ? pedido : (h ? 'g_invalido' : pedido) } }];"""),
  {"id": nid('cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [440, 200], "executeOnce": True,
   "parameters": {"mode": "manual", "includeOtherFields": True, "assignments": {"assignments": [
     {"id": nid('c/' + k), "name": k, "value": v, "type": "string"} for k, v in CFG]}, "options": {}},
   "notes": "activo = false hasta el ensayo de PRUEBA-grupos.md. solo_grupos = códigos g_… de prueba del equipo (obligatorio mientras todos = false: decidido el 29/11, primero el equipo). relay_base = https://…/ del relay de salida (≥ v0.3, con GRUPOS_ARCHIVO). firma_clave = FIRMA_CLAVE del relay (relay.D2)."},
  si("¿Activo?", [660, 200], "String($('Config').first().json.activo) === 'true'"),
  {"id": nid('motor'), "name": "Grupos (view=motor)", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": [880, 100],
   "parameters": {"method": "GET", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
     "sendQuery": True, "queryParameters": {"parameters": [{"name": "view", "value": "motor"}]},
     "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
   "credentials": {"httpCustomAuth": {"id": "wENvHiRm2KwdjAQ2", "name": "Sintonia MOTOR_KEY (qs)"}}, "onError": "continueRegularOutput", "alwaysOutputData": True},
  {"id": nid('leer'), "name": "Leer e15_grupos", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [1100, 100],
   "parameters": {"resource": "row", "operation": "get", "dataTableId": instancia.tabla("e15_grupos"), "returnAll": True},
   "alwaysOutputData": True, "executeOnce": True, "onError": "continueRegularOutput"},
  code("Candidatos (crear-grupo.js)", [1320, 100], """
// ── Uso en n8n: sin nombres ni números (view=motor no los trae) ──
const c = $('Config').first().json;
const filas = $('Leer e15_grupos').all().map(i => i.json).filter(f => f && f.grupo_id);
const r = CREAR_GRUPO.candidatos({ motor: $('Grupos (view=motor)').first().json, filas, cfg: c, pedido: $('Normalizar entrada').first().json.pedido });
if (!r.out.length) return [{ json: { saltar: true, fuera: r.fuera, origen: $('Normalizar entrada').first().json.origen } }];
return r.out.map(x => ({ json: x }));""", LIB),
  si("¿Hay a quién?", [1540, 100], "$json.saltar !== true"),
  si("¿Formulario sin candidato?", [1760, 300], "$json.origen === 'formulario' || $json.origen === 'backend'"),
  sub("Avisar: formulario sin candidato", [1980, 300], "SW · Avisar revisor",
      {"plan_id": "", "codigo": "crear_grupo_sin_candidato", "motivo": "={{ 'Crear grupo (formulario): nada que crear. ' + ($json.fuera || []).map(f => f.grupo_id + ' → ' + f.motivo).join(' · ') }}"}),
  si("¿Cerrar reclutamiento?", [1760, 0], "$json.cerrar === true"),
  backend("cerrar_reclutamiento (backend)", [1980, -100],
          "={{ JSON.stringify({ action: 'cerrar_reclutamiento', grupo_id: " + X + ".grupo_id, req_id: " + X + ".req_id + '_cerrar' }) }}",
          "grp.G2 = a: el motor cierra solo con todo el parche; si faltan, el backend responde faltan_personas y nunca excluye (por_motor)."),
  si("¿Cerrado?", [2200, -100], "$json.ok === true && $json.estado === 'activo'"),
  sub("Avisar: no se pudo cerrar", [2420, 0], "SW · Avisar revisor",
      {"plan_id": "", "codigo": "crear_grupo_no_cerro", "motivo": "={{ 'No se pudo cerrar el reclutamiento de ' + " + X + ".grupo_id + ': ' + ($json.error || 'sin respuesta') + '. No se creó el grupo.' }}"}),
  code("Firmar crear (firma.js)", [2420, -200], """
// ── relay.D2: se firma el código del grupo y el req_id (determinista: si n8n repite, el relay responde ya_existia) ──
const c = $('Config').first().json, x = $('Candidatos (crear-grupo.js)').item.json;
const m = { req_id: x.req_id, grupo: '', tipo: 'grupo', texto: x.grupo_id };
return [{ json: { req_id: x.req_id, grupo_id: x.grupo_id, firma: FIRMA.firmar(m, String(c.firma_clave || '')) } }];""", FIRMA),
  http_relay("Relay: crear grupo", [2640, -200], "={{ JSON.stringify($json) }}"),
  code("Leer respuesta (crear-grupo.js)", [2860, -200], """
const r = $input.item.json;
return { json: Object.assign({ grupo_id: $('Candidatos (crear-grupo.js)').item.json.grupo_id }, CREAR_GRUPO.leer(r.statusCode, r.body)) };""", LIB),
  si("¿Creado?", [3080, -200], "$json.ok === true"),
  sub("Avisar: no se creó", [3300, -60], "SW · Avisar revisor",
      {"plan_id": "", "codigo": "crear_grupo_fallo", "motivo": "={{ 'El motor no pudo crear el grupo de ' + $json.grupo_id + ': ' + $json.motivo + '. El reclutamiento quedó cerrado: crearlo a mano (sus minutos van a «Mago in»).' }}"}),
  {"id": nid('fila'), "name": "Guardar en e15_grupos", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [3300, -300],
   "parameters": {"resource": "row", "operation": "upsert", "dataTableId": instancia.tabla("e15_grupos"), "matchType": "allConditions",
     "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ $json.fila.grupo_wa }}"}]},
     "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $json.fila." + k + " }}" for k in
       ("grupo_wa", "grupo_id", "origen", "t_creado", "t_bienvenida", "n_agregados", "n_por_enlace", "n_sin_determinar")}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueErrorOutput",
   "notes": "Va ANTES de confirmar en el relay: así, cuando el filtro deje pasar el grupo, E15-00 ya lo encuentra y no saluda dos veces. Columnas nuevas: origen, t_creado, n_agregados, n_por_enlace, n_sin_determinar."},
  code("Firmar confirmar (firma.js)", [3520, -300], """
const c = $('Config').first().json, r = $('Leer respuesta (crear-grupo.js)').item.json;
const m = { req_id: 'e15_grpok_' + r.grupo_id, grupo: r.jid, tipo: 'grupo_ok', texto: r.grupo_id };
return [{ json: { req_id: m.req_id, grupo_id: r.grupo_id, jid: r.jid, firma: FIRMA.firmar(m, String(c.firma_clave || '')) } }];""", FIRMA),
  http_relay("Relay: confirmar grupo", [3740, -300], "={{ JSON.stringify($json) }}"),
  si("¿Confirmado?", [3960, -300], "Number($json.statusCode) === 200"),
  sub("Avisar: grupo sin confirmar", [4180, -160], "SW · Avisar revisor",
      {"plan_id": "", "codigo": "crear_grupo_sin_confirmar", "motivo": "={{ 'URGENTE: el grupo de ' + " + R + ".grupo_id + ' se creó pero el relay no lo dejó en la lista de permitidos: el motor no ve lo que escriben. Revisar el relay.' }}"}),
  backend("grupo_creado (backend)", [4180, -400],
          "={{ JSON.stringify({ action: 'evento', tipo: 'grupo_creado', grupo_id: " + R + ".grupo_id, nota: 'agregados_' + " + R + ".fila.n_agregados + '_enlace_' + " + R + ".fila.n_por_enlace + '_sin_determinar_' + " + R + ".fila.n_sin_determinar, req_id: 'e15_grp_ev_' + " + R + ".grupo_id }) }}",
          "Sin números. Con t_creado y la hora de cierre del reclutamiento se mide el tiempo hasta la bienvenida (PLAN-grupos §5)."),
  si("¿Hubo enlaces?", [4400, -400], "Number(" + R + ".fila.n_por_enlace) > 0"),
  backend("invitacion_enviada (backend)", [4620, -500],
          "={{ JSON.stringify({ action: 'evento', tipo: 'invitacion_enviada', grupo_id: " + R + ".grupo_id, nota: 'por_enlace_' + " + R + ".fila.n_por_enlace, req_id: 'e15_grp_inv_' + " + R + ".grupo_id }) }}"),
  {"id": nid('w'), "name": "Pausa corta", "type": "n8n-nodes-base.wait", "typeVersion": 1.1, "position": [4840, -400], "webhookId": nid('w_hook'),
   "parameters": {"resume": "timeInterval", "amount": 5, "unit": "seconds"}, "notes": "PLAN-grupos §4.1: la bienvenida sale apenas se crea el grupo, con una pausa corta, para que el «número desconocido» tenga contexto."},
  sub("Bienvenida (W0)", [5060, -400], "W0 · Ingreso",
      {"grupo_id": "={{ " + R + ".grupo_id }}", "grupo_wa": "={{ " + R + ".jid }}", "evo_url": "", "evo_instancia": ""}),
  si("¿Avisar?", [5280, -400], "String($('Config').first().json.avisar_siempre) === 'true' || " + R + ".revisar === true"),
  sub("Avisar: grupo creado", [5500, -400], "SW · Avisar revisor",
      {"plan_id": "", "codigo": "={{ " + R + ".revisar ? 'crear_grupo_revisar' : 'crear_grupo_ok' }}", "motivo": "={{ " + R + ".aviso }}"}),
  {"id": nid('nota'), "name": "Nota", "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [0, -420],
   "parameters": {"width": 1400, "height": 260, "content":
     "## SW · Crear grupo (grp.G1 = B, v0.1) · generado por `n8n/motor/construir-crear-grupo.py`; lógica en `motor/crear-grupo.js`\n"
     "La llama `SW · Reloj` con `crear_grupo = true` (hoy false) o el formulario de pruebas. **Solo los `solo_grupos` del equipo** mientras `todos = false` (dec. equipo 29/11: primero el equipo, después se migra y va a una persona real).\n\n"
     "Cierra el reclutamiento (solo con todo el parche; el backend nunca excluye por el motor) → el relay crea el grupo y agrega a todos; a quien no pudo agregar le manda por privado el texto de E1 con su nombre y el enlace → "
     "fila en `e15_grupos` (origen motor, t_bienvenida) → el relay confirma y el filtro empieza a dejar pasar el grupo → eventos → bienvenida (W0) → aviso con los conteos. "
     "n8n nunca ve números ni nombres. Guion: `n8n/PRUEBA-grupos.md` (V1–V4 + G1–G8). n = 0."}},
]
C = {}
def con(a, b, s=0):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= s: m.append([])
    m[s].append({"node": b, "type": "main", "index": 0})
for a, b, s in [("Desde SW · Reloj", "Normalizar entrada", 0), ("Formulario (pruebas)", "Normalizar entrada", 0), ("Backend: parche completo", "Normalizar entrada", 0), ("Normalizar entrada", "Config", 0),
                ("Config", "¿Activo?", 0), ("¿Activo?", "Grupos (view=motor)", 0), ("Grupos (view=motor)", "Leer e15_grupos", 0),
                ("Leer e15_grupos", "Candidatos (crear-grupo.js)", 0), ("Candidatos (crear-grupo.js)", "¿Hay a quién?", 0),
                ("¿Hay a quién?", "¿Cerrar reclutamiento?", 0), ("¿Hay a quién?", "¿Formulario sin candidato?", 1),
                ("¿Formulario sin candidato?", "Avisar: formulario sin candidato", 0),
                ("¿Cerrar reclutamiento?", "cerrar_reclutamiento (backend)", 0), ("¿Cerrar reclutamiento?", "Firmar crear (firma.js)", 1),
                ("cerrar_reclutamiento (backend)", "¿Cerrado?", 0), ("¿Cerrado?", "Firmar crear (firma.js)", 0), ("¿Cerrado?", "Avisar: no se pudo cerrar", 1),
                ("Firmar crear (firma.js)", "Relay: crear grupo", 0), ("Relay: crear grupo", "Leer respuesta (crear-grupo.js)", 0),
                ("Leer respuesta (crear-grupo.js)", "¿Creado?", 0), ("¿Creado?", "Guardar en e15_grupos", 0), ("¿Creado?", "Avisar: no se creó", 1),
                ("Guardar en e15_grupos", "Firmar confirmar (firma.js)", 0), ("Guardar en e15_grupos", "Avisar: grupo sin confirmar", 1),
                ("Firmar confirmar (firma.js)", "Relay: confirmar grupo", 0), ("Relay: confirmar grupo", "¿Confirmado?", 0),
                ("¿Confirmado?", "grupo_creado (backend)", 0), ("¿Confirmado?", "Avisar: grupo sin confirmar", 1),
                ("grupo_creado (backend)", "¿Hubo enlaces?", 0), ("¿Hubo enlaces?", "invitacion_enviada (backend)", 0), ("¿Hubo enlaces?", "Pausa corta", 1),
                ("invitacion_enviada (backend)", "Pausa corta", 0), ("Pausa corta", "Bienvenida (W0)", 0), ("Bienvenida (W0)", "¿Avisar?", 0),
                ("¿Avisar?", "Avisar: grupo creado", 0)]:
    con(a, b, s)
sha = instancia.escribir(n8n / 'flujos' / 'sw-crear-grupo.json', {"name": "SW · Crear grupo", "nodes": nodos, "connections": C, "settings": AJ, "active": False, "pinData": {}})
print('✓ n8n/flujos/sw-crear-grupo.json (%d nodos, sha %s)' % (len(nodos), sha[:12]))

# ── SW · Reloj: paso «¿Crear grupo?» después de la aceptación (apagado) ──
RL = 'sw-reloj'
ruta = n8n / 'flujos' / 'sw-reloj.json'
d = json.loads(ruta.read_text(encoding='utf-8'))
d["nodes"] = [n for n in d["nodes"] if n["name"] not in ("¿Crear grupo?", "SW · Crear grupo")]
for k in ("¿Crear grupo?", "SW · Crear grupo"): d["connections"].pop(k, None)
cfg = next(n for n in d["nodes"] if n["name"] == "Config")["parameters"]["assignments"]["assignments"]
cfg[:] = [a for a in cfg if a["name"] != "crear_grupo"] + [{"id": nid('c/crear_grupo', RL), "name": "crear_grupo", "value": "false", "type": "string"}]
d["nodes"] += [si("¿Crear grupo?", [3740, 0], "String($('Config').first().json.crear_grupo) === 'true'", f=RL),
               sub("SW · Crear grupo", [3960, -100], "SW · Crear grupo", {"origen": "reloj"}, modo="once", f=RL)]
d["nodes"][-1]["id"] = nid("SW · Crear grupo", RL)
ca = d["connections"].setdefault("¿Aceptación?", {"main": [[]]})["main"]
while len(ca) < 2: ca.append([])
ca[1] = [x for x in ca[1] if x["node"] != "¿Crear grupo?"] + [{"node": "¿Crear grupo?", "type": "main", "index": 0}]
cs = d["connections"].setdefault("SW · Aceptación", {"main": [[]]})["main"]
cs[0] = [x for x in cs[0] if x["node"] != "¿Crear grupo?"] + [{"node": "¿Crear grupo?", "type": "main", "index": 0}]
d["connections"]["¿Crear grupo?"] = {"main": [[{"node": "SW · Crear grupo", "type": "main", "index": 0}]]}
instancia.escribir(ruta, d)
print('✓ SW · Reloj con el paso de crear grupo (apagado): %d nodos' % len(d["nodes"]))
