#!/usr/bin/env python3
"""Genera n8n/flujos/w3-cierre-y-salida.json (W3 v2) desde motor/cierre.js y snippets/sintonia-e1.js.
Se genera, no se edita a mano. Uso: python3 n8n/motor/construir-w3.py

W3 v2 (28/11 · pendiente 48; reloj único desde el 28/11, noche): cierre automático por reloj (votos de e15_entrada + e15_encuestas) y formulario temporal
«Cerrar plan» convergiendo en «Normalizar entrada» (n8n/PRUEBA-E2E.md §5).
- Cuenta votos desde `e15_entrada` (encuesta nativa y texto). Los votos NO van a `votar` del backend (§1.2).
- Decide la ronda: empate → `/empate` (encuesta nativa); ninguna → ronda 2 (`reabrir_opciones`);
  ganadora → `cerrar_plan` con los conteos completos en `decision`, `hora_encuentro`, `hora_salida` y `req_id` (n8n.N1, n8n.N20).
- Envía los 3 mensajes de `/confirmado` de la consola 2.16.0 (n8n.N2, n8n.N17), sin corchetes (n8n.N3), con Redactor opcional (Config `redactar`).
- Espera hasta 2 h antes del encuentro (respetando el plazo para confirmar, n8n.N13) y manda `/salida` si el plan sigue en pie.
Sin claves ni valores de Config privados: credenciales y Data Tables sin ID fijo se eligen en n8n.
"""
import json, os, pathlib, re, uuid
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p):
    t = p.read_text(encoding='utf-8')
    return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', t, flags=re.M)
LIB = js(n8n / 'snippets' / 'sintonia-e1.js') + '\n' + js(raiz / 'senales.js') + '\n' + js(raiz / 'horario.js') + '\n' + js(raiz / 'cierre.js')   # horario.js: ola.D5 · senales.js: contexto temporal

# Toma la URL pública del backend desde construir-w1.py para no duplicarla
_w1 = (raiz / 'construir-w1.py').read_text(encoding='utf-8')
_m = re.search(r'^BACKEND\s*=\s*"([^"]+)"', _w1, re.M)
BACKEND = _m.group(1) if _m else ""
CRED_MOTOR = {"httpCustomAuth": {"id": "Ejk44b6kRLGGSchK", "name": "Sintonia MOTOR_KEY (body)"}}
T_PLANES = "Y4jUSn8qX988jY2A"
SW_ENVIAR, SW_AVISAR = "tI8cHPMw88jpu5XY", "vH5Q2DxwhLl7rP4p"
W1 = "I79tvrKvhyZr8rbo"   # W1 · Plan creado → opciones (entrada «Desde el motor»)
SW_REDACTAR = os.environ.get("SW_REDACTAR_ID", "x0K2uJGrLhbwKSlm")
ERRORES = "ZtjMHX8opJzakkm0"   # SW · Errores del motor

F = 'w3'
def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{F}/{n}'))
def nodo(nombre, tipo, ver, pos, params, **extra):
    d = {"id": nid(nombre), "name": nombre, "type": tipo, "typeVersion": ver, "position": pos, "parameters": params}
    d.update(extra); return d
def code(nombre, pos, cuerpo, lib=False):
    return nodo(nombre, "n8n-nodes-base.code", 2, pos, {"jsCode": (LIB + '\n' if lib else '') + cuerpo})
def si(nombre, pos, expr):
    return nodo(nombre, "n8n-nodes-base.if", 2.2, pos, {"conditions": {
        "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
        "conditions": [{"id": nid(nombre + '/c'), "leftValue": expr, "rightValue": True,
                        "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}})
def switch_accion(nombre, pos, valores):
    return nodo(nombre, "n8n-nodes-base.switch", 3.2, pos, {
        "mode": "rules",
        "rules": {"values": [{
            "conditions": {
                "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2},
                "conditions": [{"leftValue": "={{ $json.accion }}", "rightValue": v,
                                "operator": {"type": "string", "operation": "equals"}}],
                "combinator": "and"
            }, "renameOutput": True, "outputKey": v
        } for v in valores]}, "options": {}})
def http_post(nombre, pos, cuerpo):
    return nodo(nombre, "n8n-nodes-base.httpRequest", 4.2, pos, {
        "method": "POST", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType",
        "genericAuthType": "httpCustomAuth", "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": cuerpo,
        "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
        credentials=CRED_MOTOR, onError="continueRegularOutput", retryOnFail=True, maxTries=2, waitBetweenTries=3000)
def http_get_plan(nombre, pos, plan_expr, pid_expr):
    return nodo(nombre, "n8n-nodes-base.httpRequest", 4.2, pos, {
        "method": "GET", "url": "={{ $('Config').first().json.backend_url }}", "sendQuery": True,
        "queryParameters": {"parameters": [
            {"name": "view", "value": "plan"},
            {"name": "plan_id", "value": plan_expr},
            {"name": "pid", "value": pid_expr}]},
        "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
        onError="continueRegularOutput", retryOnFail=True, maxTries=2, waitBetweenTries=3000)
def sub(nombre, pos, wid, cache, entradas):
    return nodo(nombre, "n8n-nodes-base.executeWorkflow", 1.2, pos, {
        "source": "database", "workflowId": {"__rl": True, "mode": "id", "value": wid, "cachedResultName": cache}, "mode": "once",
        "workflowInputs": {"mappingMode": "defineBelow", "value": entradas, "matchingColumns": [],
            "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in entradas]},
        "options": {"waitForSubWorkflow": True}})
def avisar(nombre, pos, plan_expr, motivo, codigo):
    return sub(nombre, pos, SW_AVISAR, "SW · Avisar revisor", {"plan_id": plan_expr, "motivo": motivo, "codigo": codigo})

E = "$('Normalizar entrada').first().json"
A = "$('Decidir ronda').first().json"

nodos = [
    # Reloj único (dec. equipo 28/11, noche): SW · Reloj cada 30 min lee los planes votando y llama W3 una vez por plan
    # (sin esperar: W3 se queda en «Esperar hasta 2 h antes»). Solo cuenta la ejecución de SW · Reloj en el cupo de n8n.
    nodo("Desde SW · Reloj", "n8n-nodes-base.executeWorkflowTrigger", 1.1, [0, 120], {"inputSource": "workflowInputs", "workflowInputs": {"values": [
        {"name": k, "type": "string"} for k in ["plan_id", "pid_organizador", "grupo_wa", "t_publicado", "fechas"]]}}),
    nodo("Cerrar plan", "n8n-nodes-base.formTrigger", 2.2, [0, 380], {
        "formTitle": "Cerrar plan",
        "formDescription": "Sintonía E1.5 · Cierra la votación (automático desde e15_entrada, opción manual o plan caído).",
        "formFields": {"values": [
            {"fieldLabel": "plan_id", "fieldType": "text", "requiredField": True},
            {"fieldLabel": "resultado", "fieldType": "dropdown", "requiredField": True,
             "fieldOptions": {"values": [{"option": "Automático (contar votos)"}, {"option": "Confirmado"}, {"option": "Se cayó"}]}},
            {"fieldLabel": "opcion_ganadora", "fieldType": "dropdown",
             "fieldOptions": {"values": [{"option": "1"}, {"option": "2"}, {"option": "3"}]}},
            {"fieldLabel": "fecha_hora_encuentro", "fieldType": "text", "placeholder": "2026-12-06 19:00 (hora de Cali)"},
            {"fieldLabel": "hora_salida", "fieldType": "text", "placeholder": "18:00"},
            {"fieldLabel": "causa_caida", "fieldType": "dropdown",
             "fieldOptions": {"values": [{"option": k} for k in ["trafico", "lluvia", "agenda", "costo", "desinteres", "imprevisto", "otro"]]}}]},
        "responseMode": "onReceived",
        "options": {"path": "e15-cerrar-plan", "respondWithOptions": {"values": {"formSubmittedText": "Listo. Procesando el cierre del plan."}}}},
        webhookId=nid('form')),
    code("Normalizar entrada", [440, 260],
         "// Las dos entradas (reloj o formulario temporal) dejan los mismos campos.\n"
         "const s = (v) => String(v === undefined || v === null ? '' : v).trim();\n"
         "return $input.all().map((item) => {\n"
         "  const i = item.json || {};\n"
         "  const esForm = $('Cerrar plan').isExecuted;\n"
         "  return { json: {\n"
         "    plan_id: s(i.plan_id), pid_organizador: s(i.pid_organizador), grupo_wa: s(i.grupo_wa),\n"
         "    t_publicado: s(i.t_publicado), fechas: s(i.fechas),\n"
         "    modo_entrada: esForm ? 'formulario' : 'reloj',\n"
         "    resultado_manual: s(i.resultado), opcion_ganadora_manual: s(i.opcion_ganadora),\n"
         "    fecha_hora_encuentro: s(i.fecha_hora_encuentro), hora_salida_manual: s(i.hora_salida),\n"
         "    causa_caida: s(i.causa_caida || 'otro')\n"
         "  } };\n"
         "}).filter((x) => x.json.plan_id);"),
    nodo("Config", "n8n-nodes-base.set", 3.4, [660, 260], {
        "mode": "manual", "includeOtherFields": False,
        "assignments": {"assignments": [
            {"id": "c1", "name": "backend_url", "value": BACKEND, "type": "string"},
            {"id": "c2", "name": "redactar", "value": "false", "type": "string"},
            {"id": "c3", "name": "plazo_min", "value": "1440", "type": "string"},
            {"id": "c4", "name": "max_rondas", "value": "2", "type": "string"},
            {"id": "c5", "name": "pausa_s", "value": "3", "type": "string"},
            {"id": "c6", "name": "factor_corto", "value": "60", "type": "string"},
            {"id": "c12", "name": "plazo_desempate_min", "value": "120", "type": "string"},
            # rec (pendiente 72): recorrido acelerado con testers. Vacía por defecto = nada cambia. Solo vale con modo = prueba
            {"id": "c13", "name": "recorrido_grupos", "value": "", "type": "string"},
            {"id": "c14", "name": "recorrido_min", "value": "3", "type": "string"}]}, "options": {}},
        notes="recorrido_grupos: códigos g_… de parches de testers (n8n/PRUEBA-recorrido.md). Solo valen si view=motor dice modo = prueba. No los pongas también en relojes_cortos_grupos de W1: la decisión corre a tiempo real."),
    nodo("Buscar plan en tabla", "n8n-nodes-base.dataTable", 1.1, [880, 260], {
        "resource": "row", "operation": "get",
        "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions",
        "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + E + ".plan_id }}"}]},
        "returnAll": False, "limit": 1}, alwaysOutputData=True),
    nodo("Leer encuestas", "n8n-nodes-base.dataTable", 1.1, [1100, 260], {
        "resource": "row", "operation": "get",
        "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_encuestas"},
        "matchType": "allConditions",
        "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + E + ".plan_id }}"}]},
        "returnAll": True}, alwaysOutputData=True),
    nodo("Leer votos (e15_entrada)", "n8n-nodes-base.dataTable", 1.1, [1320, 260], {
        "resource": "row", "operation": "get",
        "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_entrada"},
        "returnAll": True}, alwaysOutputData=True),
    http_get_plan("Ver plan", [1540, 260],
                  "={{ " + E + ".plan_id }}",
                  "={{ $('Buscar plan en tabla').first().json.pid_organizador || " + E + ".pid_organizador || '' }}"),
    code("Decidir ronda", [1760, 260],
         "// cierre.js v0.4 sobre sintonia-e1.js (consola 2.16.0). Cuenta votos de e15_entrada sin tocar `votar`.\n"
         "const e = " + E + ";\n"
         "const cfg = $('Config').first().json || {};\n"
         "const fila = $('Buscar plan en tabla').first().json || {};\n"
         "const encuestas = $('Leer encuestas').all().map((i) => i.json).filter((x) => x && x.encuesta_id);\n"
         "const entradas = $('Leer votos (e15_entrada)').all().map((i) => i.json).filter((x) => x && (x.accion === 'voto_encuesta' || x.accion === 'voto'));\n"
         "const r = CIERRE.decidir({\n"
         "  plan_id: e.plan_id, grupo_wa: fila.grupo_wa || e.grupo_wa,\n"
         "  respuesta: $input.first().json, encuestas, entradas,\n"
         "  t_publicado: fila.t_publicado || e.t_publicado, fechas: fila.fechas || e.fechas,\n"
         "  // cierre.js v0.3 (PdC-2, 6/12): la ronda de votación es la que publicó W1, no plan.ronda del backend\n"
         "  ronda_votacion: fila.ronda_publicada || '1',\n"
         "  modo_entrada: e.modo_entrada, resultado_manual: e.resultado_manual,\n"
         "  opcion_ganadora_manual: e.opcion_ganadora_manual, fecha_hora_encuentro: e.fecha_hora_encuentro,\n"
         "  hora_salida_manual: e.hora_salida_manual, causa_caida: e.causa_caida,\n"
         "  ahora_iso: new Date().toISOString(),\n"
         "  // n8n.N23: relojes cortos solo si W1 los marcó en e15_planes (grupo del equipo en modo prueba)\n"
         "  plazo_min: fila.relojes === 'cortos' ? Math.max(1, Math.round((Number(cfg.plazo_min) || 1440) / (Number(cfg.factor_corto) || 60))) : (Number(cfg.plazo_min) || 1440),\n"
         "  // pendiente 69 (dec. equipo 3/12): el desempate tiene plazo propio desde que salió /empate (2 h; relojes cortos: 2 min)\n"
         "  plazo_desempate_min: fila.relojes === 'cortos' ? Math.max(1, Math.round((Number(cfg.plazo_desempate_min) || 120) / (Number(cfg.factor_corto) || 60))) : (Number(cfg.plazo_desempate_min) || 120),\n"
         "  max_rondas: Number(cfg.max_rondas) || 2, redactar: String(cfg.redactar) === 'true',\n"
         "  // cierre.js v0.4 (carrera de la ronda 2, PdC-2): se espera la encuesta de la ronda nueva 30 min (relojes cortos: 2) antes de escalar\n"
         "  gracia_encuesta_min: fila.relojes === 'cortos' ? 2 : (Number(cfg.gracia_encuesta_min) || 30),\n"
         "  // ola.D5: /horario con las franjas de view=motor; 2 h (relojes cortos: 2 min) y la marca del recordatorio en e15_planes\n"
         "  motor: $('Disponibilidad (view=motor)').first().json, t_recordatorio_horario: fila.t_recordatorio_horario || '',\n"
         "  plazo_horario_min: fila.relojes === 'cortos' ? 2 : 120,\n"
         "  // contexto temporal (29/11): lo que el parche dijo en el chat durante la votación (señales sin texto)\n"
         "  senales: $('Señales del grupo (W3)').all().map((i) => i.json).filter((f) => f && f.tipo)\n"
         "});\n"
         "return [{ json: r }];", lib=True),
    switch_accion("Según decisión", [1980, 260], ["confirmar", "empate", "ronda_2", "caido", "error", "horario"]),

    # Rama 1 · Confirmar (ganadora única → cerrar_plan con decision → /confirmado → esperar → /salida)
    si("¿Aún sin confirmar?", [2200, 40],
       "={{ !$('Buscar plan en tabla').first().json.t_confirmado && $('Buscar plan en tabla').first().json.estado !== 'caido' }}"),
    http_post("cerrar_plan (elegida)", [2420, 20],
              "={{ JSON.stringify({ action: 'cerrar_plan', plan_id: " + A + ".plan_id, elegida: " + A + ".elegida, hora_encuentro: " + A + ".hora_encuentro, hora_salida: " + A + ".hora_salida || undefined, decision: " + A + ".decision, req_id: " + A + ".req_id }) }}"),
    si("¿Cierre ok?", [2640, 20],
       "={{ (typeof $json.data === 'string' ? JSON.parse($json.data) : $json).ok === true }}"),
    avisar("Avisar revisor: cierre falló", [2860, 180], "={{ " + A + ".plan_id }}",
           "={{ 'cerrar_plan falló en el backend. No se envió nada al grupo. Usa «Pasar al mago» en la consola' }}",
           "={{ String($json.error || 'cerrar_fallido') }}"),
    code("Mensajes de /confirmado", [2860, -20],
         "return " + A + ".mensajes.map((m, k) => ({ json: Object.assign({ orden: k + 1 }, m) }));"),
    nodo("Uno por uno", "n8n-nodes-base.splitInBatches", 3, [3080, -20], {"batchSize": 1, "options": {}}),
    si("¿Redactar?", [3300, 40], "={{ !!$json.redactar && String($('Config').first().json.redactar) === 'true' }}"),
    sub("SW · Redactar", [3520, -60], SW_REDACTAR, "SW · Redactar", {k: "={{ $json.redactar." + k + " }}" for k in
        ["tipo", "a_quien", "carril", "momento", "describe", "bloque_json", "plantilla", "plan_id", "flujo", "req_id"]}),
    code("Mensaje a enviar", [3740, 40],
         "const x = $input.first().json || {};\n"
         "const redactado = Object.prototype.hasOwnProperty.call(x, 'origen') && !Object.prototype.hasOwnProperty.call(x, 'paso');\n"
         "const m = redactado ? $('¿Redactar?').first(0).json : x;\n"
         "return [{ json: Object.assign({}, m, { texto: redactado ? String(x.texto || '') : m.texto, origen: redactado ? x.origen : 'plantilla' }) }];"),
    sub("Enviar /confirmado", [3960, 40], SW_ENVIAR, "SW · Enviar mensaje", {
        "paso": "={{ $json.paso }}", "texto": "={{ $json.texto }}", "encuesta": "={{ $json.encuesta }}",
        "plan_id": "={{ " + A + ".plan_id }}", "evento_msg": "={{ $json.evento_msg }}", "grupo_wa": "={{ " + A + ".grupo_wa }}",
        "req_id": "={{ $json.req_envio || '' }}"}),
    si("¿Confirmado enviado?", [4180, 40], "={{ $json.ok === true }}"),
    nodo("Pausa corta", "n8n-nodes-base.wait", 1.1, [4400, 20], {"amount": "={{ Number($('Config').first().json.pausa_s) || 3 }}", "unit": "seconds"}, webhookId=nid('wait_msg')),
    avisar("Avisar revisor: /confirmado cortado", [4400, 180], "={{ " + A + ".plan_id }}",
           "={{ 'W3 paró en /confirmado (' + $('Mensaje a enviar').first().json.orden + ' de ' + " + A + ".mensajes.length + '). Termina desde la consola' }}",
           "={{ String($json.error || 'envio_fallido') }}"),
    nodo("Guardar confirmación", "n8n-nodes-base.dataTable", 1.1, [3300, -240], {
        "resource": "row", "operation": "upsert",
        "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions",
        "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
        "columns": {"mappingMode": "defineBelow", "value": {
            "plan_id": "={{ " + A + ".plan_id }}", "estado": "confirmado",
            "hora_encuentro": "={{ " + A + ".hora_encuentro }}", "t_encuentro": "={{ " + A + ".hora_encuentro }}",
            "t_confirmado": "={{ $now.toISO() }}"},
            "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True,
                "type": "dateTime" if k in ('t_encuentro', 't_confirmado') else "string", "canBeUsedToMatch": True}
                for k in ["plan_id", "estado", "hora_encuentro", "t_encuentro", "t_confirmado"]]}, "options": {}}),
    nodo("Esperar hasta 2 h antes", "n8n-nodes-base.wait", 1.1, [3520, -240], {
        "resume": "specificTime", "dateTime": "={{ " + A + ".t_aviso_salida }}"}, webhookId=nid('wait_salida')),
    nodo("Releer plan en tabla", "n8n-nodes-base.dataTable", 1.1, [3740, -240], {
        "resource": "row", "operation": "get",
        "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions",
        "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
        "returnAll": False, "limit": 1}, alwaysOutputData=True),
    http_get_plan("Ver plan antes de salida", [3960, -240],
                  "={{ " + A + ".plan_id }}",
                  "={{ $('Releer plan en tabla').first().json.pid_organizador || '' }}"),
    code("Decidir salida", [4180, -240],
         "const fila = $('Releer plan en tabla').first().json || {};\n"
         "let r = $input.first().json || {};\n"
         "if (typeof r.data === 'string') { try { r = JSON.parse(r.data); } catch (e) { r = { ok: false, error: 'respuesta_no_json' }; } }\n"
         "const p = r.plan || r.data || r;\n"
         "const est = String(p.estado || '').toLowerCase();\n"
         "let accion = 'enviar', codigo = '';\n"
         "if (String(fila.estado || '') === 'caido' || fila.salida_enviada || !" + A + ".texto_salida) accion = 'parar';\n"
         "else if (r.ok !== true) { accion = 'error'; codigo = String(r.error || 'view_plan_fallido'); }\n"
         "else if (est === 'caido') accion = 'parar';\n"
         "return [{ json: { accion, codigo } }];"),
    switch_accion("¿Enviar salida?", [4400, -240], ["enviar", "error"]),
    sub("Enviar /salida", [4620, -300], SW_ENVIAR, "SW · Enviar mensaje", {
        "paso": "/salida", "texto": "={{ " + A + ".texto_salida }}", "encuesta": "",
        "plan_id": "={{ " + A + ".plan_id }}", "evento_msg": "salida_sugerida", "grupo_wa": "={{ " + A + ".grupo_wa }}",
        "req_id": "={{ " + A + ".req_envio_salida || '' }}"}),
    si("¿Salida enviada?", [4840, -300], "={{ $json.ok === true }}"),
    nodo("Marcar salida enviada", "n8n-nodes-base.dataTable", 1.1, [5060, -300], {
        "resource": "row", "operation": "update",
        "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions",
        "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
        "columns": {"mappingMode": "defineBelow", "value": {"salida_enviada": "={{ $now.toISO() }}"},
            "matchingColumns": [], "schema": [{"id": "salida_enviada", "displayName": "salida_enviada", "required": False,
                "defaultMatch": False, "display": True, "type": "dateTime", "canBeUsedToMatch": True}]}, "options": {}}),
    avisar("Avisar revisor: salida bloqueada", [4620, -140], "={{ " + A + ".plan_id }}",
           "={{ 'Salida: no se pudo leer el plan antes de enviar /salida. No se envió nada al grupo. Usa «Pasar al mago» en la consola' }}",
           "={{ $json.codigo }}"),

    # Rama 2 · Empate → enviar /empate (texto + encuesta nativa)
    sub("Enviar /empate", [2200, 260], SW_ENVIAR, "SW · Enviar mensaje", {
        "paso": "/empate", "texto": "={{ " + A + ".mensajes[0].texto }}", "encuesta": "={{ " + A + ".mensajes[0].encuesta }}",
        "plan_id": "={{ " + A + ".plan_id }}", "evento_msg": "", "grupo_wa": "={{ " + A + ".grupo_wa }}",
        "req_id": "={{ " + A + ".mensajes[0].req_envio || '' }}"}),

    # Rama 3 · Ninguna → ronda 2 (reabrir_opciones con decision y resultado:'ninguna')
    http_post("reabrir_opciones (ronda 2)", [2200, 440],
              "={{ JSON.stringify({ action: 'reabrir_opciones', plan_id: " + A + ".plan_id, resultado: 'ninguna', decision: " + A + ".decision, req_id: " + A + ".req_id }) }}"),
    si("¿Reabierto ok?", [2420, 440],
       "={{ (typeof $json.data === 'string' ? JSON.parse($json.data) : $json).ok === true }}"),
    nodo("Limpiar t_publicado (ronda 2)", "n8n-nodes-base.dataTable", 1.1, [2640, 400], {
        "resource": "row", "operation": "update",
        "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions",
        "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
        # PdC-2 (6/12): t_publicado es una columna de fecha; '' la rechaza n8n («expects a dateTime»). Se vacía con null.
        "columns": {"mappingMode": "defineBelow", "value": {"estado": "borrador", "t_publicado": "={{ null }}"},
            "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True,
                "type": "dateTime" if k == 't_publicado' else "string", "canBeUsedToMatch": True} for k in ["estado", "t_publicado"]]}, "options": {}}),
    # Dec. José (6/12, PdC-3): con «Ninguna» el motor lanza la ronda 2 solo; ya no le avisa a quien atiende.
    # W1 arma las restricciones con W1.restricciones (conteos por votante) y su dedup publica una vez por ronda.
    nodo("Lanzar ronda 2 (W1 · Desde el motor)", "n8n-nodes-base.executeWorkflow", 1.2, [2860, 400], {
        "source": "database", "workflowId": {"__rl": True, "mode": "id", "value": W1, "cachedResultName": "W1 · Plan creado → opciones"}, "mode": "once",
        "workflowInputs": {"mappingMode": "defineBelow", "value": {
            "plan_id": "={{ " + A + ".plan_id }}",
            "pid_organizador": "={{ $('Buscar plan en tabla').first().json.pid_organizador || " + E + ".pid_organizador || '' }}",
            "grupo_wa": "={{ $('Buscar plan en tabla').first().json.grupo_wa || " + E + ".grupo_wa || '' }}",
            "fechas": "={{ String($('Buscar plan en tabla').first().json.fechas || " + E + ".fechas || '').replace(/\\//g, '-') }}",
            "ronda": "2", "restricciones": ""},
            "matchingColumns": [],
            "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"}
                       for k in ["plan_id", "pid_organizador", "grupo_wa", "fechas", "ronda", "restricciones"]]},
        "options": {"waitForSubWorkflow": False}}),
    avisar("Avisar revisor: reabrir falló", [2640, 560], "={{ " + A + ".plan_id }}",
           "={{ 'reabrir_opciones falló en el backend. Usa «Pasar al mago» en la consola' }}",
           "={{ String($json.error || 'reabrir_fallido') }}"),

    # Rama 4 · Caído
    http_post("cerrar_plan (caído)", [2200, 680],
              "={{ JSON.stringify({ action: 'cerrar_plan', plan_id: " + A + ".plan_id, caido: true, causa_caida: " + A + ".causa_caida, req_id: " + A + ".req_id }) }}"),
    si("¿Caída registrada?", [2420, 680],
       "={{ (typeof $json.data === 'string' ? JSON.parse($json.data) : $json).ok === true }}"),
    nodo("Guardar estado caído", "n8n-nodes-base.dataTable", 1.1, [2640, 640], {
        "resource": "row", "operation": "upsert",
        "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
        "matchType": "allConditions",
        "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
        "columns": {"mappingMode": "defineBelow", "value": {"plan_id": "={{ " + A + ".plan_id }}", "estado": "caido"},
            "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True,
                "type": "string", "canBeUsedToMatch": True} for k in ["plan_id", "estado"]]}, "options": {}}),
    avisar("Avisar revisor: caída no registrada", [2640, 780], "={{ " + A + ".plan_id }}",
           "={{ 'cerrar_plan (caído) falló en el backend. No se envió nada al grupo. Usa «Pasar al mago» en la consola' }}",
           "={{ String($json.error || 'cerrar_caido_fallido') }}"),

    # Rama 5 · Error / escalamiento
    avisar("Avisar revisor: cierre inválido", [2200, 880], "={{ " + A + ".plan_id }}",
           "={{ " + A + ".motivo }}", "={{ " + A + ".codigo }}"),

    nodo("Nota", "n8n-nodes-base.stickyNote", 1, [0, -140], {"width": 980, "height": 210, "content":
        "## W3 v2 · cierre automático y salida (generado por `n8n/motor/construir-w3.py`; no editar a mano)\n"
        "Dos entradas (SW · Reloj, cada 30 min y un plan por llamada; y el formulario temporal «Cerrar plan») → «Normalizar entrada».\n"
        "Lee votos de `e15_entrada` y encuestas de `e15_encuestas` (los votos NO van a `votar`, n8n/PRUEBA-E2E.md §1.2).\n"
        "Empate → `/empate` (encuesta nativa, una vez por ronda) · Ninguna → ronda 2 (`reabrir_opciones`) · Ganadora → `cerrar_plan` con conteos en `decision`, 3 mensajes `/confirmado` (consola 2.16.0, sin corchetes) y `/salida` 2 h antes.\n"
        "Al importar en n8n: elegir las tablas `e15_encuestas` y `e15_entrada` en los nodos de lectura y verificar `SW · Errores del motor`."}),
]

# 4/12 (prueba del equipo, n = 1): sin marca, un plan trabado escalaba lo mismo en cada vuelta del reloj (cada aviso suma error en
# la parada). Ahora se avisa una vez por plan, código y ronda: la clave queda en e15_planes.aviso_cierre (columna de texto nueva).
CLAVE_AVISO = "String(" + A + ".codigo || 'cierre') + '|' + String($('Buscar plan en tabla').first().json.ronda_publicada || '1')"
nodos.append(si("¿Aviso de cierre nuevo?", [1980, 880],
    "={{ String($('Buscar plan en tabla').first().json.aviso_cierre || '') !== " + CLAVE_AVISO + " }}"))
nodos.append(nodo("Marcar aviso de cierre", "n8n-nodes-base.dataTable", 1.1, [2420, 880], {
    "resource": "row", "operation": "update",
    "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
    "matchType": "allConditions",
    "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
    "columns": {"mappingMode": "defineBelow", "value": {"aviso_cierre": "={{ " + CLAVE_AVISO + " }}"},
        "matchingColumns": [], "schema": [{"id": "aviso_cierre", "displayName": "aviso_cierre", "required": False,
            "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True}]}, "options": {}},
    onError="continueRegularOutput", notes="Columna nueva de e15_planes (texto): aviso_cierre. Sin ella, el aviso de cierre se repite en cada vuelta del reloj."))

# ola.D5 (29/11): /horario sin acuerdo de hora. Lee las franjas de view=motor antes de «Ver plan» y, si toca, manda la encuesta
# (o el recordatorio con conteo) y marca el recordatorio en e15_planes. La siguiente vuelta del reloj lee los votos y cierra.
nodos.append(nodo("Disponibilidad (view=motor)", "n8n-nodes-base.httpRequest", 4.2, [1430, 460], {
    "method": "GET", "url": "={{ $('Config').first().json.backend_url }}", "authentication": "genericCredentialType", "genericAuthType": "httpCustomAuth",
    "sendQuery": True, "queryParameters": {"parameters": [{"name": "view", "value": "motor"}]},
    "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
    onError="continueRegularOutput", alwaysOutputData=True, executeOnce=True,
    credentials={"httpCustomAuth": {"id": "wENvHiRm2KwdjAQ2", "name": "Sintonia MOTOR_KEY (qs)"}}))
nodos.append(nodo("Señales del grupo (W3)", "n8n-nodes-base.dataTable", 1.1, [1430, 640], {
    "resource": "row", "operation": "get", "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_senales"},
    "matchType": "allConditions", "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq",
        "keyValue": "={{ $('Buscar plan en tabla').first().json.grupo_wa || " + E + ".grupo_wa || '__sin_grupo__' }}"}]}, "returnAll": True},
    executeOnce=True, alwaysOutputData=True, onError="continueRegularOutput"))
nodos.append(nodo("Borrar señales de la votación", "n8n-nodes-base.dataTable", 1.1, [2860, -120], {
    "resource": "row", "operation": "deleteRows", "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": "e15_senales"},
    "matchType": "allConditions", "filters": {"conditions": [{"keyName": "grupo_wa", "condition": "eq", "keyValue": "={{ " + A + ".grupo_wa || '__sin_grupo__' }}"}]}, "options": {}},
    onError="continueRegularOutput", notes="Contexto temporal: las señales vencen al cerrar la etapa de votación (y, si no, a las 24 h)."))
nodos.append(sub("Enviar /horario", [2200, 620], SW_ENVIAR, "SW · Enviar mensaje", {
    "paso": "={{ " + A + ".mensajes[0].paso }}", "texto": "={{ " + A + ".mensajes[0].texto }}", "encuesta": "={{ " + A + ".mensajes[0].encuesta }}",
    "plan_id": "={{ " + A + ".plan_id }}", "evento_msg": "", "grupo_wa": "={{ " + A + ".grupo_wa }}",
    "req_id": "={{ " + A + ".mensajes[0].req_envio || '' }}"}))
nodos.append(si("¿Fue el recordatorio de /horario?", [2420, 620], "={{ " + A + ".codigo === 'horario_recordar' && $json.ok === true }}"))
nodos.append(nodo("Marcar recordatorio de /horario", "n8n-nodes-base.dataTable", 1.1, [2640, 600], {
    "resource": "row", "operation": "update",
    "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
    "matchType": "allConditions",
    "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
    "columns": {"mappingMode": "defineBelow", "value": {"t_recordatorio_horario": "={{ $now.toISO() }}"},
        "matchingColumns": [], "schema": [{"id": "t_recordatorio_horario", "displayName": "t_recordatorio_horario", "required": False,
            "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": True}]}, "options": {}},
    onError="continueRegularOutput", notes="Columna nueva de e15_planes (texto): t_recordatorio_horario. Sin ella, a las 4 h sin votos se repite el recordatorio en vez de escalar."))

# rec · pendiente 72 (6/12): salto del recorrido acelerado (n8n/PRUEBA-recorrido.md §5). Después de guardar la confirmación:
# grupo de `recorrido_grupos` + modo = prueba → marcas en e15_planes PRIMERO (si fallan, no sale nada) → mensaje del salto por plantilla,
# una sola vez, sin esperar /salida (el día simulado lo recorren W4 y W5 con relojes cortos). Si no, sigue igual que antes.
nodos.append(code("Salto del recorrido (cierre.js)", [3520, -560],
    "const cfg = $('Config').first().json || {};\n"
    "const fila = $('Buscar plan en tabla').first().json || {};\n"
    "const vp = CIERRE.normalizarPlan($('Ver plan').first().json);\n"
    "const r = CIERRE.salto({ plan_id: " + A + ".plan_id, grupo_id: (vp.plan || {}).grupo_id || '', lista: cfg.recorrido_grupos,\n"
    "  recorrido_min: cfg.recorrido_min, motor: $('Disponibilidad (view=motor)').first().json, fila,\n"
    "  hora_encuentro: " + A + ".hora_encuentro, ahora_iso: new Date().toISOString() });\n"
    "return [{ json: r }];", lib=True))
nodos.append(switch_accion("¿Salto?", [3740, -560], ["saltar", "avisar"]))
for n in nodos:
    if n["name"] == "¿Salto?": n["parameters"]["options"] = {"fallbackOutput": "extra"}
COLS_SALTO = ["plan_id", "hora_encuentro_real", "hora_encuentro", "t_encuentro", "relojes", "recorrido", "salto_enviado", "evento_salto"]
nodos.append(nodo("Guardar salto", "n8n-nodes-base.dataTable", 1.1, [3960, -660], {
    "resource": "row", "operation": "update",
    "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
    "matchType": "allConditions",
    "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + A + ".plan_id }}"}]},
    "columns": {"mappingMode": "defineBelow", "value": {k: "={{ $('Salto del recorrido (cierre.js)').first().json.marcas." + k + " }}" for k in COLS_SALTO},
        "matchingColumns": [], "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True,
            "type": "dateTime" if k in ("t_encuentro", "salto_enviado") else "string", "canBeUsedToMatch": True} for k in COLS_SALTO]}, "options": {}},
    onError="continueErrorOutput",
    notes="Columnas nuevas de e15_planes (texto): hora_encuentro_real, recorrido, evento_salto; (fecha): salto_enviado. relojes, hora_encuentro y t_encuentro ya existen."))
nodos.append(sub("Enviar salto", [4180, -700], SW_ENVIAR, "SW · Enviar mensaje", {
    "paso": "/salto", "texto": "={{ $('Salto del recorrido (cierre.js)').first().json.mensaje.texto }}", "encuesta": "",
    "plan_id": "={{ " + A + ".plan_id }}", "evento_msg": "", "grupo_wa": "={{ " + A + ".grupo_wa }}",
    "req_id": "={{ $('Salto del recorrido (cierre.js)').first().json.mensaje.req_envio }}"}))
nodos.append(si("¿Salto enviado?", [4400, -700], "={{ $json.ok === true }}"))
nodos.append(avisar("Avisar revisor: salto no salió", [4620, -620], "={{ " + A + ".plan_id }}",
    "={{ 'Recorrido: el reloj ya se adelantó en e15_planes, pero el mensaje del salto no salió al grupo (no se reintenta). Mándalo desde la consola o el teléfono de Sintonía' }}",
    "={{ String($json.error || 'salto_no_enviado') }}"))
nodos.append(avisar("Avisar revisor: salto sin marca", [4180, -540], "={{ " + A + ".plan_id }}",
    "={{ 'Recorrido: no se pudo guardar el salto en e15_planes (revisa las columnas hora_encuentro_real, recorrido, salto_enviado, evento_salto). No se envió nada al grupo y el plan sigue normal' }}",
    "salto_sin_marca"))
nodos.append(avisar("Avisar revisor: recorrido", [3960, -460], "={{ " + A + ".plan_id }}",
    "={{ $('Salto del recorrido (cierre.js)').first().json.motivo }}", "={{ $('Salto del recorrido (cierre.js)').first().json.codigo }}"))

# D6 (dec. equipo 29/11): /evento lo hace una persona (Baileys espera prueba.E1) y /asistencia también: «debería funcionar como HUMANO».
# Desde el 3/12, W3 llama a `SW · Enviar evento` (construir-evento.py). Con `activo = false` (hoy) ese subflujo manda a quien atiende
# el mismo aviso de antes, con el texto listo de la consola 2.16.0; encendido, crea el evento por el servicio de eventos. «Mago in».
SW_EVENTO = instancia.flujo_ref("SW · Enviar evento")
nodos.append(sub("Evento del grupo (SW · Enviar evento)", [3300, -440], SW_EVENTO["value"], "SW · Enviar evento", {
    "plan_id": "={{ " + A + ".plan_id }}", "grupo_wa": "={{ " + A + ".grupo_wa }}",
    "hora_encuentro": "={{ " + A + ".hora_encuentro }}", "evento": "={{ JSON.stringify(" + A + ".evento || null) }}"}))

C = {}
def con(a, b, salida=0):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= salida: m.append([])
    m[salida].append({"node": b, "type": "main", "index": 0})

for a, b in [
    ("Desde SW · Reloj", "Normalizar entrada"),
    ("Cerrar plan", "Normalizar entrada"), ("Normalizar entrada", "Config"),
    ("Config", "Buscar plan en tabla"), ("Buscar plan en tabla", "Leer encuestas"),
    ("Leer encuestas", "Leer votos (e15_entrada)"), ("Leer votos (e15_entrada)", "Disponibilidad (view=motor)"), ("Disponibilidad (view=motor)", "Señales del grupo (W3)"), ("Señales del grupo (W3)", "Ver plan"),
    ("Ver plan", "Decidir ronda"), ("Decidir ronda", "Según decisión"),
    ("cerrar_plan (elegida)", "¿Cierre ok?"), ("Mensajes de /confirmado", "Uno por uno"),
    ("SW · Redactar", "Mensaje a enviar"), ("Mensaje a enviar", "Enviar /confirmado"),
    ("Enviar /confirmado", "¿Confirmado enviado?"), ("Pausa corta", "Uno por uno"),
    ("Guardar confirmación", "Salto del recorrido (cierre.js)"), ("Salto del recorrido (cierre.js)", "¿Salto?"),   # rec (pendiente 72)
    ("Esperar hasta 2 h antes", "Releer plan en tabla"),
    ("Releer plan en tabla", "Ver plan antes de salida"), ("Ver plan antes de salida", "Decidir salida"),
    ("Decidir salida", "¿Enviar salida?"), ("Enviar /salida", "¿Salida enviada?"),
    ("reabrir_opciones (ronda 2)", "¿Reabierto ok?"), ("Limpiar t_publicado (ronda 2)", "Lanzar ronda 2 (W1 · Desde el motor)"),
    ("cerrar_plan (caído)", "¿Caída registrada?")
]:
    con(a, b)

con("Según decisión", "¿Aún sin confirmar?", 0)
con("Según decisión", "Enviar /empate", 1)
con("Según decisión", "reabrir_opciones (ronda 2)", 2)
con("Según decisión", "cerrar_plan (caído)", 3)
con("Según decisión", "¿Aviso de cierre nuevo?", 4)   # 4/12: un aviso por plan, código y ronda (antes, uno por vuelta del reloj)
con("¿Aviso de cierre nuevo?", "Avisar revisor: cierre inválido", 0)
con("Avisar revisor: cierre inválido", "Marcar aviso de cierre", 0)
con("Según decisión", "Enviar /horario", 5)   # ola.D5
con("Enviar /horario", "¿Fue el recordatorio de /horario?", 0)
con("¿Fue el recordatorio de /horario?", "Marcar recordatorio de /horario", 0)

con("¿Aún sin confirmar?", "cerrar_plan (elegida)", 0)
con("¿Cierre ok?", "Mensajes de /confirmado", 0)
con("¿Cierre ok?", "Borrar señales de la votación", 0)   # contexto temporal
con("¿Cierre ok?", "Avisar revisor: cierre falló", 1)

con("Uno por uno", "Guardar confirmación", 0)
con("Uno por uno", "Evento del grupo (SW · Enviar evento)", 0)   # D6 → SW · Enviar evento (3/12). Arriba de «Guardar confirmación» en el lienzo: con executionOrder v1 corre primero (si no, espera al Wait de /salida)
con("Uno por uno", "¿Redactar?", 1)
con("¿Redactar?", "SW · Redactar", 0)
con("¿Redactar?", "Mensaje a enviar", 1)
con("¿Confirmado enviado?", "Pausa corta", 0)
con("¿Confirmado enviado?", "Avisar revisor: /confirmado cortado", 1)

con("¿Salto?", "Guardar salto", 0); con("¿Salto?", "Avisar revisor: recorrido", 1); con("¿Salto?", "Esperar hasta 2 h antes", 2)
con("Avisar revisor: recorrido", "Esperar hasta 2 h antes", 0)
# vuelta 72 (dec. José 8/12, opción a): el aviso del salto ya no sale suelto; lo lleva /checkpoint (continuidad.js v0.5).
# «Enviar salto» queda en el flujo sin entrada, para volver atrás con una conexión
con("Guardar salto", "Avisar revisor: salto sin marca", 1)
con("Avisar revisor: salto sin marca", "Esperar hasta 2 h antes", 0)
con("Enviar salto", "¿Salto enviado?", 0); con("¿Salto enviado?", "Avisar revisor: salto no salió", 1)

con("¿Enviar salida?", "Enviar /salida", 0)
con("¿Enviar salida?", "Avisar revisor: salida bloqueada", 1)
con("¿Salida enviada?", "Marcar salida enviada", 0)

con("¿Reabierto ok?", "Limpiar t_publicado (ronda 2)", 0)
con("¿Reabierto ok?", "Avisar revisor: reabrir falló", 1)
con("¿Caída registrada?", "Guardar estado caído", 0)
con("¿Caída registrada?", "Avisar revisor: caída no registrada", 1)

flujo = {
    "name": "W3 · Cierre y salida",
    "nodes": nodos,
    "connections": C,
    "settings": {
        "errorWorkflow": ERRORES,
        "executionOrder": "v1",
        "timezone": "America/Bogota",
        "saveDataSuccessExecution": "none",
        "saveDataErrorExecution": "none",
        "saveManualExecutions": False
    },
    "id": "FJWe5nW8N3D29QUi"
}

instancia.escribir(n8n / 'flujos' / 'w3-cierre-y-salida.json', flujo)
print('✓ W3 v2:', len(nodos), 'nodos')
