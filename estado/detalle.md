# Detalle del estado · lo que no es del motor

> Detalle movido de `ESTADO.md` el 30/11 sin cambiar el contenido (estado al 29/11). Aquí vive el detalle; en `ESTADO.md` queda solo un puntero. Se actualiza solo cuando la tarea es de este tema.

## 0. Viñetas anteriores del «En corto»

- **Versiones:** frontend **2.17.0** (29/11, noche: solo visual, capa de marca con titulares en Graphik, barra superior y textura; **rompe el congelamiento del 26/11 por decisión del equipo, José**; antes 2.16.0, `piloto/v2.16.0`) y backend **2.11.0** (desplegado el 29/11 por José, `backend/v2.11.0`). Aviso de privacidad **v2-2026-11** publicado.
- **Dónde estamos:** Cali confirmó el grupo para E1 (28/11); la fecha del encuentro se confirma el 29/11. Ensayos con WhatsApp real en curso. **No hay resultados con personas reales.**
- **Calendario:** ensayo 28–29/11 · Cali, encuentro a más tardar el 30/11 · E1 se cierra con los hallazgos de Cali antes del miércoles 2/12 (d2) · pitch el 12/12. El 4/12 no es entrega (dec. equipo 27/11).
- **Investigación y pitch (27/11):** borradores con opciones en el Proyecto para los pendientes 24–32 (reglas, canvas, pitch); falta que el equipo elija. JTBD: «quiero que conectar con los míos sea tan fácil como mandar un mensaje». Modelo de negocio en construcción; la disposición a pagar sale de las encuestas de cierre de E1 y E1.5.
- **Instrucciones del Proyecto v3.7 (28/11):** pegadas con la base de conocimiento §4, con las reglas del 27 y el 28/11. La v3.5 está en `claude/archivo.md`.
- **Casa:** convenciones de códigos en `docs/convenciones.md` (26/11). Repo público con licencia opción C y `main` protegida (24/11). Home y tablero (`sintonia.my/tablero`) se generan en cada cierre y son vistas: si no coinciden, manda este archivo. Vigilancia de sintonia.my cada 6 h (tarea programada de Claude). Gemini en tareas laterales (28/11): reglas en `GEMINI.md`, contexto privado en `.gemini/contexto/` (fuera del repo) y su trabajo entra solo por «Integra el traspaso de Gemini» → `docs/protocolo-gemini.md`. Desde el 28/11 (v1.1), Gemini puede tener acceso completo a n8n por MCP, con bloqueo `.gemini/n8n-en-uso.md` (`docs/protocolo-gemini.md` §3.1); la conexión funciona desde el 28/11: Gemini lista flujos y ya escribió en n8n (W3 y cruce de agendas, inactivos). Por MCP, publicar activa el flujo y no permite nombrar la versión: se publica desde el editor o se deja como borrador guardado. «E1.5 · Prueba Evolution (ping)» apagado (José, 28/11). 19 de 20 flujos están visibles por MCP: falta apagarlo en los 5 activos y archivar los de prueba que ya no se usan (editor, José).
- **Bloqueos:** ninguno externo al 28/11. Los assets del POP (plantilla del tótem y logo vectorial de Icesi) ya los tiene el equipo y se cargan al abrir ese frente.
- **Frente siguiente:** Cali en E1 (pendientes 1 y 3). Después, E1.5 con un grupo real. Plan del motor por olas (quién hace qué: Claude, Gemini, equipo) en el artifact privado «Roadmap del motor E1.5» (28/11). Hasta entonces se presenta como «construido y verificado técnicamente» (n = 0).
- **Dónde está cada cosa:** código y guías en el repo · notas internas y borradores en el Proyecto · estado para liderazgo en el reporte ejecutivo semanal · forma de trabajo en `claude/wow-sintonia.md`.


## 3. Implicaciones para las otras etapas

Severidad: **Bloquea** (no se corre sin resolverlo) · **Validez** (se corre, pero E1 y E1.5 dejan de ser comparables) · **Ajuste**.

### 3.2 Operación del piloto

| # | Implicación | Acción | Sev. |
|---|---|---|---|
| O1 | Guía y deck del monitor describen la consola 2.2.2 | Actualizar `docs/guias/onboarding-monitor.md` y `docs/deck-onboarding-monitor.html` antes del primer grupo real | **Bloquea** |
| O2 | `docs/protocolo-m2.md` describe E2 como web app | Marcarlo como superado | Ajuste |
| O3 | Cambiar la consola a mitad del piloto mezcla interfaces en los minutos humanos | Consola congelada en la 2.16.0; excepción visual 2.17.0 (equipo, 29/11, noche). Cada fila de medición guarda `consola_version`, así que 2.16.0 y 2.17.0 se reportan por separado | **Validez** |
| O4 | Pulso del mago y medición necesitan backend ≥ 2.7.0 | Resuelto (15/11) | — |
| O5 | Prueba externa de Juan José (15/11, modo prueba) | Pedir la grabación y el pulso del mago | Ajuste |

### 3.3 Métricas

| # | Implicación | Acción | Sev. |
|---|---|---|---|
| M1 | SUS y NASA-TLX de quien opera, minutos y toques por etapa | Al plan de pruebas como **contexto**, no como métrica principal; contárselo a Néstor | Ajuste |
| M2 | `decisiones` reemplaza a `votos` como fuente de rondas y vetos | El análisis usa `decisiones` en las dos condiciones (requiere `n8n.N1`) | Validez |
| M3 | Se quitó «Trabajo» de los tipos de grupo | Un grupo «trabajo» queda fuera de foco en el análisis | Ajuste |

### 3.4 Privacidad

- Aviso **v2-2026-11** publicado el 23/11: nombra la disponibilidad (`linea_base`) y la lista de espera. `pulso_mago` y `medicion_consola` solo guardan datos del equipo. La consola enmascara los teléfonos (Ley 1581).
- **Aviso v3** (borrador en `claude/aviso-privacidad-v3-borrador.md`, actualizado el 28/11, noche, al motor de hoy): mensajes sin revisión humana previa, Redactor y Revisor de Google, n8n y Hostinger (Brasil) como encargados, lectura de los mensajes del grupo y creación del grupo por el motor. **Aprobado por Néstor el 29/11 (d5), con la opción A de ética:** una frase sobre la IA en la bienvenida de E1.5, así que «no hay engaño: lo decimos desde el primer mensaje» se mantiene. Se publica **antes** del grupo real de E1.5.

### 3.5 Otras etapas

- **E3:** sin impacto. El mapa por etapas y la cola de mensajes se pueden reutilizar.
- **Pitch y KTH:** la medición de la consola es evidencia de Technology y del costo operativo. Ninguna cifra es resultado mientras el piloto no la tenga.


## 4.1 Prueba de Juan José (15/11, consola 2.7.0, n = 1, modo prueba)

Hallazgos resueltos en las consolas 2.7.1 y 2.7.3 (`CHANGELOG.md`, 15/11). Quedan abiertos:
- «Llegó» y «En casa» se ven al instante desde la 2.7.1. La causa exacta en la hoja está **por confirmar** si se repite.
- Desempeño del mago: la respuesta de Juan José se hizo con la escala anterior (confirmado el 27/11). Si se corrigió `tlx_desempeno` y `tlx_raw`: `[Dato pendiente]`.

## 4.2 Prueba externa (semana del 15/11, n = 1, modo prueba)

Hallazgos y prompts en `docs/prompts-mejoras-prueba-externa.md`; la ola A quedó en la consola 2.8.0 (22/11). Decisiones del 19/11 (P8c) vigentes: la próxima prueba es con Cali y el equipo observa sin intervenir; la disposición a pagar entra en las respuestas de los usuarios.

