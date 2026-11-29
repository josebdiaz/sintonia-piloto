#!/usr/bin/env python3
"""Genera n8n/flujos/sw-cruce-agendas.json (SW · Cruce de agendas v0.2) desde motor/agenda.js.
Se genera, no se edita a mano. Uso: python3 n8n/motor/construir-agenda.py

Puertas de decisión cuando las agendas no coinciden (protocolo: docs/protocolo-cruce-agendas.md):
  1 datos que sirven · 2 tamaño del parche (marca) · 3 anticipación · 4 nivel 0 todos pueden · 5 nivel 1 todos menos uno
  · 6 nivel 2 pedir más días (una ronda) · 7 nivel 3 a una persona.
Las fechas siempre van en encuesta nativa. Código fijo, sin Gemini (proponer fechas = «cambiar hora», regla del 27/11).
Config `enviar_solo` = false (por defecto): nada sale solo; la persona del equipo recibe el texto listo por SW · Avisar revisor.
Se pasa a true cuando el equipo confirme que estos textos son el protocolo de E1 (paridad E1 = E1.5).
Sin claves ni llamadas al backend. Dos entradas: formulario (prueba) y «Desde W1» (cuando se conecte, pendiente).
"""
import json, pathlib, re, uuid
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import instancia

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
def js(p):
    t = p.read_text(encoding='utf-8')
    return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', t, flags=re.M)
LIB = js(raiz / 'agenda.js')

SW_ENVIAR, SW_AVISAR = "tI8cHPMw88jpu5XY", "vH5Q2DxwhLl7rP4p"   # los mismos de W1
ERRORES = "ZtjMHX8opJzakkm0"   # SW · Errores del motor

F = 'sw-agenda'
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
def sub(nombre, pos, wid, cache, entradas):
    return nodo(nombre, "n8n-nodes-base.executeWorkflow", 1.2, pos, {
        "source": "database", "workflowId": {"__rl": True, "mode": "id", "value": wid, "cachedResultName": cache}, "mode": "once",
        "workflowInputs": {"mappingMode": "defineBelow", "value": entradas, "matchingColumns": [],
            "schema": [{"id": k, "displayName": k, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for k in entradas]},
        "options": {"waitForSubWorkflow": True}})

E = "$('Normalizar entrada').first().json"
P = "$('Puertas').first().json"
ENTRADAS = ["plan_id", "grupo_wa", "total", "conteos", "franjas", "ronda", "evo_url", "evo_instancia"]
CONFIG = [("enviar_solo", "false"), ("piso", "2"), ("max_fechas", "4"), ("anticipacion_h", "24"), ("plazo_h", "24")]
nodos = [
    nodo("Cruce de agendas (prueba)", "n8n-nodes-base.formTrigger", 2.2, [0, 200], {
        "formTitle": "Cruce de agendas", "formDescription": "Sintonía E1.5 · Decide qué proponer cuando las agendas no coinciden. Solo grupos en modo prueba hasta conectarlo a W1.",
        "path": "e15-cruce-agendas", "formFields": {"values": [
            {"fieldLabel": "plan_id", "fieldType": "text", "requiredField": True},
            {"fieldLabel": "grupo_wa", "fieldType": "text", "requiredField": True, "placeholder": "el JID del grupo (termina en @g.us)"},
            {"fieldLabel": "total", "fieldType": "number", "requiredField": True, "placeholder": "personas del parche"},
            {"fieldLabel": "conteos", "fieldType": "textarea", "requiredField": True, "placeholder": "la línea de la consola: Vie 4 dic 2 de 2 · Sáb 5 dic 2 de 2"},
            {"fieldLabel": "franjas", "fieldType": "text", "requiredField": False, "placeholder": "mañana, tarde, noche"},
            {"fieldLabel": "ronda", "fieldType": "dropdown", "requiredField": True, "fieldOptions": {"values": [{"option": "1"}, {"option": "2"}]}}]},
        "responseMode": "onReceived", "options": {"respondWithOptions": {"values": {"formSubmittedText": "Listo. Revisamos las agendas del parche."}}}},
        webhookId=nid('form')),
    nodo("Desde W1 (automático)", "n8n-nodes-base.executeWorkflowTrigger", 1.1, [0, 400],
         {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": k, "type": "string"} for k in ENTRADAS]}}),
    code("Normalizar entrada", [220, 300],
         "// Las dos entradas dejan los mismos campos. No hay nombres: solo conteos.\n"
         "const i = $input.first().json || {};\n"
         "const s = (v) => String(v === undefined || v === null ? '' : v).trim();\n"
         "return [{ json: { " + ", ".join(f"{k}: s(i.{k})" for k in ENTRADAS) + ",\n"
         "  entrada: i.formMode !== undefined || i.submittedAt ? 'formulario' : 'w1' } }];"),
    nodo("Config", "n8n-nodes-base.set", 3.4, [440, 300], {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
        {"id": f"c{k}", "name": n, "value": v, "type": "string"} for k, (n, v) in enumerate(CONFIG)]}, "options": {}}),
    code("Puertas", [660, 300],
         "// agenda.js v0.2: siete puertas en orden; la primera que decide, decide. Umbrales d7 (equipo, 28/11) en Config.\n"
         "const e = " + E + ", c = $('Config').first().json;\n"
         "const d = AGENDA.decidir({ total: e.total, conteos: e.conteos, franjas: e.franjas, ronda: e.ronda, ahora: new Date().toISOString() }, c);\n"
         "const sale_solo = String(c.enviar_solo) === 'true' && d.ok && !d.a_persona && d.mensajes.length > 0;\n"
         "return [{ json: Object.assign(d, { sale_solo }) }];", lib=True),
    si("¿Sale solo?", [880, 300], "={{ $json.sale_solo === true }}"),
    code("Un mensaje por ítem", [1100, 200], "return " + P + ".mensajes.map((m, k) => ({ json: Object.assign({ orden: k + 1 }, m) }));"),
    nodo("Uno por uno", "n8n-nodes-base.splitInBatches", 3, [1320, 200], {"batchSize": 1, "options": {}}),
    sub("Enviar al grupo", [1540, 220], SW_ENVIAR, "SW · Enviar mensaje", {
        "paso": "={{ $json.paso }}", "texto": "={{ $json.texto || '' }}", "encuesta": "={{ $json.encuesta ? JSON.stringify($json.encuesta) : '' }}",
        "plan_id": "={{ " + E + ".plan_id }}", "evento_msg": "", "grupo_wa": "={{ " + E + ".grupo_wa }}",
        "evo_url": "={{ " + E + ".evo_url }}", "evo_instancia": "={{ " + E + ".evo_instancia }}"}),
    si("¿Enviado?", [1760, 220], "={{ $json.ok === true }}"),
    nodo("Pausa corta", "n8n-nodes-base.wait", 1.1, [1980, 200], {"resume": "timeInterval", "amount": 3, "unit": "seconds"}, webhookId=nid('wait')),
    sub("Avisar revisor: secuencia cortada", [1980, 400], SW_AVISAR, "SW · Avisar revisor", {
        "plan_id": "={{ " + E + ".plan_id }}",
        "motivo": "={{ 'Cruce de agendas paró en ' + $('Uno por uno').first().json.paso + ': lo que sigue no salió. Termina desde la consola' }}",
        "codigo": "={{ String($json.error || 'envio_fallido') }}"}),
    si("¿Algo para una persona?", [1100, 460], "={{ $json.mensajes.length > 0 || $json.a_persona === true }}"),
    code("Texto para el revisor", [1320, 440],
         "// Lo que la persona del equipo revisa y envía (o adapta). Encuestas como pregunta + opciones.\n"
         "const d = $input.first().json;\n"
         "const QUIEN = { organiza: 'a quien organiza (en privado)' };\n"
         "const partes = d.mensajes.map((m) => '— ' + (m.a_quien ? QUIEN[m.a_quien] || m.a_quien : 'al grupo') + ' (' + m.paso + '):\\n' +\n"
         "  [m.texto, m.encuesta ? 'ENCUESTA · ' + m.encuesta.q + '\\n  · ' + m.encuesta.ops.join('\\n  · ') : ''].filter(Boolean).join('\\n'));\n"
         "const cab = d.nivel === 'escalar' ? 'Cruce de agendas: datos que no sirven (' + d.motivo + '). Revisa el plan en la consola'\n"
         "  : 'Cruce de agendas · nivel ' + d.nivel + ' (' + d.motivo + ')' + (d.marcas.length ? ' · marcas: ' + d.marcas.join(', ') : '');\n"
         "return [{ json: { motivo: [cab].concat(partes).join('\\n'), codigo: 'agenda_nivel_' + d.nivel } }];"),
    sub("Avisar revisor: texto listo", [1540, 440], SW_AVISAR, "SW · Avisar revisor", {
        "plan_id": "={{ " + E + ".plan_id }}", "motivo": "={{ $json.motivo }}", "codigo": "={{ $json.codigo }}"}),
    code("Resultado", [2200, 300],
         "// Lo que recibe W1: con seguir_w1 sigue a proponer_ia con estas fechas; con dia_w1 = false se salta /dia.\n"
         "const d = " + P + ";\n"
         "return [{ json: { nivel: String(d.nivel), motivo: d.motivo, fechas: d.fechas.join(', '), seguir_w1: d.seguir_w1, dia_w1: d.dia_w1,\n"
         "  a_persona: d.a_persona, plazo: d.plazo || '', marcas: d.marcas.join(', '), via: d.sale_solo ? 'automatico' : 'persona' } }];"),
    nodo("Nota", "n8n-nodes-base.stickyNote", 1, [0, -80], {"width": 1100, "height": 240, "content":
        "## SW · Cruce de agendas v0.2 (generado por `n8n/motor/construir-agenda.py`; no editar a mano)\n"
        "Puertas: 1 datos · 2 tamaño (marca) · 3 anticipación · 4 nivel 0 todos pueden (fechas por /dia de W1, aquí solo la encuesta de franja) · "
        "5 nivel 1 todos menos uno, con quien organiza y piso de 3 (texto + encuesta con conteos) · 6 nivel 2 pedir más días, una ronda · 7 nivel 3 a una persona.\n"
        "Fechas siempre en encuesta nativa. Sin Gemini. Solo conteos, nunca nombres.\n"
        "`enviar_solo` = false: todo pasa por SW · Avisar revisor con el texto listo. True solo cuando el equipo confirme el protocolo de E1.\n"
        "Pendiente: conectar desde W1 antes de `proponer_ia`; la ronda 2 la dispara quien opere (o el motor cuando exista `view=motor`, n8n.N27)."}),
]
C = {}
def con(a, b, salida=0):
    C.setdefault(a, {"main": []}); m = C[a]["main"]
    while len(m) <= salida: m.append([])
    m[salida].append({"node": b, "type": "main", "index": 0})
for a, b in [("Cruce de agendas (prueba)", "Normalizar entrada"), ("Desde W1 (automático)", "Normalizar entrada"),
             ("Normalizar entrada", "Config"), ("Config", "Puertas"), ("Puertas", "¿Sale solo?"),
             ("Un mensaje por ítem", "Uno por uno"), ("Enviar al grupo", "¿Enviado?"), ("Pausa corta", "Uno por uno"),
             ("Avisar revisor: secuencia cortada", "Resultado"), ("Texto para el revisor", "Avisar revisor: texto listo"),
             ("Avisar revisor: texto listo", "Resultado")]:
    con(a, b)
con("¿Sale solo?", "Un mensaje por ítem"); con("¿Sale solo?", "¿Algo para una persona?", 1)
con("Uno por uno", "Resultado"); con("Uno por uno", "Enviar al grupo", 1)   # 0 = terminó; 1 = el mensaje de esta vuelta
con("¿Enviado?", "Pausa corta"); con("¿Enviado?", "Avisar revisor: secuencia cortada", 1)
con("¿Algo para una persona?", "Texto para el revisor"); con("¿Algo para una persona?", "Resultado", 1)

flujo = {"name": "SW · Cruce de agendas", "nodes": nodos, "connections": C,
         "settings": {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none",
                      "saveDataErrorExecution": "none", "saveManualExecutions": False}}
instancia.escribir(n8n / 'flujos' / 'sw-cruce-agendas.json', flujo)
print('✓ SW · Cruce de agendas:', len(nodos), 'nodos')
