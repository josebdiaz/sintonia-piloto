# Protocolo · Gemini en tareas laterales

Versión 1.1 · 28 nov 2026 (v1.1: acceso completo a n8n por MCP, §3.1; decisión de José, 28/11). Cómo usar Gemini (en modo agente, CLI o Antigravity, con acceso a la carpeta del repo) para adelantar tareas laterales sin pisar las sesiones de Claude ni el estado del proyecto. Las reglas que sigue Gemini están en [`GEMINI.md`](../GEMINI.md); este documento es para el equipo y para Claude.

## 1. La idea en una línea

Gemini trabaja **una tarea acotada** en su propia copia del repo y deja un **traspaso**; Claude lo **integra y cierra** el frente con la forma de trabajo de siempre (`claude/wow-sintonia.md`). Hay un solo dueño del estado: Claude.

| | Claude | Gemini |
|---|---|---|
| Lee el estado | §0 de `ESTADO.md` | §0 de `ESTADO.md` |
| Contexto del Proyecto | Directo | Copia privada en `.gemini/contexto/` |
| Trabaja en | La carpeta del repo y el Proyecto | `.gemini/trabajo/<id>` (rama `gemini/<id>`) o `.gemini/borradores/` |
| Cierra | «Cierra el frente»: ESTADO, CHANGELOG, home, Proyecto, tablero | «Cierra la tarea»: commit en su rama y traspaso. Nada más |
| Push a `main` | Sí, con los chequeos de `CLAUDE.md` | Nunca |

## 2. Preparación (una vez por equipo)

Ya hecho el 28/11 en la carpeta `Gemini dump/sintonia-piloto`:

| Pieza | Para qué | En el repo |
|---|---|---|
| `GEMINI.md` | Reglas que Gemini carga solo al abrir la carpeta | Sí (público, sin datos) |
| `.gemini/settings.json` y `.geminiignore` | Que lea `GEMINI.md` y su contexto privado, y no el archivo con datos de personas | Sí |
| `.gemini/contexto/` | Copia del prompt maestro v3.7 y de la base de conocimiento | **No** |
| `.gemini/borradores/`, `.gemini/traspasos/`, `.gemini/trabajo/` | Borradores privados, traspasos y copias de trabajo | **No** (solo la plantilla del traspaso) |

Si tu herramienta de Gemini no carga `GEMINI.md` sola, el primer mensaje es: «Lee `GEMINI.md` y sigue el protocolo».

## 3. Abrir una tarea en Gemini

Pega esto, con una sola tarea:

```
Frente: [Investigación / Pitch / Motor E1.5 / Plataforma / POP]
Tarea: [una sola, con el archivo y la sección]
Entrega: [borrador en .gemini/borradores/ | cambio en el repo en tu rama]
Sigue GEMINI.md. Al terminar: «Cierra la tarea».
```

**Qué darle a Gemini:** literatura y búsqueda web con APA 7, borradores (canvas, JTBD, matriz, ERIC, guion del pitch), revisión de voz, casos para el banco del Redactor, revisión de código y QA en su rama.

**Qué no darle:** Operación del piloto, Sync y Orden de la casa (tocan el estado); la consola (congelada desde el 26/11); despliegues del backend (Apps Script); nada que use datos de participantes; decisiones del equipo o de Néstor.

### 3.1 n8n por MCP (acceso completo)

Desde la v1.1, Gemini tiene **acceso completo** a n8n con su conexión MCP: crea, edita, ejecuta, publica y activa flujos, y enlaza credenciales. La conexión vive en la configuración de Gemini del Mac, **nunca** en el repo. Lo que sigue no recorta ese acceso: son las reglas del proyecto, que valen igual para Claude y para cualquier persona, y lo mínimo para que dos sesiones no se pisen.

| Regla | Por qué |
|---|---|
| **Una sesión escribe en n8n a la vez.** Antes de tocar n8n, Gemini crea `.gemini/n8n-en-uso.md` (tarea, hora, flujos) y lo borra al terminar. Claude no escribe en n8n mientras exista, y Gemini no empieza si Claude avisa que está en n8n | El editor guarda solo cada cambio; dos sesiones a la vez se pisan (28/11). `n8n/PLAN-pruebas.md`: «solo una sesión ejecuta en n8n y manda al grupo» |
| **Cada publicación lleva nombre**: «gemini · `<id>` · qué cambió». En el traspaso, por flujo: id, versión anterior (para volver desde el historial) y sha-256 de cada nodo Code | Volver atrás en un clic y que Claude compare n8n con el repo |
| **El repo sigue siendo la fuente.** Lo que cambie en n8n se exporta al JSON del repo (`n8n/…`) en la rama `gemini/<id>`, sin los valores de Config ni credenciales | Que el siguiente que importe no borre lo de Gemini |
| **Config y credenciales no salen de n8n**: JID de grupos, `sal_votante`, ruta del webhook, claves. Ni al repo ni al traspaso | El repo es público |
| **Reglas del piloto**: hasta cerrar E1 y publicar el aviso v3, en `grupos_permitidos` solo va el grupo del equipo y E1.5 no corre con un grupo real (dec. equipo 26–27/11). Lo que salga al WhatsApp del equipo se anota como prueba (n = 0 o 1) | Son reglas del equipo antes de los datos, no de Gemini |
| Flujos creados por MCP quedan con «Available in MCP» encendido y por MCP no se apaga ([n8n #34947](https://github.com/n8n-io/n8n/issues/34947)); se deja encendido (dec. equipo 3/12: Gemini lo necesita para editar; para cortar el acceso se apaga el MCP de la instancia). Antes decía: si no debe quedar expuesto, se apaga en el editor | Limitación conocida de n8n |

Al integrar (§4), Claude además compara el sha de los nodos Code en n8n con la rama y anota en `ESTADO.md` y `n8n/CHANGELOG.md` qué quedó publicado.

## 4. Devolver el trabajo a Claude

1. Gemini termina con «Cierra la tarea»: deja `.gemini/traspasos/<id>.md` y, si hubo código, commits en `gemini/<id>`.
2. En la conversación de Claude del frente, escribe: **«Integra el traspaso de Gemini `<id>`»**. Si tocó n8n, el traspaso trae la tabla de §3.1 (id, versión anterior, sha) y `.gemini/n8n-en-uso.md` ya no existe.
3. Claude:
   - Lee el traspaso y, si hay rama, el diff contra la base (`git log` y `git diff gh/main...gemini/<id>`).
   - Revisa rigor (n, estatus, nada inventado), voz y privacidad, y corre `python3 tools/revisar-datos.py` sobre lo que entra.
   - Lleva el código a `main` con cherry-pick o rebase, sube los borradores que deban vivir en el Proyecto (`claude/…`) y descarta lo que no pase, diciendo por qué.
   - Hace el cierre liviano o completo según el traspaso («Cierre propuesto»), con el skill «sintonia-wow».
   - Borra la copia de trabajo (`git worktree remove .gemini/trabajo/<id>`) y la rama, una vez integrada.

Lo que Gemini entrega **no es evidencia** por venir de una IA más: entra con el mismo rigor que cualquier borrador (Robusto, Emergente o Pendiente, con su n).

## 5. Mantener el contexto al día

`.gemini/contexto/` es una copia: no se actualiza sola. Cuando cambien las instrucciones del Proyecto o la base de conocimiento, pídele a Claude **«Refresca el contexto de Gemini»**: reemplaza los dos archivos y la fecha del `LEEME.md`. Gemini avisa en su primera línea si el §0 nombra unas instrucciones más nuevas que su copia.

## 6. Privacidad

- El repo es público: `GEMINI.md`, este protocolo y la configuración no llevan nada interno.
- La copia en `.gemini/contexto/` contiene notas internas del Proyecto (no datos de participantes). Se queda en el Mac y la lee Gemini (Google), el mismo proveedor que ya usa el motor de E1.5.
- Nunca se le pasan a Gemini datos de participantes, transcripciones, correos ni claves. `_archivo-2026-11-24/` y `archivo/` están en `.geminiignore`.
