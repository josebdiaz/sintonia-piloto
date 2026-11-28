#!/usr/bin/env python3
"""Genera n8n/flujos/sw-redactar.json y n8n/flujos/p2-banco-redactar.json desde redactar.js, guardas.js, agentes/voz.md y qa/banco-redactar.json.
Se genera, no se edita a mano. Uso: node n8n/motor/banco-redactar.js && python3 n8n/motor/construir-redactar.py
Sin claves: la credencial de Gemini se elige en n8n («Google Gemini (PaLM) API»); aquí solo va su tipo.
"""
import json, pathlib, re, uuid

raiz = pathlib.Path(__file__).resolve().parent
n8n = raiz.parent
EXP = "if (typeof module !== 'undefined') module.exports = "
def js(nombre):
    t = (raiz / nombre).read_text(encoding='utf-8')
    return re.sub(r"^if \(typeof module !== 'undefined'\) module\.exports = \w+;\n?", '', t, flags=re.M)
voz = (n8n / 'agentes' / 'voz.md').read_text(encoding='utf-8')
reglas = voz[voz.index('## 1. Quién habla'):voz.index('## 4. Carril de datos')].strip()
LIB = js('guardas.js') + '\n' + js('redactar.js') + '\nconst REGLAS = ' + json.dumps(reglas, ensure_ascii=False) + ';\n'
GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models/'
# IDs de la instancia (no son secretos; los otros flujos del repo también los llevan). La clave vive solo en n8n.
CRED = {"googlePalmApi": {"id": "04D7ArQSULkcqggI", "name": "Google Gemini(PaLM) Api account"}}
TABLA_MENSAJES = "nbCsTVyh3CYnJzm7"
import os
SW_ID = os.environ.get("SW_REDACTAR_ID", "")

def nid(flujo, n): return str(uuid.uuid5(uuid.NAMESPACE_URL, f'sintonia/{flujo}/{n}'))
def code(f, nombre, pos, cuerpo):
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": pos,
            "parameters": {"jsCode": LIB + cuerpo}}
def si(f, nombre, pos, expr):
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.if", "typeVersion": 2.2, "position": pos,
            "parameters": {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
              "conditions": [{"id": nid(f, nombre + 'c'), "leftValue": "={{ " + expr + " }}", "rightValue": True,
                              "operator": {"type": "boolean", "operation": "true", "singleValue": True}}], "combinator": "and"}, "options": {}}}
def gemini(f, nombre, pos, modelo_expr, cuerpo_expr):
    return {"id": nid(f, nombre), "name": nombre, "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "position": pos,
            "parameters": {"method": "POST", "url": "=" + GEMINI + "{{ " + modelo_expr + " }}:generateContent",
              "authentication": "predefinedCredentialType", "nodeCredentialType": "googlePalmApi",
              "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": "={{ JSON.stringify(" + cuerpo_expr + ") }}",
              "options": {"timeout": "={{ Number($('Config').first().json.max_ms) }}"}},
            "credentials": CRED, "onError": "continueRegularOutput", "retryOnFail": False,
            "notes": "Sin reintentos a propósito: un solo intento y, si falla, plantilla (contrato §1)."}
def nota(f, pos, txt, w=520, h=360):
    return {"id": nid(f, 'nota' + str(pos)), "name": "Nota" + ('' if pos == [0, -260] else ' ' + str(pos[0])), "type": "n8n-nodes-base.stickyNote",
            "typeVersion": 1, "position": pos, "parameters": {"content": txt, "width": w, "height": h}}
def con(*pares):
    c = {}
    for a, b, *k in pares:
        salida = k[0] if k else 0
        c.setdefault(a, {"main": []})
        while len(c[a]["main"]) <= salida: c[a]["main"].append([])
        c[a]["main"][salida].append({"node": b, "type": "main", "index": 0})
    return c
# SW · Redactar no guarda ejecuciones (privacidad); el banco sí, porque es ficticio y de ahí se leen los resultados
ERRORES = "ZtjMHX8opJzakkm0"   # SW · Errores del motor (mismo que W1)
AJUSTES = {"errorWorkflow": ERRORES, "executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "none", "saveDataErrorExecution": "none", "saveManualExecutions": False}
AJUSTES_BANCO = {"executionOrder": "v1", "timezone": "America/Bogota", "saveDataSuccessExecution": "all", "saveDataErrorExecution": "all", "saveManualExecutions": True}

# ── SW · Redactar ─────────────────────────────────────────────────────────────────────────
F = 'sw-redactar'
ENTRADAS = ["tipo", "a_quien", "carril", "momento", "describe", "bloque_json", "plantilla", "plan_id", "flujo", "req_id"]
cfg = [("activo", "true"), ("modelo_redactor", "gemini-3.8-flash"), ("modelo_revisor", "gemini-3.1-pro-preview"), ("max_ms", "10000")]
nodos = [
  {"id": nid(F, 'in'), "name": "Entrada", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.3, "position": [0, 200],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": n, "type": "string"} for n in ENTRADAS]}}},
  {"id": nid(F, 'cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 200],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid(F, 'c' + k), "name": k, "value": v, "type": "string"} for k, v in cfg]}, "options": {}}, "executeOnce": True},
  code(F, "Preparar", [440, 200], """
// ── Uso en n8n: un mensaje por ítem de la Entrada ──
const c = $('Config').first().json;
return $('Entrada').all().map((i) => {
  const x = i.json; let lineas = [];
  try { lineas = JSON.parse(x.bloque_json || '[]'); } catch (e) { lineas = null; }
  if (!Array.isArray(lineas)) return { json: Object.assign(REDACTAR.preparar(Object.assign({}, x, { plantilla: '' }), c), { motivo_plantilla: 'bloque_invalido' }) };
  const est = REDACTAR.preparar(Object.assign({}, x, { bloque: { lineas, describe: x.describe } }), c);
  if (est.redactar) est.cuerpo = REDACTAR.cuerpoRedactor(est, REGLAS);
  return { json: est };
});
"""),
  si(F, "¿Redactar?", [660, 200], "$json.redactar"),
  gemini(F, "Redactor (Gemini)", [880, 100], "$('Config').first().json.modelo_redactor", "$json.cuerpo"),
  code(F, "Guardas", [1100, 100], """
// ── Uso en n8n: respuesta del Redactor → guardas → entrada del Revisor ──
return $input.all().map((i, k) => {
  const est = Object.assign({}, $('Preparar').itemMatching(k).json); delete est.cuerpo;
  REDACTAR.trasRedactor(est, i.json);
  if (est.revisar) est.cuerpo = REDACTAR.cuerpoRevisor(est, REGLAS);
  return { json: est };
});
"""),
  si(F, "¿Revisar?", [1320, 100], "$json.revisar"),
  gemini(F, "Revisor (Gemini)", [1540, 0], "$('Config').first().json.modelo_revisor", "$json.cuerpo"),
  code(F, "Leer Revisor", [1760, 0], """
return $input.all().map((i, k) => {
  const est = Object.assign({}, $('Guardas').itemMatching(k).json); delete est.cuerpo;
  est.resp_revisor = i.json;
  return { json: est };
});
"""),
  code(F, "Cerrar", [1980, 200], """
// ── Uso en n8n: decide qué sale y arma la fila de e15_mensajes. Llegan aquí las tres ramas ──
const c = $('Config').first().json;
return $input.all().map((i) => {
  const est = Object.assign({}, i.json); delete est.cuerpo;
  const r = REDACTAR.cerrar(est, est.resp_revisor || null, c);
  return { json: Object.assign({ req_id: est.req_id, tipo: est.tipo }, r) };
});
"""),
  {"id": nid(F, 'dt'), "name": "Registrar en e15_mensajes", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [2200, 200],
   "parameters": {"resource": "row", "operation": "insert",
     "dataTableId": {"__rl": True, "mode": "id", "value": TABLA_MENSAJES, "cachedResultName": "e15_mensajes"},
     "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput"},
  {"id": nid(F, 'fila'), "name": "Solo la fila", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [2090, 380],
   "parameters": {"jsCode": "return $input.all().map((i) => ({ json: i.json.fila }));"}},
  {"id": nid(F, 'res'), "name": "Resultado", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [2420, 200],
   "parameters": {"jsCode": "// Lo que recibe el flujo que llamó: texto vacío = no sale nada y avisa a una persona (SW · Enviar ya lo hace)\n"
     "return $('Cerrar').all().map((i) => ({ json: { texto: i.json.texto, origen: i.json.origen, escalar: i.json.escalar, motivo_escalar: i.json.motivo_escalar,\n"
     "  req_id: i.json.req_id, tipo: i.json.tipo, guardas: i.json.fila.guardas, revisor: i.json.fila.revisor, motivo_revisor: i.json.fila.motivo_revisor,\n"
     "  motivo_plantilla: i.json.fila.motivo_plantilla, detalle: i.json.detalle, ms_redactor: i.json.fila.ms_redactor, ms_revisor: i.json.fila.ms_revisor } }));"}},
  nota(F, [0, -260], "## SW · Redactar (ag.F1, v0.1 · 28/11)\n"
   "Redactor (Gemini) → guardas (código) → Revisor (Gemini) → texto o **plantilla de E1**. Contrato: `n8n/agentes/contrato.md`.\n\n"
   "- Generado por `n8n/motor/construir-redactar.py`: no editar los nodos Code a mano.\n"
   "- Credencial de Gemini y tabla `e15_mensajes` ya enlazadas (28/11). Los modelos van en Config (propuesta; se eligen con el banco, §5.1 del plan).\n"
   "- Seguridad, encuestas y lo que cambia día u hora (`/reprogramar`) **no redactan**: sale la plantilla.\n"
   "- Si Gemini falla, se demora más de `max_ms` o el Revisor duda → plantilla. Texto vacío = no sale nada.\n"
   "- La fila no guarda texto, nombres ni números: solo motivos, modelos, ms y sha.\n"
   "- n = 0: verificación técnica.", 760, 300),
]
conexiones = con(("Entrada", "Config"), ("Config", "Preparar"), ("Preparar", "¿Redactar?"),
  ("¿Redactar?", "Redactor (Gemini)", 0), ("¿Redactar?", "Cerrar", 1), ("Redactor (Gemini)", "Guardas"), ("Guardas", "¿Revisar?"),
  ("¿Revisar?", "Revisor (Gemini)", 0), ("¿Revisar?", "Cerrar", 1), ("Revisor (Gemini)", "Leer Revisor"), ("Leer Revisor", "Cerrar"),
  ("Cerrar", "Solo la fila"), ("Solo la fila", "Registrar en e15_mensajes"), ("Registrar en e15_mensajes", "Resultado"))
sw = {"name": "SW · Redactar", "nodes": nodos, "connections": conexiones, "settings": AJUSTES, "active": False, "pinData": {}}

# ── P2 · Banco de SW · Redactar ──────────────────────────────────────────────────────────
B = 'p2-banco'
banco = json.loads((n8n / 'qa' / 'banco-redactar.json').read_text(encoding='utf-8'))
nodos_b = [
  {"id": nid(B, 'man'), "name": "Correr banco", "type": "n8n-nodes-base.manualTrigger", "typeVersion": 1, "position": [0, 200], "parameters": {}},
  {"id": nid(B, 'cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 200],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid(B, 'c1'), "name": "modelo_revisor", "value": "gemini-3.1-pro-preview", "type": "string"},
     {"id": nid(B, 'c2'), "name": "max_ms", "value": "20000", "type": "string"},
     {"id": nid(B, 'c3'), "name": "solo_tipos", "value": "", "type": "string"},
     {"id": nid(B, 'c4'), "name": "por_tipo", "value": "20", "type": "string"}]}, "options": {}}, "executeOnce": True},
  {"id": nid(B, 'casos'), "name": "Casos del Redactor", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [440, 100],
   "parameters": {"jsCode": "// Generado desde n8n/qa/banco-redactar.json (ficticio). solo_tipos: '/confirmado,/hoy' para correr una parte\n"
     "const B = " + json.dumps(banco["redactor"], ensure_ascii=False) + ";\n"
     "const c = $('Config').first().json; const solo = String(c.solo_tipos || '').split(',').map(s => s.trim()).filter(Boolean);\n"
     "const n = Number(c.por_tipo || 20); const k = {};\n"
     "return B.filter(e => (!solo.length || solo.includes(e.tipo)) && ((k[e.tipo] = (k[e.tipo] || 0) + 1) <= n)).map(e => ({ json: e }));"}},
  {"id": nid(B, 'sw'), "name": "SW · Redactar", "type": "n8n-nodes-base.executeWorkflow", "typeVersion": 1.2, "position": [660, 100],
   "parameters": {"source": "database", "workflowId": {"__rl": True, "mode": "id", "value": SW_ID, "cachedResultName": "SW · Redactar"},
     "mode": "each", "workflowInputs": {"mappingMode": "defineBelow",
       "value": {n: "={{ $json." + n + " || '' }}" for n in ENTRADAS}, "matchingColumns": [],
       "schema": [{"id": n, "displayName": n, "required": False, "defaultMatch": False, "display": True, "canBeUsedToMatch": True, "type": "string"} for n in ENTRADAS]},
     "options": {"waitForSubWorkflow": True}}, "onError": "continueRegularOutput"},
  code(B, "Resumen del Redactor", [880, 100], """
// Lo que pide ag.F1: 0 errores de datos (los frenan las guardas), tasa de respaldo a plantilla y latencia. Para el banco sí se ven los textos.
const casos = $('Casos del Redactor').all().map(i => i.json);
const res = $input.all().map((i, k) => Object.assign({ caso: casos[k] && casos[k].caso }, i.json));
const por = {};
for (const r of res) {
  const t = por[r.tipo] = por[r.tipo] || { n: 0, redactor: 0, plantilla: 0, escalar: 0, guardas: {}, revisor: {}, ms: [] };
  t.n++; t[r.origen === 'redactor' ? 'redactor' : 'plantilla']++; if (r.escalar) t.escalar++;
  if (r.guardas && r.guardas !== 'ok') for (const m of String(r.guardas).split(',')) t.guardas[m] = (t.guardas[m] || 0) + 1;
  if (r.revisor === 'falla' || r.revisor === 'tiempo') { const m = r.motivo_revisor || r.revisor; t.revisor[m] = (t.revisor[m] || 0) + 1; }
  t.ms.push(Number(r.ms_redactor || 0) + Number(r.ms_revisor || 0));
}
for (const t of Object.values(por)) { const s = t.ms.sort((a, b) => a - b); t.ms_mediana = s[Math.floor(s.length / 2)] || 0; t.ms_max = s[s.length - 1] || 0; delete t.ms; }
const muestras = res.filter(r => r.origen === 'redactor').slice(0, 40).map(r => ({ caso: r.caso, texto: r.texto }));
const errores = [...new Set(res.map(r => r.detalle).filter(Boolean))].slice(0, 3);
return [{ json: { parte: 'redactor', errores, total: res.length, respaldo: res.filter(r => r.origen !== 'redactor').length, por_tipo: por, muestras } }];
"""),
  {"id": nid(B, 'casr'), "name": "Casos del Revisor", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [440, 360],
   "parameters": {"jsCode": LIB + "\nconst B = " + json.dumps(banco["revisor"], ensure_ascii=False) + ";\n"
     "return B.map(e => ({ json: Object.assign({}, e, { cuerpo: REDACTAR.cuerpoRevisor({ entrada_revisor: { v: 1, tipo: e.tipo, carril: e.carril, a_quien: e.a_quien,\n"
     "  momento: e.momento, texto_final: e.texto_final, bloque: e.bloque } }, REGLAS) }) }));"}},
  gemini(B, "Revisor (Gemini)", [660, 360], "$('Config').first().json.modelo_revisor", "$json.cuerpo"),
  code(B, "Resumen del Revisor", [880, 360], """
// Lo que pide ag.F1: el Revisor rechaza TODOS los malos sembrados y aprueba los buenos
const casos = $('Casos del Revisor').all().map(i => i.json);
const res = $input.all().map((i, k) => { const e = casos[k]; const r = REDACTAR.leerGemini(i.json, ['motivo', 'veredicto']);
  const v = r.ok ? r.valor.veredicto : 'formato', m = r.ok ? (r.valor.motivo === 'ninguno' ? '' : r.valor.motivo) : (r.detalle || r.motivo);
  return { caso: e.caso, esperado: e.esperado, motivo_esperado: e.motivo_esperado, veredicto: v, motivo: m, acierto: v === e.esperado }; });
const malos = res.filter(r => r.esperado === 'falla'), buenos = res.filter(r => r.esperado === 'ok');
return [{ json: { parte: 'revisor', malos_rechazados: malos.filter(r => r.veredicto === 'falla').length + ' de ' + malos.length,
  buenos_aprobados: buenos.filter(r => r.veredicto === 'ok').length + ' de ' + buenos.length,
  motivo_igual: malos.filter(r => r.motivo === r.motivo_esperado).length + ' de ' + malos.length, fallos: res.filter(r => !r.acierto) } }];
"""),
  nota(B, [0, -220], "## P2 · Banco de SW · Redactar (ag.F1)\n"
   "Manual. Arriba: 240 entradas (20 por tipo) por `SW · Redactar`. Abajo: 15 textos malos sembrados y 3 buenos directo al Revisor.\n"
   "**Listo cuando** (plan §4): 0 errores de datos, el Revisor rechaza todos los malos, tasa de respaldo medida.\n"
   "Para probar barato: `solo_tipos` = `/confirmado` y `por_tipo` = 3. Ficticio, n = 0.", 640, 200),
]
con_b = con(("Correr banco", "Config"), ("Config", "Casos del Redactor"), ("Config", "Casos del Revisor"),
  ("Casos del Redactor", "SW · Redactar"), ("SW · Redactar", "Resumen del Redactor"),
  ("Casos del Revisor", "Revisor (Gemini)"), ("Revisor (Gemini)", "Resumen del Revisor"))
bp = {"name": "P2 · Banco de SW · Redactar", "nodes": nodos_b, "connections": con_b, "settings": AJUSTES_BANCO, "active": False, "pinData": {}}

for nombre, d in (("sw-redactar.json", sw), ("p2-banco-redactar.json", bp)):
    (n8n / 'flujos' / nombre).write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('✓ n8n/flujos/sw-redactar.json (%d nodos) y n8n/flujos/p2-banco-redactar.json (%d nodos)' % (len(nodos), len(nodos_b)))
