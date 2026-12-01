# Sintonía · notas para trabajar en este repositorio

- **Empieza por `ESTADO.md` §0 «En corto»** (máx. 250 palabras, una lectura: `sed -n '/^## 0\./,/^## 1\./p' ESTADO.md`). El detalle vive en `estado/` (`motor.md`, `decisiones.md`, `detalle.md`): léelo solo si la tarea lo nombra. Historial en `CHANGELOG.md`. Forma de trabajo: `claude/wow-sintonia.md` en el Proyecto; plantillas en `estado/plantillas/cierre.md`.
- **Al cerrar una tarea que cambie versión, decisión o pendiente:** edita solo lo que cambió (fila del §4, línea en `estado/decisiones.md`, §1 si hay versión, §0 solo si cambia el norte o el camino crítico), agrega la entrada de `CHANGELOG.md` y corre `bash tools/cierre.sh` (regenera home y tablero y corre los chequeos; tiene que terminar en ✓). Después sube la copia al Proyecto. «Ahora» del §4: máximo 10 filas.
- **Remoto y base:** el remoto se llama `gh` (no `origin`). La base de todo trabajo es `gh/main`, no el árbol local: al abrir, `git fetch gh` y `git status -sb`; si el `main` local no contiene `gh/main`, se alinea antes de editar. Un archivo «sin commitear» se compara con `gh/main` antes de darlo por perdido. `tools/cierre.sh` revisa la base y no deja seguir si está separada.
- **El home se genera.** Las tarjetas del menú «Detrás de escena» de `index.html` salen de `home.json` y del estado del repo con `tools/home.py`. Antes de cada push a `main`, corre `bash tools/cierre.sh` (incluye `tools/home.py` y `--check`); tiene que terminar en ✓. Protocolo: `docs/protocolo-home.md`.
- **Al subir una versión:**
  1. `FRONTEND_VERSION` en `piloto/assets/sintonia.js` o el encabezado de `backend/Codigo_Piloto.gs`.
  2. La entrada en `CHANGELOG.md` (sección «Repositorio», arriba).
  3. `ESTADO.md` §1 y su fecha en el título.
  4. `python3 tools/home.py`.
- **Backend:** se despliega a mano (pegar en Apps Script, `probarMontaje()` si hay hojas nuevas, «Nueva versión»). QA: `node backend/qa/qa_backend.js`; de punta a punta, `tools/qa/correr.sh todo` (ver `tools/qa/README.md`).
- **n8n compartido con Gemini** (`docs/protocolo-gemini.md` §3.1): antes de escribir en n8n, revisa que no exista `.gemini/n8n-en-uso.md`; si existe, Gemini está trabajando ahí y se espera.
- **Privacidad:** el repo es público (excepción documentada en `docs/seguridad-repo.md`). Nada de claves (ADMIN_KEY, MOTOR_KEY, tokens), correos personales, notas internas ni datos de participantes. Antes de commitear: `python3 tools/revisar-datos.py --staged` en ✓; la acción «Seguridad de datos» lo revisa en cada push.
- **Voz de Sintonía** en textos para participantes: una idea por mensaje, conteos y nunca nombres, máximo un emoji, nada inventado. Sintonía es «tu +1 de confianza» (a una persona) o «su +1 de confianza» (al grupo); constantes `MARCA_TU` y `MARCA_SU` de la consola.
- **Códigos y versiones:** fuera de su documento dueño, un código va con su ámbito (`n8n.N17`, `aud.D1`) y una versión con su componente («backend 2.10.0»). Regla: `docs/convenciones.md`; revisión después de cambios grandes o a pedido: `python3 tools/revisar-codigos.py --cambios`.
