#!/usr/bin/env python3
"""Genera W2, W4 y W5 v2 (n8n/flujos/w2-…, w4-…, w5-….json) desde motor/continuidad.js, motor/cierre.js y
snippets/sintonia-e1.js. Se genera, no se edita a mano. Uso: python3 n8n/motor/construir-continuidad.py

Los tres comparten la misma forma (29/11, n = 0):
  SW · Reloj (cada 30 min, dec. equipo 28/11, noche) → Config → leer e15_encuestas y e15_entrada (una vez) → planes de e15_planes → view=plan por plan
  → «Decidir» (continuidad.js; una salida por plan que tiene algo que hacer) → «Uno por plan»:
     marca en e15_planes PRIMERO (si la marca falla, no envía: nunca un mensaje repetido al grupo)
     → enviar (Redactor opcional, SW · Enviar) · avisar a una persona (SW · Avisar revisor) · solo marcar.
Textos de la consola 2.16.0 (n8n.N2, n8n.N17), sin corchetes (n8n.N3), relojes de N5 en Config (relojes cortos, n8n.N23).
Lo que va a una persona según d4 (/no_llega, «todavía no en casa», enlaces de /retro, n8n.N18) solo se avisa, con conteos.
Sin claves ni valores privados: credenciales y tablas sin id fijo se eligen en n8n.
"""
import json, os, pathlib, re, uuid

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p):
    return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', p.read_text(encoding='utf-8'), flags=re.M)
LIB = js(n8n / 'snippets' / 'sintonia-e1.js') + '\n' + js(raiz / 'cierre.js') + '\n' + js(raiz / 'continuidad.js')

_w1 = (raiz / 'construir-w1.py').read_text(encoding='utf-8')
BACKEND = re.search(r'^BACKEND\s*=\s*"([^"]+)"', _w1, re.M).group(1)
CRED_MOTOR = {"httpCustomAuth": {"id": "Ejk44b6kRLGGSchK", "name": "Sintonia MOTOR_KEY (body)"}}
T_PLANES = "Y4jUSn8qX988jY2A"
SW_ENVIAR, SW_AVISAR = "tI8cHPMw88jpu5XY", "vH5Q2DxwhLl7rP4p"
SW_REDACTAR = os.environ.get("SW_REDACTAR_ID", "x0K2uJGrLhbwKSlm")
ERRORES = "ZtjMHX8opJzakkm0"   # SW · Errores del motor
D = "$('Uno por plan').first().json"

def construir(F, nombre, wid, archivo, funcion, filtros, cfg_extra, nota):
    def nid(n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{F}/{n}'))
    def nodo(n, tipo, ver, pos, params, **extra):
        d = {"id": nid(n), "name": n, "type": tipo, "typeVersion": ver, "position": pos, "parameters": params}; d.update(extra); return d
    def code(n, pos, cuerpo, lib=False):
        return nodo(n, "n8n-nodes-base.code", 2, pos, {"jsCode": (LIB + '\n' if lib else '') + cuerpo})
    def si(n, pos, expr):
        return nodo(n, "n8n-nodes-base.if", 2.2, pos, {"conditions": {
            "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
            "conditions": [{"id": nid(n + '/c'), "leftValue": expr, "rightValue": True,
                            "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}})
    def switch(n, pos, expr, valores):
        return nodo(n, "n8n-nodes-base.switch", 3.2, pos, {"mode": "rules", "rules": {"values": [{
            "conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2},
                           "conditions": [{"leftValue": expr, "rightValue": v, "operator": {"type": "string", "operation": "equals"}}],
                           "combinator": "and"}, "renameOutput": True, "outputKey": v} for v in valores]}, "options": {}})
    def sub(n, pos, w, cache, entradas):
        return nodo(n, "n8n-nodes-base.executeWorkflow", 1.2, pos, {
            "source": "database", "workflowId": {"__rl": True, "mode": "id", "value": w, "cachedResultName": cache}, "mode": "once",
            "workflowInputs": {"mappingMode": "defineBelow", "value": entradas, "matchingColumns": [],
                "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in entradas]},
            "options": {"waitForSubWorkflow": True}}, alwaysOutputData=True)   # sin ítem de vuelta, el ciclo «Uno por plan» se detendría
    def avisar(n, pos, motivo, codigo):
        return sub(n, pos, SW_AVISAR, "SW · Avisar revisor", {"plan_id": "={{ " + D + ".plan_id }}", "motivo": motivo, "codigo": codigo})
    def leer(n, pos, tabla):
        return nodo(n, "n8n-nodes-base.dataTable", 1.1, pos, {"resource": "row", "operation": "get",
            "dataTableId": {"__rl": True, "mode": "list", "value": "", "cachedResultName": tabla}, "returnAll": True},
            alwaysOutputData=True, executeOnce=True)

    cfg = [("backend_url", BACKEND), ("redactar", "false")] + cfg_extra
    nodos = [
        # Reloj único (dec. equipo 28/11, noche): lo llama SW · Reloj cada 30 min; solo esa ejecución cuenta en el cupo de n8n
        nodo("Desde SW · Reloj", "n8n-nodes-base.executeWorkflowTrigger", 1.1, [0, 200], {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": "origen", "type": "string"}]}}),
        nodo("Config", "n8n-nodes-base.set", 3.4, [220, 200], {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
            {"id": nid('c/' + k), "name": k, "value": v, "type": "string"} for k, v in cfg]}, "options": {}}, executeOnce=True),
        leer("Leer encuestas", [440, 200], "e15_encuestas"),
        leer("Leer entrada", [660, 200], "e15_entrada"),
        nodo("Planes por revisar", "n8n-nodes-base.dataTable", 1.1, [880, 200], {"resource": "row", "operation": "get",
            "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
            "matchType": "allConditions", "filters": {"conditions": filtros}, "returnAll": True}, executeOnce=True),
        nodo("Ver plan", "n8n-nodes-base.httpRequest", 4.2, [1100, 200], {
            "method": "GET", "url": "={{ $('Config').first().json.backend_url }}", "sendQuery": True,
            "queryParameters": {"parameters": [{"name": "view", "value": "plan"}, {"name": "plan_id", "value": "={{ $json.plan_id }}"},
                                               {"name": "pid", "value": "={{ $json.pid_organizador || '' }}"}]},
            "options": {"redirect": {"redirect": {"followRedirects": True}}, "response": {"response": {"neverError": True}}}},
            onError="continueRegularOutput", retryOnFail=True, maxTries=2, waitBetweenTries=3000),
        code("Decidir", [1320, 200],
             f"// continuidad.js v0.1 · CONTINUIDAD.{funcion}: una salida por plan con algo que hacer (las demás se quedan).\n"
             "const cfg = $('Config').first().json || {};\n"
             "const encuestas = $('Leer encuestas').all().map((i) => i.json).filter((x) => x && x.encuesta_id);\n"
             "const entradas = $('Leer entrada').all().map((i) => i.json).filter((x) => x && x.accion);\n"
             "const planes = $('Planes por revisar').all();\n"
             "const ahora_iso = new Date().toISOString();\n"
             "return $input.all().map((i, k) => ({ json: CONTINUIDAD." + funcion + "({ fila: (planes[k] || {}).json || {}, respuesta: i.json,\n"
             "  encuestas, entradas, ahora_iso, cfg }) })).filter((x) => x.json.accion !== 'nada');", lib=True),
        nodo("Uno por plan", "n8n-nodes-base.splitInBatches", 3, [1540, 200], {"batchSize": 1, "options": {}}),
        switch("Según acción", [1760, 220], "={{ $json.accion }}", ["enviar", "marcar", "avisar", "error"]),
        code("Marcas a guardar", [1980, 100],
             "// La marca va ANTES del envío: si no se puede guardar, no sale nada (nunca un mensaje repetido al grupo).\n"
             "const d = " + D + ";\n"
             "return [{ json: Object.assign({ plan_id: d.plan_id }, d.marcas || {}) }];"),
        nodo("Guardar marcas", "n8n-nodes-base.dataTable", 1.1, [2200, 100], {"resource": "row", "operation": "update",
            "dataTableId": {"__rl": True, "mode": "id", "value": T_PLANES, "cachedResultName": "e15_planes"},
            "matchType": "allConditions", "filters": {"conditions": [{"keyName": "plan_id", "condition": "eq", "keyValue": "={{ " + D + ".plan_id }}"}]},
            "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [], "schema": []}, "options": {}},
            onError="continueErrorOutput", alwaysOutputData=True),
        switch("¿Qué sigue?", [2420, 80], "={{ " + D + ".accion }}", ["enviar", "avisar"]),
        si("¿Redactar?", [2640, -20], "={{ !!" + D + ".redactar && String($('Config').first().json.redactar) === 'true' }}"),
        sub("SW · Redactar", [2860, -120], SW_REDACTAR, "SW · Redactar", {k: "={{ " + D + ".redactar." + k + " }}" for k in
            ["tipo", "a_quien", "carril", "momento", "describe", "bloque_json", "plantilla", "plan_id", "flujo", "req_id"]}),
        code("Mensaje a enviar", [3080, -20],
             "const d = " + D + ";\n"
             "const x = $input.first().json || {};\n"
             "const redactado = Object.prototype.hasOwnProperty.call(x, 'origen') && !Object.prototype.hasOwnProperty.call(x, 'paso');\n"
             "if (redactado && (x.escalar || !String(x.texto || '').trim())) return [{ json: { sale: false, codigo: 'redactar_' + (x.motivo_escalar || 'sin_texto'),\n"
             "  motivo: d.paso + ': el Redactor pidió una persona. No se envió nada al grupo. Usa «Pasar al mago» en la consola' } }];\n"
             "return [{ json: { sale: true, paso: d.paso, texto: redactado ? String(x.texto) : d.texto, encuesta: d.encuesta, evento_msg: d.evento_msg,\n"
             "  plan_id: d.plan_id, grupo_wa: d.grupo_wa, origen: redactado ? x.origen : 'plantilla' } }];"),
        si("¿Sale?", [3300, -20], "={{ $json.sale === true }}"),
        sub("Enviar al grupo", [3520, -40], SW_ENVIAR, "SW · Enviar mensaje", {
            "paso": "={{ $json.paso }}", "texto": "={{ $json.texto }}", "encuesta": "={{ $json.encuesta }}",
            "plan_id": "={{ $json.plan_id }}", "evento_msg": "={{ $json.evento_msg }}", "grupo_wa": "={{ $json.grupo_wa }}"}),
        si("¿Enviado?", [3740, -40], "={{ $json.ok === true }}"),
        avisar("Avisar revisor: no salió", [3960, 60],
               "={{ " + D + ".paso + ' no salió al grupo (ya quedó marcado: el motor no lo reintenta). Termina desde la consola' }}",
               "={{ String($json.error || 'envio_fallido') }}"),
        avisar("Avisar revisor: Redactor", [3520, 140], "={{ $json.motivo }}", "={{ $json.codigo }}"),
        avisar("Avisar revisor", [2640, 180], "={{ " + D + ".motivo }}", "={{ " + D + ".codigo }}"),
        avisar("Avisar revisor: marca falló", [2420, 300],
               "={{ 'No se pudo guardar la marca en e15_planes (' + Object.keys(" + D + ".marcas || {}).join(', ') + '). No se envió nada para no repetir. Revisa las columnas de la tabla' }}",
               "marca_fallida"),
        avisar("Avisar revisor: error", [1980, 420], "={{ " + D + ".motivo }}", "={{ " + D + ".codigo }}"),
        nodo("Nota", "n8n-nodes-base.stickyNote", 1, [0, -260], {"width": 1100, "height": 240, "content": nota}),
    ]
    C = {}
    def con(a, b, salida=0):
        C.setdefault(a, {"main": []}); m = C[a]["main"]
        while len(m) <= salida: m.append([])
        m[salida].append({"node": b, "type": "main", "index": 0})
    for a, b in [("Desde SW · Reloj", "Config"), ("Config", "Leer encuestas"), ("Leer encuestas", "Leer entrada"),
                 ("Leer entrada", "Planes por revisar"), ("Planes por revisar", "Ver plan"), ("Ver plan", "Decidir"),
                 ("Decidir", "Uno por plan"), ("Marcas a guardar", "Guardar marcas"), ("SW · Redactar", "Mensaje a enviar"),
                 ("Mensaje a enviar", "¿Sale?"), ("Enviar al grupo", "¿Enviado?")]:
        con(a, b)
    con("Uno por plan", "Según acción", 1)   # 0 = terminó; 1 = el plan de esta vuelta
    for k, v in enumerate(["Marcas a guardar", "Marcas a guardar", "Marcas a guardar", "Avisar revisor: error"]):
        con("Según acción", v, k)
    con("Guardar marcas", "¿Qué sigue?", 0); con("Guardar marcas", "Avisar revisor: marca falló", 1)
    con("¿Qué sigue?", "¿Redactar?", 0); con("¿Qué sigue?", "Avisar revisor", 1)
    con("¿Qué sigue?", "Uno por plan", 2)   # salida extra (marcar): siguiente plan
    con("¿Redactar?", "SW · Redactar", 0); con("¿Redactar?", "Mensaje a enviar", 1)
    con("¿Sale?", "Enviar al grupo", 0); con("¿Sale?", "Avisar revisor: Redactor", 1)
    con("¿Enviado?", "Uno por plan", 0); con("¿Enviado?", "Avisar revisor: no salió", 1)
    for n in ["Avisar revisor: no salió", "Avisar revisor: Redactor", "Avisar revisor", "Avisar revisor: marca falló", "Avisar revisor: error"]:
        con(n, "Uno por plan")
    # «¿Qué sigue?» sin regla que calce (marcar) sale por la salida extra
    for n in nodos:
        if n["name"] == "¿Qué sigue?": n["parameters"]["options"] = {"fallbackOutput": "extra"}
    flujo = {"name": nombre, "nodes": nodos, "connections": C,
             "settings": {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota",
                          "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False},
             "id": wid}
    (n8n / 'flujos' / archivo).write_text(json.dumps(flujo, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('✓', nombre + ':', len(nodos), 'nodos')

def f_eq(k, v): return {"keyName": k, "condition": "eq", "keyValue": v}
def f_vacio(k): return {"keyName": k, "condition": "isEmpty"}
COMUN = ("Sin reloj propio: lo llama `SW · Reloj` cada 30 min (con 15 min, los cuatro flujos sumaban ≈ 11.500 ejecuciones al mes). "
         "Al importar: elegir `e15_encuestas` y `e15_entrada` en los nodos de lectura y verificar `SW · Errores del motor`. "
         "La marca se guarda **antes** de enviar: si falla, no sale nada y avisa. Relojes en Config (para pruebas, relojes cortos).")

construir('w2', "W2 · Recordatorio de voto", "7jbtq83MWI5hpjEH", 'w2-recordatorio-de-voto.json', 'recordatorio',
          [f_eq("estado", "votando"), f_vacio("recordatorio_enviado")], [("recordatorio_min", "120")],
          "## W2 v2 · recordatorio de voto (generado por `n8n/motor/construir-continuidad.py`; no editar a mano)\n"
          "A los `recordatorio_min` de publicar (N5: 2 h), si faltan votos, `/recordatorio` de la consola 2.16.0 al grupo, una vez por plan. "
          "Cuenta los votos de la encuesta nativa en `e15_entrada` (mismo conteo que W3, n8n.N15), no `n_votos` de `view=plan`. "
          "Si ya votaron todos, solo marca. El recordatorio a una persona a las 24 h no sale: a esa hora W3 cierra la ronda.\n"
          "Columnas en `e15_planes`: `recordatorio_enviado`. " + COMUN)
construir('w4', "W4 · Día del plan", "9t0tnr9joYVHyuk7", 'w4-dia-del-plan.json', 'diaDelPlan',
          [f_eq("estado", "confirmado"), f_vacio("w4_fin")],
          [("hoy_hora", "9"), ("ventana_h", "3"), ("no_llega_min", "30")],
          "## W4 v2 · día del plan (generado por `n8n/motor/construir-continuidad.py`; no editar a mano)\n"
          "`/hoy` a las `hoy_hora` del día (solo con el plazo para confirmar cumplido, n8n.N13, y si cabe antes de `/salida`) → "
          "`/checkpoint` como encuesta nativa a la hora del encuentro → `/todos` cuando «Ya llegué» alcanza a quienes siguen (n_invitados − «No voy a poder»). "
          "A los `no_llega_min`, si faltan, avisa a una persona con conteos: `/no_llega` va por una persona (d4). `/salida` la manda W3.\n"
          "Columnas en `e15_planes`: `hoy_enviado`, `checkpoint_enviado`, `llegaron_enviado`, `aviso_llegada_enviado`, `w4_fin` (fuera de la ventana o después de `/todos`, W4 deja de mirar el plan). " + COMUN)
construir('w5', "W5 · En casa y pulso", "Zbw7kUrEgrIZjAMJ", 'w5-en-casa-y-pulso.json', 'enCasa',
          [f_eq("estado", "confirmado"), f_vacio("aviso_casa_enviado")],
          [("casa_h", "3"), ("noche_desde", "20"), ("casa_manana_h", "10"), ("retro_tras_min", "15"), ("casa_revisar_min", "120"), ("retro_al_grupo", "false")],
          "## W5 v2 · en casa y pulso (generado por `n8n/motor/construir-continuidad.py`; no editar a mano)\n"
          "`/en_casa` como encuesta nativa `casa_h` después del encuentro, o al otro día a las `casa_manana_h` si empezó desde las `noche_desde` (N5). "
          "`/retro` en la vuelta siguiente: con `retro_al_grupo = false` avisa a una persona para que mande el aviso y los enlaces personales desde la consola (n8n.N18 sin construir). "
          "A los `casa_revisar_min`, si faltan «Ya en casa», avisa a una persona con conteos (piso de seguridad).\n"
          "Columnas en `e15_planes`: `en_casa_enviado`, `retro_enviado`, `aviso_casa_enviado`. " + COMUN)
