"""Ids de la instancia de n8n del equipo que los generadores conservan (A1, 29/11).

No son secretos: son referencias internas de n8n (tablas, flujos y credenciales por id), las mismas que ya traen los
JSON exportados. Ninguna clave, número ni JID va aquí. Si un id cambia en n8n, se cambia aquí y se regeneran los flujos.
`escribir()` es la única forma de guardar un flujo generado: completa lo que el generador no sabe (dataTableId vacío,
PEGAR_ID_SW_* en un subflujo, id del flujo) y respeta la sangría del archivo que ya está en el repo, para que regenerar
sin cambios de lógica deje el JSON igual byte a byte (`python3 n8n/qa/comparar-flujos.py --git <ruta>`).
"""
import hashlib, json, pathlib

TABLAS = {   # Data Tables (n8n Cloud del equipo, 29/11)
    "e15_planes": "Y4jUSn8qX988jY2A", "e15_encuestas": "8EZeV263Pli9SXkK", "e15_entrada": "yql7UH0ajszyNEF6",
    "e15_escalamientos": "BZc3SrYmdZ5UlnyN", "e15_acciones": "Cyf0Bp3Wva2IHo6H", "e15_enviados": "yMiWFUtiP0ArWHPp",
    "e15_grupos": "MOFzZjdD3zSGjoDr", "e15_parada": "hAXuHDpoO6GOosRd", "e15_mensajes": "nbCsTVyh3CYnJzm7",
    # Nuevas (29/11, repo): se crean en n8n al importar y su id se pega aquí
    "e15_pulso": "Ojih8hy6NdRig9qc", "e15_aceptacion": "8x66tsS4B8VAYeT7",
    "e15_senales": "bsJzZk1dcGBZSjX9",   # contexto temporal, creada por Gemini el 29/11
    "e15_motor": "xbb5IjFG11ZoH06d",   # reloj-auto (8/12): clave, valor, t (texto), creada por Gemini el 8/12
    # e15_encuestas necesita la columna nueva `req_id` (texto) para relay.D4 (29/11): se agrega en el editor
}
FLUJOS = {   # nombre exacto en n8n → id. Los que aún no existen en n8n quedan sin id (se crean al importar)
    "E15-00 · Entrada (modo prueba)": "jDyM8QcWPX5pc4Uv", "W0 · Ingreso": "Mzl5uLOb1wDqcijQ",
    "W1 · Plan creado → opciones": "I79tvrKvhyZr8rbo", "W2 · Recordatorio de voto": "7jbtq83MWI5hpjEH",
    "W3 · Cierre y salida": "FJWe5nW8N3D29QUi", "W4 · Día del plan": "9t0tnr9joYVHyuk7", "W5 · En casa y pulso": "Zbw7kUrEgrIZjAMJ",
    "SW · Enviar mensaje": "tI8cHPMw88jpu5XY", "SW · Avisar revisor": "vH5Q2DxwhLl7rP4p", "SW · Redactar": "x0K2uJGrLhbwKSlm",
    "SW · Cruce de agendas": "QyGlYm3lAo8SOJEK", "SW · Pausa del grupo": "fDYCfXljdEA1lAgh", "SW · Escalamientos": "2HNROghujNp5NJe0",
    "SW · Parada E1.5": "yE7txgozwpnLa8ef", "SW · Reloj": "T815zkFkOOYlHF3w", "SW · Errores del motor": "ZtjMHX8opJzakkm0",
    "E1.5-01 · Voto mínimo (modo prueba)": "m1ucCHfJHm2vHjGd",
    # Nuevos (29/11, repo): sin id hasta que se importen. El generador deja PEGAR_ID_… y IMPORTAR-resto.md dice dónde pegarlo
    "SW · Intérprete": "NGFbCajTipiaL6XK", "SW · Enviar a una persona": "olEmz0RQ8VyO1u5F", "SW · Aceptación": "52jTxhSNeqeMt8RY", "SW · Pulso de quien atiende": "NVLmVp3JleHVSHKS",
    "SW · Entregado": "gkIpmBh0IBEvOpFG",   # relay.D4, creado por Gemini el 29/11
    "SW · Crear grupo": "3O8r95BYEGlnLrlG",  # grp.G1 = B, creado por Gemini el 29/11
    # Nuevos (3/12, repo): /evento y /asistencia del motor (construir-evento.py). Sin id hasta que Gemini los importe
    "SW · Enviar evento": "", "SW · Respuestas al evento": "",
}
CRED = {
    "motor_body": {"httpCustomAuth": {"id": "Ejk44b6kRLGGSchK", "name": "Sintonia MOTOR_KEY (body)"}},
    "gemini": {"googlePalmApi": {"id": "04D7ArQSULkcqggI", "name": "Google Gemini(PaLM) Api account"}},
    "form_basic": {"httpBasicAuth": {"name": "Sintonia formulario pausa (basic)"}},   # id solo en n8n: se enlaza en el editor
}

def tabla(nombre, modo="id"):
    return {"__rl": True, "mode": modo, "value": TABLAS.get(nombre, ""), "cachedResultName": nombre}

def flujo_ref(nombre):
    v = FLUJOS.get(nombre) or ("PEGAR_ID_" + "".join(c if c.isalnum() else "_" for c in nombre.upper()).strip("_"))
    return {"__rl": True, "mode": "id", "value": v, "cachedResultName": nombre}

def completar(d):
    """Llena lo que el generador dejó para «enlazar en el editor» con los ids conocidos. No toca lo que ya trae valor."""
    for n in d.get("nodes", []):
        p = n.get("parameters", {})
        t = p.get("dataTableId")
        if isinstance(t, dict) and not t.get("value") and TABLAS.get(t.get("cachedResultName")):
            t["value"] = TABLAS[t["cachedResultName"]]
        w = p.get("workflowId")
        if isinstance(w, dict) and str(w.get("value", "")).startswith("PEGAR_ID_") and FLUJOS.get(w.get("cachedResultName")):
            w["value"] = FLUJOS[w["cachedResultName"]]
    if not d.get("id") and FLUJOS.get(d.get("name")):
        d["id"] = FLUJOS[d["name"]]
    return d

def _sangria(ruta):
    try:
        for linea in ruta.read_text(encoding="utf-8").splitlines()[1:3]:
            s = len(linea) - len(linea.lstrip(" "))
            if s: return s
    except FileNotFoundError:
        pass
    return 1

def escribir(ruta, d, completar_ids=True):
    ruta = pathlib.Path(ruta)
    if completar_ids: completar(d)
    b = (json.dumps(d, ensure_ascii=False, indent=_sangria(ruta)) + "\n").encode("utf-8")
    ruta.write_bytes(b)
    return hashlib.sha256(b).hexdigest()

def sha_code(d):
    """sha-256 del jsCode de cada nodo Code (lo que va al n8n/CHANGELOG.md)."""
    return {n["name"]: hashlib.sha256(n["parameters"]["jsCode"].encode("utf-8")).hexdigest()
            for n in d.get("nodes", []) if n.get("type") == "n8n-nodes-base.code"}
