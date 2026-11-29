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
ENTRADAS = ["tipo", "a_quien", "carril", "momento", "describe", "bloque_json", "plantilla", "plan_id", "flujo", "req_id", "tipo_parche"]
cfg = [("activo", "true"), ("modelo_redactor", "gemini-3.8-flash"), ("modelo_revisor", "gemini-3.1-pro-preview"), ("max_ms", "30000")]
nodos = [
  {"id": nid(F, 'in'), "name": "Entrada", "type": "n8n-nodes-base.executeWorkflowTrigger", "typeVersion": 1.3, "position": [0, 200],
   "parameters": {"inputSource": "workflowInputs", "workflowInputs": {"values": [{"name": n, "type": "string"} for n in ENTRADAS]}}},
  {"id": nid(F, 'cfg'), "name": "Config", "type": "n8n-nodes-base.set", "typeVersion": 3.4, "position": [220, 200],
   "parameters": {"mode": "manual", "includeOtherFields": False, "assignments": {"assignments": [
     {"id": nid(F, 'c' + k), "name": k, "value": v, "type": "string"} for k, v in cfg]}, "options": {}}, "executeOnce": True},
  code(F, "Preparar", [440, 200], """
// ── Uso en n8n: 1 mensaje o 3 partes para /confirmado (ag.F1-b) ──
const c = $('Config').first().json;
const out = [];
for (const i of $('Entrada').all()) {
  const x = i.json; let lineas = null, plantillas = null;
  try { lineas = JSON.parse(x.bloque_json || '[]'); } catch (e) { lineas = null; }
  if (!Array.isArray(lineas)) {
    out.push({ json: Object.assign(REDACTAR.preparar(Object.assign({}, x, { plantilla: '' }), c), { motivo_plantilla: 'bloque_invalido' }) });
    continue;
  }
  if (typeof x.plantilla === 'string' && x.plantilla.trim().startsWith('[')) {
    try { const p = JSON.parse(x.plantilla); if (Array.isArray(p) && p.every((s) => typeof s === 'string')) plantillas = p; } catch (e) {}
  }
  const lotes = (plantillas && plantillas.length > 1 && Array.isArray(lineas[0]))
    ? REDACTAR.prepararLote(Object.assign({}, x, {
        partes: plantillas.map((pl, idx) => ({ plantilla: pl, bloque: { lineas: lineas[idx] || [], describe: x.describe } }))
      }), c)
    : REDACTAR.prepararLote(Object.assign({}, x, { bloque: { lineas, describe: x.describe } }), c);
  for (const est of lotes) {
    if (est.redactar) est.cuerpo = REDACTAR.cuerpoRedactor(est, REGLAS);
    out.push({ json: est });
  }
}
return out;
"""),
  si(F, "¿Redactar?", [660, 200], "$json.redactar"),
  gemini(F, "Redactor (Gemini)", [880, 100], "$('Config').first().json.modelo_redactor", "$json.cuerpo"),
  code(F, "Guardas", [1100, 100], """
// ── Uso en n8n: respuesta del Redactor → guardas → entrada del Revisor (si una parte del lote falla, no se llama al Revisor en sus hermanas) ──
const ests = $input.all().map((i, k) => {
  const est = Object.assign({}, $('Preparar').itemMatching(k).json); delete est.cuerpo;
  REDACTAR.trasRedactor(est, i.json);
  if (est.revisar) est.cuerpo = REDACTAR.cuerpoRevisor(est, REGLAS);
  return est;
});
const lotesFallidos = new Set(ests.filter((e) => !e.revisar).map((e) => e.lote_id));
for (const e of ests) {
  if (e.revisar && lotesFallidos.has(e.lote_id)) {
    e.revisar = false;
    e.motivo_plantilla = 'hermano_fallo';
    delete e.cuerpo;
  }
}
return ests.map((est) => ({ json: est }));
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
// ── Uso en n8n: agrupa por lote_id (ag.F1-b: si cualquiera de los 3 falla, salen los 3 de la plantilla de E1) ──
const c = $('Config').first().json;
const porLote = new Map();
for (const i of $input.all()) {
  const est = Object.assign({}, i.json); delete est.cuerpo;
  const k = est.lote_id || est.req_id || ('u_' + porLote.size);
  if (!porLote.has(k)) porLote.set(k, []);
  porLote.get(k).push({ est, resp_revisor: est.resp_revisor || null });
}
const out = [];
for (const [lote_id, items] of porLote.entries()) {
  const lote = REDACTAR.cerrarLote(items, c);
  items.sort((a, b) => Number(a.est.parte || 1) - Number(b.est.parte || 1));
  items.forEach((it, idx) => {
    out.push({ json: Object.assign({
      req_id: it.est.req_id, lote_id, tipo: it.est.tipo,
      parte: Number(it.est.parte || 1), total_partes: Number(it.est.total_partes || 1),
    }, lote.resultados[idx]) });
  });
}
return out;
"""),
  {"id": nid(F, 'dt'), "name": "Registrar en e15_mensajes", "type": "n8n-nodes-base.dataTable", "typeVersion": 1.1, "position": [2200, 200],
   "parameters": {"resource": "row", "operation": "insert",
     "dataTableId": {"__rl": True, "mode": "id", "value": TABLA_MENSAJES, "cachedResultName": "e15_mensajes"},
     "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [], "schema": []}, "options": {}},
   "onError": "continueRegularOutput"},
  {"id": nid(F, 'fila'), "name": "Solo la fila", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [2090, 380],
   "parameters": {"jsCode": "return $input.all().map((i) => ({ json: i.json.fila }));"}},
  {"id": nid(F, 'res'), "name": "Resultado", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [2420, 200],
   "parameters": {"jsCode": "// Lo que recibe el flujo que llamó: 1 ítem por entrada (si total_partes > 1, junta txts en el mismo orden)\n"
     "const porLote = new Map();\n"
     "for (const i of $('Cerrar').all()) {\n"
     "  const r = i.json; const k = r.lote_id || r.req_id || ('u_' + porLote.size);\n"
     "  if (!porLote.has(k)) porLote.set(k, []);\n"
     "  porLote.get(k).push(r);\n"
     "}\n"
     "const out = [];\n"
     "for (const items of porLote.values()) {\n"
     "  items.sort((a, b) => Number(a.parte || 1) - Number(b.parte || 1));\n"
     "  const f = items[0]; const txts = items.map((x) => x.texto);\n"
     "  const bad = items.find((x) => x.fila.origen !== 'redactor') || f;\n"
     "  out.push({ json: {\n"
     "    texto: items.some((x) => x.escalar) ? '' : txts.filter(Boolean).join('\\n\\n'),\n"
     "    txts,\n"
     "    origen: items.every((x) => x.origen === 'redactor') ? 'redactor' : 'plantilla',\n"
     "    escalar: items.some((x) => x.escalar),\n"
     "    motivo_escalar: (items.find((x) => x.escalar) || {}).motivo_escalar || '',\n"
     "    req_id: f.req_id, tipo: f.tipo,\n"
     "    guardas: bad.fila.guardas, revisor: bad.fila.revisor, motivo_revisor: bad.fila.motivo_revisor,\n"
     "    motivo_plantilla: bad.fila.motivo_plantilla,\n"
     "    detalle: items.map((x) => x.detalle).filter(Boolean).join(' | '),\n"
     "    ms_redactor: items.reduce((s, x) => s + Number(x.fila.ms_redactor || 0), 0),\n"
     "    ms_revisor: items.reduce((s, x) => s + Number(x.fila.ms_revisor || 0), 0),\n"
     "  } });\n"
     "}\n"
     "return out;"}},
  nota(F, [0, -260], "## SW · Redactar (ag.F1, v0.3 · 29/11)\n"
   "Redactor (Gemini) → guardas (código) → Revisor (Gemini) → texto o **plantilla de E1**. Contrato: `n8n/agentes/contrato.md` §7.1.\n\n"
   "- `ag.F1-a`: `max_ms` = 30 000 · `ag.F1-b`: `/confirmado` en 3 mensajes (si cualquiera falla, salen los 3 de la plantilla) · `ag.F1-c`: voz media + `tipo_parche` (vacío = sin señal).\n"
   "- Generado por `n8n/motor/construir-redactar.py`: no editar los nodos Code a mano.\n"
   "- Credencial de Gemini y tabla `e15_mensajes` ya enlazadas. Los modelos van en Config (`gemini-3.8-flash` y `gemini-3.1-pro-preview`).\n"
   "- Seguridad, encuestas y lo que cambia día u hora (`/reprogramar`) **no redactan**: sale la plantilla.\n"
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
     {"id": nid(B, 'c2'), "name": "max_ms", "value": "30000", "type": "string"},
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
// Lo que pide ag.F1: 0 errores de datos (los frenan las guardas), tasa de respaldo a plantilla y latencia (mediana y p95).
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
for (const t of Object.values(por)) {
  const s = t.ms.sort((a, b) => a - b);
  t.ms_mediana = s[Math.floor(s.length / 2)] || 0;
  t.ms_p95 = s[Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1)] || 0;
  t.ms_max = s[s.length - 1] || 0;
  delete t.ms;
}
const muestras = res.filter(r => r.origen === 'redactor').slice(0, 40).map(r => ({ caso: r.caso, texto: r.texto }));
const errores = [...new Set(res.map(r => r.detalle).filter(Boolean))].slice(0, 3);
return [{ json: { parte: 'redactor', errores, total: res.length, respaldo: res.filter(r => r.origen !== 'redactor').length, por_tipo: por, muestras } }];
"""),
  {"id": nid(B, 'casr'), "name": "Casos del Revisor", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [440, 360],
   "parameters": {"jsCode": LIB + "\nconst B = " + json.dumps(banco["revisor"], ensure_ascii=False) + ";\n"
     "return B.map(e => ({ json: Object.assign({}, e, { cuerpo: REDACTAR.cuerpoRevisor({ entrada_revisor: { v: 1, tipo: e.tipo, carril: e.carril, a_quien: e.a_quien,\n"
     "  momento: e.momento, texto_final: e.texto_final, bloque: e.bloque, referencia_e1: e.referencia_e1 || e.texto_final } }, REGLAS) }) }));"}},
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
   "Manual. Arriba: 260 entradas (20 por tipo; `/confirmado` en 3 mensajes) por `SW · Redactar`. Abajo: 15 textos malos sembrados y 3 buenos directo al Revisor.\n"
   "**Listo cuando** (plan §3.2): 0 errores de datos, el Revisor rechaza todos los malos, p95 ≤ 30 s, tasa de respaldo medida.\n"
   "Para probar barato: `solo_tipos` = `/confirmado` y `por_tipo` = 3. Ficticio, n = 0.", 640, 200),
]
con_b = con(("Correr banco", "Config"), ("Config", "Casos del Redactor"), ("Config", "Casos del Revisor"),
  ("Casos del Redactor", "SW · Redactar"), ("SW · Redactar", "Resumen del Redactor"),
  ("Casos del Revisor", "Revisor (Gemini)"), ("Revisor (Gemini)", "Resumen del Revisor"))
bp = {"name": "P2 · Banco de SW · Redactar", "nodes": nodos_b, "connections": con_b, "settings": AJUSTES_BANCO, "active": False, "pinData": {}}

for nombre, d in (("sw-redactar.json", sw), ("p2-banco-redactar.json", bp)):
    (n8n / 'flujos' / nombre).write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('✓ n8n/flujos/sw-redactar.json (%d nodos) y n8n/flujos/p2-banco-redactar.json (%d nodos)' % (len(nodos), len(nodos_b)))
