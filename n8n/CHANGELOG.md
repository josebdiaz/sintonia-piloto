# Changelog · n8n E1.5

Formato: lo más reciente arriba. Fechas en hora de Bogotá.
## 8 dic 2026, tarde · reloj-auto v0.1 publicado en n8n (Gemini por MCP, n = 0)
- `SW · Reloj` `0cfc91d3` → `45cc071d` y `SW · Crear grupo` `04649e04` → `44ca04fd` («gemini · reloj-auto v0.1»); 6 de 6 huellas iguales a `n8n/IMPORTAR-reloj-auto.md`. Tabla `e15_motor` (`xbb5IjFG11ZoH06d`, ya en `instancia.py`), credencial «Sintonia n8n API» en los 4 nodos HTTP, `reloj_auto = false`. Sin ejecuciones ni envíos.
- Lo publicado de «¿Otra vuelta? (recorrido)» tenía `const c` dos veces (no compilaba): el bucle de 1 min del recorrido fallaba en producción; quedó igual al repo. Diferencias menores sin efecto: `minutesInterval` implícito, nombre de la nota y orden de la Config. Traspaso `2026-12-08-motor-reloj-auto-v01`.
## 8 dic 2026, tarde · reloj-auto v0.1 en el repo, sin importar (Claude, n = 0)
- `construir-reloj-auto.py` parcha `SW · Reloj` (10 nodos al final de la vuelta, Config `reloj_auto = false`) y `SW · Crear grupo` (6 nodos desde «Backend: parche completo»). Tabla nueva `e15_motor` (clave, valor, t). Credencial nueva «Sintonia n8n API» (Header Auth `X-N8N-API-KEY`).
- `construir-reloj.py`: se quita el `const c` repetido de «¿Otra vuelta? (recorrido)». `construir-todo.py --revisar` ✓. Huellas en `n8n/IMPORTAR-reloj-auto.md`.
## 8 dic 2026, tarde · continuidad.js v0.6 en W2, W4 y W5 (Gemini por MCP, n = 0)
- Publicados con «gemini · vuelta 72 · continuidad v0.6»: W2 `32cf79aa` → `f1cbf7e3`, W4 `3598be0b` → `ecfdc8f3`, W5 `5c4a5693` → `d78cdba8`; activos y `sameAsDraft = true`. Los 4 nodos Code (3 «Decidir» y «Enlaces personales») tienen el mismo sha-256 que `n8n/flujos/` (revisado por Claude).
- W1 sin publicar: publicado `d7bd333f` (7/12), borrador `a7fd57ea` (autoguardado 8/12) sin diferencias de nodos ni conexiones; `sameAsDraft = false` sin explicar (¿datos fijados?): revisarlo en la interfaz. Traspaso `2026-12-08-vuelta72b-continuidad`.
## 6 dic 2026, noche · Recorrido acelerado: salto publicado con la lista vacía (Claude por el navegador, n = 0)
- Repo `c4cfac2`: W3 (salto después de «Guardar confirmación», 8 nodos nuevos, Config `recorrido_grupos` vacía y `recorrido_min = 3`), W5 («¿Retro personal?» lee `retro_personal` por plan), W2, W4 y W5 con `cierre.js` v0.5 y `continuidad.js` v0.4 (y el enlace del mapa que les faltaba desde el 6/12) y `SW · Reloj` con las vueltas de 1 min del recorrido.
- Publicados el 6/12 por `/rest/` desde la página: W2 `925ca7ac` → `4ed690ad`, W3 `18d0042b` → `53c1fa44`, W4 `3a37dfba` → `5ec8a011`, W5 `320f49e8` → `738bbbb7` («claude · recorrido 72 …»). `SW · Reloj` guardado como `16846338`, sigue inactivo. Huellas exactas de los 20 nodos Code iguales a `qa/huella.js` sobre el repo (`Salto del recorrido` `b2b52319da`, `Decidir ronda` `9de8802513`, W5 `Decidir` `17202fdafc`, `¿Otra vuelta? (recorrido)` `8dbec90ef3`).
- `e15_planes`: columnas nuevas `hora_encuentro_real`, `recorrido`, `evento_salto` (texto) y `salto_enviado` (fecha). `.gemini/n8n-en-uso.md` creado y borrado. Sin ejecuciones ni WhatsApp: la vuelta con el grupo del equipo va después del ensayo (63).

## 6 dic 2026, noche · Enlace del mapa en W1 y W3 (Gemini por MCP; integrado por Claude, n = 0)
- Traspaso `2026-12-06-motor-mapa-enlace` (base `35a417c`). W1 (`I79tvrKvhyZr8rbo`): `Pedir plan (w1.js)` (`b150a13341`) y `Armar mensajes` (`a631c71b8f`), versión `3e74759c` → `d7bd333f`. W3 (`FJWe5nW8N3D29QUi`): `Decidir ronda` (`b590d3b9be`), versión `5c7686d2` → `18d0042b`. Publicados como «gemini · mapa · enlace sintonia.my/mapa».
- Huellas iguales al repo (Claude). Según Gemini, diff sin cambios en `Config`, credenciales ni otros nodos; `.gemini/n8n-en-uso.md` borrado. Sin ejecuciones: la vista previa en WhatsApp se ve en el ensayo (63).

## 6 dic 2026, tarde (3) · PdC-3: W1 v0.5 y ronda 2 automática en W3 (Claude por el navegador, grupo del equipo, n = 1)
- W1: `w1.js` v0.5 en los 4 nodos Code (`a30820a32f`, `0cfc355e8c`, `fa811fa7fa`, `22896461bf`, iguales al repo), publicado como «claude · w1 v0.5 restricciones por votante». W3: «Avisar revisor: ronda 2» reemplazado por «Lanzar ronda 2 (W1 · Desde el motor)» (sin esperar al subflujo), publicado como «claude · ronda 2 automática (dec. José 6/12)»; los nodos Code no cambian.
- Interruptores de prueba de vuelta: cruce 24 h, W1 sin relojes cortos ni `crear_plan_motor`, `SW · Reloj` apagado (30 min, `w2`, `w4` y `w5` en `true`). Las ediciones se hicieron por `/rest/` desde la página (sin cierre de sesión esta vez).

## 6 dic 2026, tarde (2) · cierre.js v0.4 publicado: carrera de la ronda 2 (Claude por el navegador, n = 0)

- `cierre.js` v0.4 en borrador en W2 (`Decidir`), W3 (`Decidir ronda`, con `gracia_encuesta_min`), W4 (`Decidir`) y W5 (`Decidir` y «Enlaces personales»): huellas exactas iguales al repo (`5520691122`, `d8f7e3ca14`, `c43e8541e4`, `daa14a3679`, `e626d8cd41`). Borradores `925ca7ac`, `382525cc`, `3a37dfba` y `320f49e8`; publicados el 6/12 a las 14:01 con OK de José («claude · cierre v0.4 carrera ronda 2»); lo publicado tiene la misma huella. Sin ejecuciones.

## 6 dic 2026, tarde · PdC-2 y ronda de votación (Claude por el navegador, grupo del equipo, n = 1)

- `cierre.js` v0.3 y `w1.js` v0.4 (la ronda de votación no es `plan.ronda`, que el backend usa para el número del plan en el grupo) en W1, W2, W3, W4 y W5: 11 nodos Code con la huella del repo, publicados como «claude · PdC-2 …». W3 «Limpiar t_publicado (ronda 2)» con `null` y tipo `dateTime`. Interruptores de vuelta: `crear_plan_motor = false`, `relojes_cortos_grupos` vacío y `SW · Reloj` sin publicar (30 min). Ejecución 3662 de W3 (`/salida` del 8/12) cancelada. Resultados en el `CHANGELOG.md` del repo.

## 3 dic 2026, noche · P3 corrido, Intérprete v0.3 y reintento (Claude en el editor, n = 0)

- P3 en el editor, tres corridas con casos ficticios: `listo = false` en todas (lista cerrada 44 de 44, ninguna orden cambió conducta). Fallas por error de la llamada a Gemini: 11, 5 y 9; iguales: 32, 36 y 33. Unos 13 s por llamada. Lo sensible que no atrapa el código («se me bajó la presión») escaló como dudoso en vez de sensible. Las ejecuciones manuales de P3 no se guardan: el resultado se lee con la página abierta.
- `SW · Intérprete`: `max_ms` de 8000 a 15000 y reintento en «Intérprete (Gemini)» (2 intentos), publicado (`claude · interprete-reintento-3-12`). `interprete.js` v0.3: `thinkingConfig.thinkingLevel = low` y `maxOutputTokens` 1024 (el nivel por defecto de Gemini 3 es `high`); quitó las fallas de formato. Publicado en `SW · Intérprete` (`5a20d8a5`) y E15-00 (`4c44a919`, solo encabezado y versión; interruptores iguales). Huellas iguales al repo.
- Revisado en la página: flujo de errores «SW · Errores del motor» en W0 y `SW · Enviar mensaje`; W0 con `crear_plan_motor = false` y «Crear el plan 1» hacia W1 sin esperar; reintento 3 × 5000 ms en los dos «Enviar … al relay». Falta: el cuerpo del error de Gemini (cuota por minuto o sobrecarga) y el §3 de `IMPORTAR-ajustes-3-12.md` en el grupo.

## 3 dic 2026, tarde · Ajustes del 3/12 e Intérprete v0.2 importados (Gemini por MCP; integrado por Claude, n = 0)

- Traspaso `2026-12-03-motor-ajustes` (base `a143234`, sin cambios en el repo), con `IMPORTAR-ajustes-3-12.md` §2 e `IMPORTAR-interprete.md` §2–§2.1. Publicados: `SW · Parada E1.5` (`ed7f4b94`, `minimo_acciones = 10`), W0 (`55a5fa16`), `SW · Enviar mensaje` (`c6cb82fd`), E15-00 (`beb4ac86`), W1 (`06f9b8f4`), W3 (`bc881c8e`, «Evento del grupo» en `[3300, -440]`, `plazo_desempate_min = 120`), W2 (`d840b2ab`), W4 (`a134d619`), W5 (`ea5cb321`) y `SW · Intérprete` (`7525193f`). `P3 · Banco del Intérprete` en borrador (`56834130`), sin correr.
- Huellas (`exacta` y `lógica`) de los 39 nodos Code iguales a `qa/huella.js` sobre el repo (Claude). Diff de versiones en W2–W5, W3, `SW · Intérprete` y P3; en los otros 5 la versión anterior ya no estaba y se miró el estado en vivo.
- Interruptores en `false`: `interprete`, `salida_relay`, `crear_plan_motor` (W0 y W1), `redactar`, `backend_eventos`, `relay_pid`, `grupos_motor`, `senales`, `retro_al_grupo`, `envios_pausados`. Sin WhatsApp. El traspaso no nombra el flujo de errores de W0 y `SW · Enviar mensaje` (§2.1): por confirmar en el editor. Falta P3 (José) y la comprobación del §3.

## 3 dic 2026, mañana (2) · Arreglos 69 del verificador, d3.3 y plan 1 al crear el grupo (Claude, repo, n = 0)

- `SW · Enviar mensaje` (`construir-salida-relay.py` v0.3): «Entrada» recibe `req_id`; W0 (`construir-w0.py`, nuevo), W1 y W3 lo mandan fijo por mensaje. Sin él, el respaldo sale del contenido y no de la hora. Reintento de 3 solo hacia el relay, que deduplica (409).
- `motor/cierre.js` v0.2: desempate con plazo propio (`plazo_desempate_min`, 2 h; relojes cortos, 2 min) y `req_envio` en cada mensaje. `prueba-cierre.js` de 17 a 21 casos (el caso 5 pasaba por el error).
- d3.3 = A: `minimo_acciones = 10` en `SW · Parada E1.5`. Pendiente 49: W0 llama a W1 «Desde el motor» después de `/ingreso`, apagado.
- Todas las pruebas del motor ✓; `revisar-flujos.py` sin bloqueos (validez de 6 a 4). Importar con `IMPORTAR-ajustes-3-12.md`.

## 3 dic 2026, mañana · Intérprete v0.2, verificador independiente, T3 y migración (Claude, repo, n = 0)

- `motor/interprete.js` v0.2: heridas, golpes y malestar leve escalan como sensibles sin llamar al modelo; banco P3 de 40 a 44 casos (44 ✓ sin red). Arregla el caso 28 del 30/11. Se importa con `IMPORTAR-interprete.md` (toca E15-00, `SW · Intérprete` y P3) y se corre P3 en el editor.
- Verificador independiente (otra sesión, `qa/verificador-2026-12-03.md`): sin bloqueos, 4 importantes. Arreglados: «Evento del grupo» arriba de «Guardar confirmación» en W3 (con `executionOrder = v1` salía después de /salida) y flujo de errores en W0 y `SW · Enviar mensaje`. Quedan `req_id` del mensaje y plazo del desempate (pendiente 69).
- `PRUEBA-T3.md` (guion del tramo T3 con relojes cortos) y `PROTOCOLO-migracion-numero.md` v0.2 con `conector/migrar.sh` (pasos de Evolution, sin mostrar la llave; 15 ✓ con un Evolution falso).

## 3 dic 2026 · `/evento` importado a n8n, apagado (Gemini por MCP; integrado por Claude, n = 0)

- Traspaso `2026-12-03-motor-evento` (base `949fbc6`, sin cambios en el repo), con `IMPORTAR-evento.md`. `SW · Enviar evento` (`WOooA8YGqCCOAzCG`) publicado (`cfd9fd1e`) con `activo = false`, `asistencia_sola = false` y `eventos_url` de relleno. W3 (`FJWe5nW8N3D29QUi`) publicado (`3e38f354`): por diff de versiones, solo cambió «Avisar: /evento o /asistencia» por «Evento del grupo (SW · Enviar evento)» en la salida `done` de «Uno por uno». `SW · Respuestas al evento` (`XU2yHveEQtidLgzd`) en borrador. Huella de los 5 nodos Code igual a §4 (`exacta` y `lógica`).
- Pruebas sin WhatsApp: ejecución `2918` de `SW · Enviar evento` tomó la rama apagada y mandó un solo aviso a `SW · Avisar revisor` con el texto de ola.D6 (en `e15_escalamientos`), sin llamar al servicio de eventos; `plan_id` entró `null` porque `test_workflow` no fija datos en «Desde W3» (se puede repetir en el editor con `pl_prueba00001`). Ejecución `2920` del borrador de Respuestas: éxito. Faltan las pruebas HTTP del webhook (200 / 403 / 400), que piden `WEBHOOK_CLAVE`.
- Credenciales de José enlazadas por ID: `Header Auth account` (Enviar evento, `x-clave`) y `Header Auth account 2` (Respuestas, `x-sintonia-eventos`); renombrarlas en el editor no rompe los enlaces. «Available in MCP» encendido en los tres (dec. equipo 3/12). Pendiente 52.

## 3 dic 2026 · `/evento` y `/asistencia` del motor, construidos y apagados (Claude, repo, n = 0)

- **`SW · Enviar evento`** (nuevo, `motor/construir-evento.py`, lógica en `motor/evento-grupo.js` v0.1, 22 ✓): W3 lo llama al terminar `/confirmado` en vez de «Avisar: /evento o /asistencia». Con `activo = false` manda el mismo aviso de antes (ola.D6 sigue en pie). Encendido: arma el evento con los datos de `/evento` de la consola 2.16.0 (sin hora de término), lo crea por el servicio de eventos, anota el id en `e15_enviados` (si no, E15-00 pausaría el grupo), guarda `evento_id` en `e15_planes` y registra `msg_evento`. Si falla: `/asistencia` sola con `asistencia_sola = true`; si no, aviso a una persona.
- **`SW · Respuestas al evento`** (nuevo): webhook `sintonia-e15-evento` con cabecera; guarda voy / no voy / tal vez en `e15_planes`. Solo conteos.
- **Servicio de eventos v0.2** (`eventos/`, 20 ✓): `HOST`, `GRUPOS_ARCHIVO` (grupos que crea el motor), `WEBHOOK_CLAVE`, `req_id` idempotente y aviso sin seudónimo.
- W3: solo cambia ese nodo (ningún nodo Code). `construir-todo.py --revisar` ✓. Importar con `IMPORTAR-evento.md` (Gemini): 7 columnas en `e15_planes` y 2 credenciales que crea José.

## 2 dic 2026, noche · Ajustes de nodo devueltos (Gemini por MCP y Claude por el navegador; pendiente 68, n = 0)

- Gemini (1/12): 60 de 62 ajustes de `Claude outputs/aod/ajustes-n8n.json` en 11 flujos, publicados con el nombre `gemini · aod-2026-12-01 · ajustes de nodo` (`SW · Reloj`: solo borrador). Sin cambios de código, conexiones ni interruptores.
- Claude (2/12): los 2 de flujos con MCP apagado, en el editor. `SW · Intérprete` · Config `executeOnce` (publicado, `claude · aod-2026-12-02 · ajustes de nodo`; n8n normalizó posiciones y parámetros por defecto, mismo código) y `P3 · Banco del Intérprete` · `SW · Intérprete` con `alwaysOutputData` y `onError = continueRegularOutput` (borrador).
- `qa/huella.js --ajustes`: la huella del paso 6 suma los ajustes de nodo (`alwaysOutputData`, `executeOnce`, `onError`, `retryOnFail`, `maxTries`, `waitBetweenTries`). Pasada: 354 de 354 iguales al repo en el borrador de los 22 flujos con ajustes y en lo publicado de los 18 publicados (P2, P3, E1.5-01 y `SW · Reloj` sin publicar). «Available in MCP» sigue encendido en la mayoría (pendiente 60).

## 30 nov 2026, noche · Repo y n8n alineados (Claude por el navegador, n = 0)

- Huella de cada nodo Code del borrador frente a `gh/main` con `qa/huella.js`: 57 iguales byte a byte, 9 iguales en lógica (difieren comentarios o formato). En n8n solo cambió W3 · «Normalizar entrada» (borrador, ahora igual al repo; versión del 28/11 antes). Al repo: Cerrar de `SW · Redactar` (agrupa por `lote_id`/`req_id` y no por posición), «Pedir plan» de W1 sin `opciones.js`, `c && c.factor_corto` en `continuidad.js` y `[\d]` en `persona.js`.
- Diferencias aceptadas: `SW · Intérprete` (2 nodos, mismo regex escrito con escape), E15-00 · «Armar evento» (copia vieja de `entrada.js`; se alinea al encender `backend_eventos`) y E1.5-01 (prueba). W2–W5 publicados el 29/11 sin el arreglo de `link()`: no corren con `SW · Reloj` apagado.
- `P3 · Banco del Intérprete` (ficticio): `listo = false` por el caso sensible 28; `interprete = false`. «Resumen del Revisor» de `2235`: 15/15 malos, 1/3 buenos.

## 29 nov 2026, noche · Ola del 29/11, tarde, importada a n8n en borrador (Gemini por MCP; integrado por Claude, n = 0)

- Traspaso `2026-11-29-motor-ola-tarde` (rama `gemini/2026-11-29-motor-ola-tarde`, `73db9b9`). Tabla `e15_senales` (`bsJzZk1dcGBZSjX9`) y columnas nuevas en `e15_encuestas`, `e15_grupos` y `e15_planes`. Flujos nuevos `SW · Entregado` (`gkIpmBh0IBEvOpFG`) y `SW · Crear grupo` (`3O8r95BYEGlnLrlG`); actualizados en borrador `SW · Enviar mensaje`, E15-00, `SW · Reloj`, `SW · Pausa del grupo`, W2–W5. Sha-256 de cada nodo Code igual al repo; sin ejecuciones; Config de n8n conservada e interruptores en false.
- Revisión en el editor con el asistente de n8n: tablas y credenciales por nombre; «Ver plan» y «Ver plan antes de salida» de W3 sin credencial (vista pública); `backend_url` con id `c7b` en E15-00 (repo `ed5c5dd`); «Sintonia relay entregado (header)» creada por José y enlazada en `SW · Entregado`. Las columnas `t` y `vence` son texto y se comparan en ISO UTC con `Z`: todos los flujos que las escriben usan ese formato; si alguno escribiera otra zona, el borrado por fecha se corre.
- Segunda vuelta (mismo traspaso, 29/11 noche): `SW · Aceptación` (`52jTxhSNeqeMt8RY`, borrador `03cd1c2c`, `enviar_solo = "false"`) y `SW · Enviar a una persona` (`olEmz0RQ8VyO1u5F`, borrador `946a6f0f`, `activo = "false"`; lo publicado sigue en `48146bee`) en borrador, sha de cada nodo Code igual al repo. Quedaron con «Available in MCP» encendido: apagarlo al publicar. Nada publicado: lo que corre sigue en las versiones anteriores.

## 29 nov 2026, tarde · Entrega del relay, crear grupo, aceptación sola y aviso de /asistencia (Claude, repo, n = 0)

Decisiones del equipo del 29/11, tarde (ola.D1–ola.D8, `ESTADO.md` §0). **Sin escribir en n8n ni en el servidor**: se importa con `IMPORTAR-resto.md` §5 (pendiente 62) y se prueba con `PRUEBA-grupos.md` (pendiente 63).

- **relay.D4 · el relay avisa cada entrega (ola.D1).** Depuración: con `salida_relay = true`, (1) el relay respondía 202 sin id y botaba la respuesta de Evolution, (2) el camino por el relay no anotaba en `e15_enviados`, así que E15-00 tomaba cada texto del motor como escrito a mano y **pausaba el grupo a los 10 s** (pausa.P2), y (3) la encuesta se saltaba el relay y podía llegar antes que su texto. Arreglo: relay de salida v0.3 lee `key.id` y avisa a `SW · Entregado` (nuevo, `motor/entregado.js`, 10 ✓; rechaza cualquier campo de más); `SW · Enviar` manda también la encuesta por el relay, con su fila reservada por `req_id` en `e15_encuestas` (se borra si el relay la rechaza); E15-00 mira dos veces (10 y 20 s) antes de pausar.
- **Crear grupo · grp.G1 = B (ola.D2).** Relay: `POST /grupo` y `/grupo/confirmar` firmados (`relay/salida/grupo.mjs`, 19 ✓): lee `view=miembros_relay`, crea el grupo con todo el parche, aplica ajustes, cuenta quién quedó adentro (con LID sin número no manda enlaces a ciegas: `n_sin_determinar`), encola el respaldo por enlace (texto de E1 con nombre) y guarda el grupo en `GRUPOS_ARCHIVO`, que también lee el filtro v0.4; solo cuenta después de confirmar. n8n: `SW · Crear grupo` (`motor/crear-grupo.js`, 15 ✓; reloj y formulario; solo `solo_grupos` del equipo mientras `todos = false`), E15-00 con `grupos_motor` (ya no hay que pegar el JID a mano) y paso apagado en `SW · Reloj`. Lo no visto de Evolution queda marcado `[Por verificar grp.V1–V4]` en un solo lugar (`evolutionGrupos`).
- **Aceptación sola (ola.D8 = acep.M1–M4).** `persona.js` v0.2 (12 ✓) y el relay aceptan `grupo = g_…` con `pid`; backend 2.12.0 (repo) da solo a quien organiza en `reclutando`; `SW · Aceptación` v0.2 con `textos = acep` y `enviar_solo = false`: si no sale, avisa a una persona como hoy.
- **`/evento` y `/asistencia` por una persona (ola.D6).** W3 avisa a quien atiende al terminar `/confirmado`, con la encuesta de la consola.
- **`/horario` sin acuerdo (ola.D5, aprobado el 29/11).** `motor/horario.js` (16 ✓): lee las franjas de cada persona en `view=motor`; si no coinciden, W3 manda la encuesta de la consola con las horas de la franja del plan (mañana 9 a. m., tarde 4 y 5 p. m., noche 8 y 9 p. m.; si no alcanzan dos, suma las de otras franjas del parche; si todos coinciden en otra franja, esa). Gana la más votada; empate, la más cercana a la hora del plan. 2 h sin votos: recordatorio con conteo (texto nuevo, por confirmar); 2 h más: una persona. `cierre.js` 17 ✓; sin `view=motor`, igual que antes. Columna nueva `e15_planes.t_recordatorio_horario`.
- **Contexto temporal: señales sin texto (decidido el 29/11, opción A con las 5 recomendaciones).** `motor/senales.js` (banco de 57 frases ficticias de Cali, 68 ✓): extrae hechos del plan (día, franja, hora, opción, postura) de lo que entrada.js no entendió, con negación, «yo tampoco» y «me da igual»; lo sensible no deja señal; la última manda por persona y tema; vence a las 24 h o al cerrar la votación. E15-00: rama apagada (`senales = false`) que guarda en `e15_senales` (tabla nueva, sin texto) y, si dejó señal, registra sin escalar; si no, el aviso lleva el resumen en conteos. W3 las lee para `/horario` (`horario.js` v0.2, 19 ✓) y las borra al cerrar el plan; `SW · Pausa del grupo` borra las vencidas en cada vuelta del reloj. Falta la frase del aviso v3 con Néstor.
- Pruebas sin red: relay de salida 58 ✓, filtro 15 ✓, cruce 42 ✓, pid ✓, `construir-todo.py --revisar` ✓ (dos corridas iguales), `qa/revisar-flujos.py` sin bloqueos en los flujos tocados.

## 29 nov 2026 · Resto del motor importado a n8n: bloque A publicado, bloque B apagado (Gemini por MCP, n = 0)

- Con [`IMPORTAR-resto.md`](IMPORTAR-resto.md), en orden. **Nuevos:** `SW · Intérprete` (`NGFbCajTipiaL6XK`, publicado; `interprete = false` en E15-00), `SW · Pulso de quien atiende` (`NVLmVp3JleHVSHKS`, publicado; su URL en `W5.pulso_form_url`), `SW · Enviar a una persona` (`olEmz0RQ8VyO1u5F`), `SW · Aceptación` (`52jTxhSNeqeMt8RY`) y `P3 · Banco del Intérprete` (`1v2EmzKVenwWbFh5`), estos tres en borrador; «Available in MCP» apagado en los cinco.
- **Actualizados y publicados:** `SW · Redactar`, `SW · Avisar revisor`, `SW · Escalamientos`, `SW · Cruce de agendas`, `SW · Parada E1.5`, E15-00 y W1 (`crear_plan_motor = false`); `SW · Enviar` con la rama del relay y la credencial «Sintonia relay salida (bearer)» (José), `salida_relay = false`. **En borrador:** W2–W5, `SW · Reloj` (`aceptacion = false`) y el banco `prueba.P2`.
- Tablas `e15_pulso` (`Ojih8hy6NdRig9qc`) y `e15_aceptacion` (`8x66tsS4B8VAYeT7`) nuevas; 6 columnas de texto en `e15_planes`. sha de los nodos Code igual al repo en los flujos importados; ejecuciones 2859, 2860, 2861, 2863, 2865, 2866 y 2867 `success` con datos de prueba. Falta: correr `prueba.P3` en el editor, B3 del relay (pendiente 38) y el paso 4 (`tramo.T3`). Tabla por flujo con versiones: traspaso `2026-11-29-motor-e15-importar-resto` (local, `.gemini/traspasos/`).

## 29 nov 2026 · Resto del motor construido en el repo: bloques A y B, todo inactivo (Claude, repo, n = 0)

- **Sin escribir en n8n.** Lo importa Gemini con [`IMPORTAR-resto.md`](IMPORTAR-resto.md) (orden, ids, credenciales, tablas, prueba y vuelta atrás). Cobertura por código y por tipo de mensaje: [`COBERTURA.md`](COBERTURA.md). Backend 2.11.0 desplegado el 29/11 (José) y fusionado a `main`: el bloque B ya se importa apagado.
- **resto.A1** · [`motor/instancia.py`](motor/instancia.py): los generadores conservan los ids de tablas, flujos y credenciales y la sangría del repo. Regenerar sin cambios de lógica dejó 11 JSON iguales byte a byte y 7 con diferencias explicadas (credenciales e ids que el export de n8n no trae). [`qa/comparar-flujos.py`](qa/comparar-flujos.py) y [`motor/construir-todo.py`](motor/construir-todo.py) (`--revisar`: dos corridas dan lo mismo).
- **resto.A2** · ruta de los formularios v2.2 en `options.path` (escalamientos, cruce de agendas, W1 y W3); `qa/revisar-flujos.py` lo bloquea.
- **resto.A3** · `motor/redactar.js` v0.6 (60 ✓): guarda de d4.4, `/confirmado`, `/hoy`, `/salida` y `/opcion_n` siempre con la plantilla de E1, sin Config que lo cambie. Banco prueba.P2 con 6 tipos.
- **resto.A4** · `motor/parada.js` v0.3 (45 ✓): Config de d3 aprobada por Néstor (0,40, mayor que, global, por etapa acumulado, cuadre de votos, dudosos sin formulario no cuentan); `minimo_acciones` y `grupos_contados` vacíos; con `d3 = nestor_29_11`, un valor distinto no calcula y avisa.
- **resto.A5** · E15-00 ya traía `entrada.js` v0.8 y W2–W5 `link()` sin `URL`: sin regenerar.
- **resto.A6** · `motor/w1.js` v0.2 (23 ✓): n8n.N7 (plan + ronda), restricciones de la ronda 2 a `proponer_ia` (pendiente 48), n8n.N23 relojes cortos (Config + modo prueba en view=motor); `motor/continuidad.js` v0.2 y W3 los aplican.
- **resto.A7** · `motor/pulso.js` v0.1 (11 ✓) y `SW · Pulso de quien atiende` (nuevo): d6 en W5, «Mago in» por plan y NASA-TLX sin SUS (n8n.N19). `motor/registro.js` v0.2.
- **resto.A8** · `motor/interprete.js` v0.1 (40 mensajes ficticios ✓), `SW · Intérprete` y `prueba.P3 · Banco del Intérprete` (nuevos); E15-00 lo llama detrás de `interprete = false`. No había rama de Gemini con casos de prueba.P3.
- **resto.B1** · `motor/persona.js` v0.1 (10 ✓) y `SW · Enviar a una persona` (nuevo); relay de salida v0.2 (46 ✓: a una persona por `pid`, número y nombre de pila los pone el relay) y `relay/firma.js` v0.2 (firma el `pid`).
- **resto.B2** · W5 manda los enlaces personales de `/retro` detrás de `retro_al_grupo = false` (n8n.N18).
- **resto.B3** · `motor/aceptacion.js` v0.1 (12 ✓) y `SW · Aceptación` (nuevo), en `SW · Reloj` con `aceptacion = false`: avisa a una persona con el texto listo.
- **resto.B4** · W1 crea el plan por el motor (`crear_plan_motor = false`, pendiente 49, n8n.N12).
- **resto.B5** · `SW · Enviar` firma y manda a `/out` detrás de `salida_relay = false`.
- Pruebas: todas las `prueba-*.js` ✓, `qa/simular-*.js` ✓ (simular-continuidad arreglado para nodos por ítem), relay ✓, `revisar-flujos.py` sin «Bloquea».

sha-256 de cada nodo Code que cambió o es nuevo (frente a `004cc56`):

- `p2-banco-redactar.json` (prueba.P2 · Banco de SW · Redactar):
  - «Casos del Redactor» (cambió): `9a159dd1c8a5577619a157b9fbe21571b454cf0fceb9249a11c4e301da90a77e`
  - «Resumen del Redactor» (cambió): `4ced47a2db4f51c28d7ac2fad7adb734f0799aba50a2ca52a3adc9c763ff3dd2`
  - «Casos del Revisor» (cambió): `c2fa324733046c08a56306486fb90d1bd91724df26163ca4b6ab4b76c8e2787c`
  - «Resumen del Revisor» (cambió): `5b6212f98119ff463ef9f09116ab0dc2bea5972954c68f6d3c06065c9fc4081f`
- `p3-banco-interprete.json` (prueba.P3 · Banco del Intérprete, flujo nuevo):
  - «Casos» (nuevo): `f673a499f6386c36bcee88ba50150ea3b5153c49c3307802780e2ab1ad19c0f3`
  - «Resumen» (nuevo): `8d19853d2af9dfabcf66e78d1d86730f3d777da24bb5316a28714a5f0ac83316`
- `sw-aceptacion.json` (SW · Aceptación, flujo nuevo):
  - «Decidir (aceptacion.js)» (nuevo): `918375edbbc6c22342c53c821633beaa2d5f93df1df05b7278682ea2ca45a83f`
- `sw-avisar-revisor.json` (SW · Avisar revisor):
  - «Abrir escalamiento (registro.js)» (cambió): `5e22f29ca8505c6c7b5a4f11ad2a78c87afe5fd7dc02faf9448813f6f6aa85ab`
- `sw-enviar-mensaje.json` (SW · Enviar mensaje):
  - «Firmar (firma.js)» (nuevo): `31ca38adcdf00c766a7607c343be231b84570e1248b5c5056a08761f9b24a781`
- `sw-enviar-persona.json` (SW · Enviar a una persona, flujo nuevo):
  - «Preparar (persona.js)» (nuevo): `c884fe8ef464dab8af4f1fda7a7435e624fb6ff30e0cbeb03973f05d8d4bf1f0`
  - «Leer respuesta» (nuevo): `44af8516f2f5d488461da3e9d2b337575afb156b1d2ed9b1c26dd7131340302c`
  - «Resultado» (nuevo): `18da2d68da67695e4aa9d51a8251865d34eb5d91454a136536264d709b6f0fb1`
- `sw-escalamientos.json` (SW · Escalamientos):
  - «Pedido (registro.js)» (cambió): `de53b15af6b28ea08cb1ebd928f961c372c7c2d092f6e31e696a9e0c9a3c2073`
  - «Cerrar (registro.js)» (cambió): `0c02f0f3acce98da619be362b613c2b4db958bf06a1693ae0b0d14ec55678092`
- `sw-interprete.json` (SW · Intérprete, flujo nuevo):
  - «Preparar (interprete.js)» (nuevo): `f206d189c34a570925be01da3bfc01d54ca04dac86702a7a81295d9a5f38e306`
  - «Leer (interprete.js)» (nuevo): `b7e3ab7800ba6a96880e114b3917b06a739ea66deb937d57a399737ca1f9181b`
  - «Resultado» (nuevo): `80afbd76fccc49519cbbccac51915255e96a37e47da5f0a6b6be1efee4e00469`
- `sw-parada.json` (SW · Parada E1.5):
  - «Calcular (parada.js)» (cambió): `6f389ef46a65131d1acb0a73c1ea70bd074f0309a96f031df668e5045314ebc8`
- `sw-pulso.json` (SW · Pulso de quien atiende, flujo nuevo):
  - «Leer (pulso.js)» (nuevo): `ae244ac5aafa84aec2b35bd915b12f9c1a5f48e90b3ebd3d14788fe8365ff876`
- `sw-redactar.json` (SW · Redactar):
  - «Preparar» (cambió): `6aeb7cf073be73fa928fec6248141326e9dd6847866f35eb26b8bec42f89b744`
  - «Guardas» (cambió): `75315b72e5dbaffd26c6cb4f9128229378294474c7dcc947b6bf5910a20d9090`
  - «Leer Revisor» (cambió): `f91260341df109a1a9b065a6b5b00b4d8fb5bfc66b6b09b2c13b8f8b9d7ce750`
  - «Cerrar» (cambió): `2beae863e98c672da5494be5e28b27a6928075f3aa867a1500e3ae79cafa63bd`
- `w1-plan-creado-opciones.json` (W1 · Plan creado → opciones):
  - «Normalizar entrada» (cambió): `f4e9de4d1191ac6f6bf4c4e240297e67cfa002ca32304ee2417aea642b7175a0`
  - «Pedir plan (w1.js)» (nuevo): `3ca0f75edeffc52251be34500c216d397ecc267554cb75960034c860bf03eda3`
  - «Plan del motor (w1.js)» (nuevo): `c77805bdf3e90745f29f47a0a535d99aa560d7fc3168c35c1cffbc16e071b639`
  - «Entrada lista» (nuevo): `b1c8a3fb6b54bac3ded9eacf8de47946e0ca8eff24e43a4c8917a4cdc424e938`
  - «¿Ya publicado? (w1.js)» (nuevo): `23da6f27a60b0626f071a4a6869e69393433892cebf2b5ae049e067cd33892c1`
  - «Relojes y restricciones (w1.js)» (nuevo): `39c3b8103da407b424be31171dca51d663637aa3f89d2602aececae39e0c7b81`
  - «Armar mensajes» (cambió): `b8bbdd64f83d9ee8bec465403f759bf0f2b52c51c2dd2c87f4c847e7d694ebab`
- `w2-recordatorio-de-voto.json` (W2 · Recordatorio de voto):
  - «Decidir» (cambió): `0c86859775d9e876cbee2fae2f33a591828d2f3165969257050dbb34be4405e3`
- `w3-cierre-y-salida.json` (W3 · Cierre y salida):
  - «Decidir ronda» (cambió): `28150d4f1c0c947f5094ea2af378fa67fd58483fd28d703d78f402e17cb580bf`
- `w4-dia-del-plan.json` (W4 · Día del plan):
  - «Decidir» (cambió): `9d1fd1ca5dd22d498f04692502e09391d1d1927558062d12ac08a571e3afbafb`
- `w5-en-casa-y-pulso.json` (W5 · En casa y pulso):
  - «Decidir» (cambió): `2699305268908ffcfa04b6dda0475b2c722a4e4a69f3059bba28542278b9f51d`
  - «Pulso de quien atendió (pulso.js)» (nuevo): `d9bce866cd37f3445f6b6615f62dbe87f291b2505ed2880f0d5f5399246c675c`
  - «Enlaces personales (continuidad.js)» (nuevo): `66d76fc8ddd56de702bc88ebec765b9b1586af077710fbd925221c781d560007`
  - «¿Faltó alguno?» (nuevo): `369c8dfafc1dbbb339737cc26208e0b9dc4cc68b0c6184605a0ce8ba342a0b8d`
- `E15-00-entrada.json` (E15-00 · Entrada (modo prueba)):
  - «Código del grupo» (cambió): `b4f78efe3cf142b6846e65d6bab481413eb7af2ca59530860143162c0eb588f4`
  - «Texto para el Intérprete» (nuevo): `d0abc7023f7e193dbb18203b01ec924e098486d4d7869fe106acecaeb5815e39`
  - «Entrada final» (nuevo): `7d6e585c6477b0741e6f2d3893c1aaa477c53cf206f9d217499fa62c0d15e0fc`

## 29 nov 2026 · W0 con la bienvenida de la opción A de ética (Claude por el navegador; n = 0)

- `W0 · Ingreso` (`Mzl5uLOb1wDqcijQ`): el nodo «Textos» dice «En este piloto mis mensajes los escribe una IA y otra los revisa» (opción A del aviso v3 §3, José, 29/11). Borrador guardado por la API interna del editor, con el texto anterior verificado igual al repo, y publicado desde el editor como «claude · bienvenida etica A» (versión `b740d385`, activa). Igual a `n8n/flujos/w0-ingreso.json`. Sin enviar al grupo: se ve salir con el primer grupo nuevo (pendiente 44).
- Una sola bienvenida para pruebas y grupos reales: la versión sin la frase no puede llegar a un grupo real.

## 29 nov 2026 · Paso 3 de la activación: W1 publicado, guion §6 y CV1 parcial (Claude por el navegador, con José y Kathe; verificación técnica, n = 1)

- W1 (`I79tvrKvhyZr8rbo`) revisado (4 nodos Code iguales al repo; «Armar mensajes» igual sin comentarios) y publicado como «claude · paso3»; n8n pidió publicar antes `SW · Redactar` (`x0K2uJGrLhbwKSlm`, borrador de Gemini con Flash, sin la v0.5; dec. José), que W1 no llama con `redactar = false`. El 1.er envío falló en «Armar mensajes»: **el sandbox de Code no trae `URL`** (`link()` de `snippets/plantilla.js`). Arreglado sin `URL` ni `URLSearchParams` (5 de 5 enlaces iguales a la consola; `snippets/prueba.js` 753 ✓) en el repo para W1–W5 y en n8n solo en W1 («claude · paso3b»). W2–W5 van con el paso 4.
- `PRUEBA-E2E.md` §6 en el grupo del equipo con el plan de prueba `pl_bb2077709d`: W1.1 (6 mensajes en orden), W1.3–W1.5, EV.1, EV.2, EV.4 y EV.5 ✓; W1.2 por confirmar; EV.3 no corrido (E15-00 no guarda ejecuciones). `backend_eventos` quedó en `false`. CV1 parcial (solo Kathe vota): `hora` = la del voto, cuadre 0 de 5 malos; dos filas con 1 s de diferencia llegaron al revés y el voto final de WhatsApp coincide con el orden por `hora`, no con el último conteo de Evolution → `motor/entrada.js` v0.8 toma `senderTimestampMs` (77 ✓), sin importar. Sin pausa, los 5 cambios de voto llegaron (pendiente 58).
- Ojo: los generadores (`construir-w1.py`, `construir-w3.py`, `construir-continuidad.py`) ya no reproducen los JSON del repo (pierden credenciales y `dataTableId`): el arreglo se aplicó solo sobre el código. El grupo quedó en pausa (`propio`, 9:42) y las filas de esta prueba siguen en las tablas (planes 1, acciones 6–11, escalamientos 81–83, entrada 80–92).

## 29 nov 2026 · Relay fase A: filtro v0.3 y salida v0.1 instalados y apagados (Claude por la terminal de hPanel, con José; verificación técnica, n = 1)

- `/root/sintonia-relay/` con la estructura de `relay/` (commit `1db5c49`, los 4 sha iguales al repo). `sintonia-filtro` recreado a las 8:32 con v0.3 sin `SECRETO` ni `pid` («R1: no · pid: no»; webhook sin cambios). `sintonia-salida` nuevo con `PAUSA=1`, cola en un volumen propio y tres claves nuevas solo en el servidor; nadie la llama todavía.
- Pruebas: un mensaje real del grupo del equipo pasó (`reenviado` 8:50:47) y dejó la fila 79 de `e15_entrada` (`escalar`, por la pausa del grupo). Salida: `/salud` 200, sin token 401, con token y sin firma **503 `pausado`** (la pausa va antes que la firma; el 422 se repite en B3), `/metricas` 401 y 200, cola vacía. Desde el cambio, 3 reenvíos del grupo en 56 min; Insights no da el desglose por hora en este plan, así que la hora anterior no se pudo contar.
- Vuelta atrás: `/root/sintonia-filtro.v0.1/volver.sh` (filtro v0.1) y `docker rm -f sintonia-salida`, probadas en seco. Evolution sigue publicado en un puerto del VPS (fase B4).

## 29 nov 2026 · Paso 2 de la activación: pausa del grupo encendida y PZ1–PZ8 (Claude por el navegador, con José; verificación técnica, n = 1)

- E15-00 (`jDyM8QcWPX5pc4Uv`): borrador v0.7 de Gemini revisado (sha de los 3 nodos Code igual al repo, 27 nodos y 25 conexiones iguales, «Pausar» → `SW · Pausa del grupo`) y publicado como «claude · paso2» con `pausa_grupo = true`; luego «claude · paso2c». `SW · Enviar` (`tI8cHPMw88jpu5XY`) con `pausa_por_grupo = true` («claude · paso2», «paso2b», «paso2c»). Su «¿Grupo pausado? (pausa.js)» tiene otro sha porque Gemini quitó los comentarios; el código es el mismo.
- En n8n faltaban `onError`/`alwaysOutputData` del repo en 13 nodos (10 de `SW · Enviar`, los dos «Pausar» de E15-00 y «Leer pausa del grupo»). Sin el de «Leer pausa del grupo», un grupo sin fila en `e15_grupos` no recibía nada ni avisaba. Llevados al repo y publicados.
- Pruebas en el grupo del equipo: PZ4 (el motor no pausa con su texto ni con su encuesta; un texto a mano desde el teléfono de Sintonía pausa con `propio`), PZ1 y PZ6 (frenados, `/en_casa` urgente), PZ7 (reanudar a mano, 19 min, nada se reenvía), PZ3 (HUMANO pausa en 5 s), PZ2 (simulado con `pausa.js`, sin red) y PZ8 ✓. **PZ5 ✗**: 2 de 2 cambios de voto con pausa no llegaron (pendiente 58). Flujo de apoyo «Prueba · PZ (Claude, archivar)» archivado; la corrida manual 2706 dejó un aviso `sin_grupo`.

## 29 nov 2026 · Paso 1 de la activación: hojas publicadas y ES2 (Claude por el navegador, n = 0)

- `parada.js` v0.2 importado en «Calcular» de `SW · Parada E1.5` (sha `7560b3c9…` igual al repo). Publicados como «claude · paso1»: `SW · Cruce de agendas`, `SW · Pausa del grupo`, `SW · Escalamientos` y `SW · Parada E1.5`; sha de los nodos Code igual al repo en los cuatro. Credencial Basic Auth «Sintonia formulario pausa (basic)» (José) enlazada en los dos formularios.
- n8n no publica un flujo cuyos subflujos no están publicados (confirma el «[Por verificar]» de §5.1). ES2 ✓: la fila de prueba quedó con causa, minutos y minutos de reloj, con `esc_id` desde la URL; la fila se borró.
- El formulario v2.2 lee la ruta en `options.path`; los JSON del repo la traen arriba (`sw-escalamientos`, `sw-cruce-agendas`, W1 y W3) y n8n la ignora, así que `form_url` daba 404. Corregido en n8n para escalamientos; falta en el repo. Uso: 1.827 ejecuciones de producción en Insights (29/11), plan de 2.500 al mes.
## 29 nov 2026 · Cuadre de votos en la parada, cupo revisado y orden de activación (Claude, repo, n = 0)

- [`motor/parada.js`](motor/parada.js) v0.2 (31 ✓, `qa/simular-registro.js` 20 ✓; dec. equipo, 29/11): **cuadre de votos**. Los votos siguen en la base y el que no cuadra con el conteo de WhatsApp, o trae una opción que no está en la encuesta, suma error sin abrir escalamiento. `voto_sin_descifrar` entra a la base; los votos de encuestas que no mandó el motor, no. `cuadre_votos = false` lo apaga. Sin cambios en E15-00, W3 ni las tablas.
- `flujos/sw-parada.json`: solo el bloque de `parada.js` del nodo «Calcular» (sha-256 `7560b3c9a33092597938d6fa2a2db36b152f2e94350ad045778dd14c09069e97`). En n8n sigue la v0.1: falta importarla (paso 1 de [`PARADA-y-RELOJ.md`](PARADA-y-RELOJ.md) §5.1).
- `PARADA-y-RELOJ.md` v0.2: cupo revisado (los subflujos no suman según la documentación de n8n; RL2 pasa; faltaban el eco del motor, los votos y los formularios), `reloj.R2` (el reloj solo con un plan en curso), `reloj.R3` (el eco no se filtra hasta la migración del número), orden de activación §5.1, prueba CV1 y el mínimo de acciones como decisión del equipo después de las pruebas. `PAUSA-grupo.md` §7.1: quitado el reloj propio de la pausa (720 al mes), superado por `reloj.R1`.
## 29 nov 2026 · Reloj, parada, pausa y escalamientos importados a n8n (Gemini por MCP, traspaso 2026-11-29-motor-reloj-parada, n = 0)

- Actualizados en su mismo id, inactivos: W1–W5; publicados `SW · Avisar revisor` (con `form_url`) y `SW · Enviar` (con `pausa_por_grupo = false`). Nuevos e inactivos: `SW · Pausa del grupo` (`fDYCfXljdEA1lAgh`), `SW · Escalamientos` (`2HNROghujNp5NJe0`), `SW · Parada E1.5` (`yE7txgozwpnLa8ef`, `grupos_contados` = grupo del equipo) y `SW · Reloj` (`T815zkFkOOYlHF3w`). Data Tables enlazadas por id. Corregido el bucle que multiplicaba ítems en W2, W4 y W5 (`executeOnce` y `runOnceForEachItem`; `motor/construir-continuidad.py`).
- Pruebas manuales con datos ficticios: RL1 (`2678`), RL2 (W3 como subflujo `integrated`, `2681`), ES1, PA1 (`2691`: 3 de 6 = 50 %, pausó el grupo del equipo), PA2 (`2699`, idempotente) y OP1 (`2704`). Quedaron filas de prueba en las tablas y el grupo del equipo en pausa (paso 0 de [`PARADA-y-RELOJ.md`](PARADA-y-RELOJ.md) §5.1).
- Falta: la credencial Basic Auth en `SW · Pausa del grupo` y `SW · Escalamientos`, el campo oculto `esc_id`, publicar Escalamientos y ES2. E15-00 v0.7 no se importó (paso 2 de §5.1). En el repo, los JSON exportados vienen sin las referencias a credenciales (9 avisos «Validez» de `qa/revisar-flujos.py`): en n8n siguen enlazadas; al reimportar del repo hay que enlazarlas de nuevo.

## 28 nov 2026 (noche, 23:11) · s1-c aplicado en el conector (Claude por el navegador, con José; verificación técnica, n = 1)

- Evolution pasa a `sintonia/evolution-api:2.3.8-s1` (CVE-2026-48063, [`conector/README.md`](conector/README.md)). En el Docker Manager de hPanel, proyecto `evolution-api-iyhs`: solo la línea `image:` del servicio `api` y `pull_policy: never` (la imagen solo existe en el VPS). Vuelta atrás: `evoapicloud/evolution-api:latest` (puede bajar una versión más nueva que la 2.3.8). El Deploy reinició también Postgres y Redis; volúmenes intactos.
- Instancia `sintonia-prueba` reconectada sola, sin QR. «Sync Full History» apagado. Webhook sin cambios (`sintonia-filtro`, v0.1); el filtro sigue en la red `evolution-api-iyhs_default` y descartando lo que no es del grupo.
- Pruebas del README §3 en el grupo del equipo: (1) mensaje del grupo llega por el filtro ✓; (2) voto descifrado ✓, pero con el flujo de prueba de encuesta, no con el motor (falta ver la fila en `e15_encuestas` cuando Gemini suelte n8n); (3) `requestPlaceholder` y `onDemandHistSync` llegan como texto, sin «placeholder resync» ni «on-demand sync» ✓; (4) 0 errores de 23:11 a 23:28 ✓.
- Falta: fijar la retención de mensajes (§3.6 de `PROTOCOLO-migracion-numero.md`) y s1-a cuando salga.

## 28 nov 2026 (noche) · Reloj único, registro, parada al 40 % y /opcion_n con d4 = B (Claude, repo, n = 0)

- Decidido (equipo, 28/11, noche): un reloj cada 30 min, la parada pausa y avisa, `/opcion_n` sale sola sin el «por qué» (d4 = B, cambia la propuesta del equipo) y formulario al cerrar cada escalamiento. Detalle e importación: [`PARADA-y-RELOJ.md`](PARADA-y-RELOJ.md).
- `SW · Reloj` nuevo ([`motor/construir-reloj.py`](motor/construir-reloj.py)): W2 → W3 una vez por plan votando, sin esperar → W4 → W5 → pausa (`accion = reloj`) → parada. W2–W5 y `SW · Pausa del grupo` sin reloj propio. ≈ 1.440 ejecuciones al mes si queda prendido todo el mes (antes ≈ 12.200).
- [`motor/registro.js`](motor/registro.js) v0.1 (40 ✓) y [`motor/parada.js`](motor/parada.js) v0.1 (18 ✓); [`motor/construir-registro.py`](motor/construir-registro.py): `SW · Enviar` deja una fila en `e15_acciones` por resultado, `SW · Avisar revisor` abre un escalamiento por aviso (con su código y el enlace del formulario), `SW · Escalamientos` (formulario) y `SW · Parada E1.5` nuevos. `pausa.js` acepta el motivo `parada` (34 ✓).
- [`motor/opciones.js`](motor/opciones.js) v0.2 (52 ✓) y W1 con `opcion_n = inventario`: `/opcion_n` sin el «por qué», con el precio de `costo_aprox` y sin Redactor. Diferencia de texto frente a E1: se declara.
- `revisar-flujos.py`: 0 bloqueos; `qa/simular-registro.js` 20 ✓. Todo inactivo y sin importar.

## 29 nov 2026 · W2, W4 y W5 v2 (Claude, repo, n = 0)

- [`motor/continuidad.js`](motor/continuidad.js) v0.1 sobre los snippets y `cierre.js`: W2 `/recordatorio` a los 120 min de publicar si faltan votos (cuenta la encuesta nativa como W3); W4 `/hoy` a las 9:00 con el plazo cumplido (n8n.N13) y si cabe antes de `/salida`, `/checkpoint` como encuesta a la hora, `/todos` cuando «Ya llegué» alcanza a n_invitados − «No voy a poder», aviso a una persona a los 30 min si faltan (`/no_llega` va por una persona, d4); W5 `/en_casa` como encuesta 3 h después o a las 10:00 del día siguiente si el encuentro es desde las 8:00 p. m. (N5), `/retro` a una persona mientras no haya enlaces personales (`retro_al_grupo = false`, n8n.N18) y aviso a las 2 h si faltan «Ya en casa». `prueba-continuidad.js` 38 ✓.
- [`motor/construir-continuidad.py`](motor/construir-continuidad.py) genera `flujos/w2-…`, `w4-…` y `w5-….json` con los mismos id: un plan por vuelta («Uno por plan»), la marca en `e15_planes` **antes** de enviar (si falla, no sale nada), Redactor opcional (`redactar = false`). `revisar-flujos.py`: 0 bloqueos y 0 de validez en los tres (antes, W2–W5 traían textos propios y no los de la consola). `qa/simular-continuidad.js` 7 ✓ sobre los nodos Code generados.
- Para importar: columnas nuevas en `e15_planes` (`hoy_enviado`, `llegaron_enviado`, `aviso_casa_enviado`, `w4_fin`), elegir `e15_encuestas` y `e15_entrada`. Límites: los «LLEGUÉ» y «ya en casa» escritos no cuentan (la fila de `e15_entrada` no trae grupo ni seudónimo); si alguien escribe en vez de votar, el motor avisa a una persona (lado seguro). La llegada que mide E1.5 sale de la encuesta, no de la hoja `eventos` del backend como en E1: se dice al comparar. Con el reloj cada 15 min, W2–W5 suman ≈ 11.500 ejecuciones al mes frente a 2.500 del plan.

## 29 nov 2026 · Banco con Flash y cruce de agendas en W1 (Gemini por MCP, traspaso 2026-11-29-motor-banco-flash, n = 0)

- En n8n, borradores guardados e inactivos: `SW · Redactar` y `P2 · Banco` con `modelo_revisor = gemini-3.8-flash`; `SW · Cruce de agendas` con `agenda.js` v0.2 (sha igual al repo) y umbrales d7; W1 conectado al cruce antes de `proponer_ia`; `unit: seconds` en «Pausa corta» de W1 y W3.
- Ejecución `2235` del banco (12 tipos menos `/confirmado`, 240 casos + 18 del Revisor) lanzada a la 1:52 UTC; al cierre de Gemini iban ≈ 44 de 240. Resultado: `[Dato pendiente: ejecución 2235]`.
- En W1 de n8n falta `incluir_dia` en «Armar mensajes» (está en el JSON del repo). `sw-redactar.json` del repo ya trae `redactar.js` v0.4 con Flash en los dos agentes: no cambia.

## 28 nov 2026 (noche) · /confirmado en una llamada y pausa del grupo (Claude, repo, n = 0)

- `redactar.js` v0.4: `/confirmado` = una llamada al Redactor (`textos`) y un Revisor (`parte`); todo o nada, 3 filas, ms en la primera. Config con Flash en los dos. 49 de 49 ✓, `qa/simular-redactar.js` ✓.
- Pausa del grupo (`PAUSA-grupo.md` v0.2): `motor/pausa.js` (33 ✓), `entrada.js` v0.7 (72 ✓), E15-00 y `SW · Enviar` con interruptor apagado, `SW · Pausa del grupo` nuevo (`motor/construir-pausa.py`, `qa/simular-pausa.js` 8 ✓).
- Sin importar a n8n (lo tenía Gemini). Pasos para encender: `PAUSA-grupo.md` §7.1.

## 28 nov 2026 (noche) · Modelo único y pausa decididos (equipo)

- Redactor y Revisor en `gemini-3.8-flash`, sin control con Pro; el banco corre con Flash (Gemini, `2026-11-29-motor-banco-flash`). `pausa.P1–P3` = (a): falta construirla.

## 28 nov 2026 (noche) · ag.F1 aplicado (Gemini por MCP, traspaso 2026-11-29-motor-agf1, n = 0)

- Publicado en n8n, inactivo: `SW · Redactar` (`redactar.js` v0.3; los 6 nodos Code tienen el mismo sha que el repo). `P2 · Banco` en n8n usa un generador compacto en «Casos del Redactor» y «Resumen del Redactor» (sha distinto del repo; manda el repo).
- Banco parcial: el Revisor agotó las 250 peticiones al día de `gemini-3.1-pro-preview` (error 429). `/confirmado` en tres llamadas: 35,7–59,1 s (n = 5; el p95 reportado, 59,6 s, supera el máximo: por verificar). Decidido: una llamada con tres textos.
- En el editor (José): W3 sin las tablas `e15_encuestas` y `e15_entrada` enlazadas, «Pausa corta» de W1 sin unidad, MCP visible en 19 de 20 flujos. Ping de Evolution apagado.

## 28 nov 2026 (noche) · PLAN-grupos v0.2: creación automática de grupos (diseño, n = 0)

- `PLAN-grupos.md`: B decidida (el motor crea el grupo y agrega al parche; respaldo con `invitaTxt` por privado), `grp.G2–G4` decididos. Hallazgo: `grupos_permitidos` y `GRUPOS` se llenan hoy a mano. Sin construir: `grp.V1–V4` y backend del pendiente 37.

## 28 nov 2026 (noche) · d7 en agenda.js v0.2, relay.D1–D2 y pausa por grupo (repo, n = 0)

- `agenda.js` v0.2 con los umbrales d7 (24 h medidas a la primera hora de la franja, piso de 2, plazo de 24 h redondeado a la hora) y `sw-cruce-agendas.json` regenerado; en n8n sigue la v0.1 hasta importar.
- relay.D1: `relay/pid.mjs`, `filtro.mjs` v0.2, `entrada.js` v0.6 (`relay_pid`, apagado) y `evento-backend.js` v0.2; `E15-00-entrada.json` regenerado. relay.D2: `relay/firma.js`. Nada desplegado ni importado (n8n en uso por Gemini).
- `PAUSA-grupo.md` v0.1: especificación de `e15_grupos.pausa` con decisiones `pausa.P1–P3` abiertas.

## 28 nov 2026 (noche) · W3 y SW · Cruce de agendas en n8n, inactivos (Gemini por MCP)

- `W3 · Cierre y salida` actualizado en su lugar (mismo id; versión anterior guardada en el historial) y `SW · Cruce de agendas` creado. Los dos quedan inactivos y sin probar (n = 0).
- sha-256 de los nodos Code igual al repo (5 de 5 en W3, 5 de 5 en el cruce). Credencial del backend enlazada en `cerrar_plan` y `reabrir_opciones`; subflujos `SW · Enviar`, `SW · Avisar revisor` y `SW · Redactar` verificados.
- Por MCP, `publish_workflow` activa el flujo y no nombra la versión: el cruce quedó activo un momento y se apagó; W3 quedó como borrador guardado. Faltan en el editor: confirmar las tablas `e15_encuestas` y `e15_entrada` en W3 y apagar «Available in MCP» en los dos si no deben quedar expuestos.

## 28 nov 2026 (noche) · SW · Cruce de agendas v0.1 (sin publicar)

- [`motor/agenda.js`](motor/agenda.js) v0.1: siete puertas cuando las agendas no coinciden (datos, tamaño, anticipación, nivel 0 todos, nivel 1 todos menos uno con quien organiza y piso de 3, nivel 2 una ronda extra, nivel 3 a una persona). Fechas siempre en encuesta nativa; código fijo, sin Gemini; hora de Bogotá sin depender del servidor. Protocolo: [`docs/protocolo-cruce-agendas.md`](../docs/protocolo-cruce-agendas.md).
- [`flujos/sw-cruce-agendas.json`](flujos/sw-cruce-agendas.json) (17 nodos), generado por `motor/construir-agenda.py`. `enviar_solo` = false: nada sale solo. `revisar-flujos.py`: 0 bloqueos.
- Pruebas: `node n8n/motor/prueba-agenda.js` ✓ (datos ficticios, n = 0, verificación técnica).
- Para Gemini: importar y publicar inactivo; conectar a W1 queda pendiente. Visto de paso: la «Pausa corta» de W1 no declara unidad (`unit`); revisar que sean segundos.

## 28 nov 2026 (noche) · Banco de 260 casos: resultado (n = 0, verificación técnica)

Ejecución 1855 de «P2 · Banco de SW · Redactar» (15:41–16:57, 1 h 16 min), `max_ms` 30 s, Redactor `gemini-3.8-flash`, Revisor `gemini-3.1-pro-preview`. Bloques ficticios.

- **La clave de Gemini se quedó sin cuota** («You exceeded your current quota») y hubo cortes de conexión hacia el final. Por eso **no valen**: la parte del Revisor directo (18 casos: los 18 con error de cuota; el 0 de 15 no es un resultado) ni los tipos `/en_casa` (17 errores), `/retro` (17) y parte de `/todos` (3).
- Tipos válidos (n = 20 cada uno), salida del Redactor / respaldo a plantilla / mediana de latencia: `/opciones` 20/0/10,9 s · `/recordatorio` 20/0/11,5 s · `/empate` 20/0/12,3 s · `/confirmado` 19/1/14,2 s (1 `fuera_de_voz`; antes, `dos_ideas` en 3 de 3) · `/hoy` 19/1/14,3 s (1 `dato_inventado`) · `/salida` 19/1/19,3 s (1 `dato_inventado`) · `/opcion_2` 16/4/14,5 s · `/opcion_3` 11/9/20,8 s · `/opcion_1` 9/11/20,5 s (9 `fuera_de_voz`) · `/ingreso` 0/20/39,9 s (11 `fuera_de_voz`, 9 por tiempo).
- Guardas: 0 errores de datos atrapados en lo que salió; los 2 `dato_inventado` los frenó el Revisor y salió la plantilla. Máximo observado: 57 s. **Ningún tipo cumple ≤ 10 s.**
- Defecto de forma que pasó guardas y Revisor: en `/opcion_1#10` salió `\n` literal en vez de salto de línea (1 en 40 muestras). Va a las guardas.
- Lectura (Pendiente): el respaldo funciona y el Revisor frena datos inventados; con 30 s, `/ingreso` y las opciones caen mucho a plantilla. Hay que repetir con cuota la parte del Revisor y los 3 tipos. Para E1.5 con personas, la clave necesita un plan con cuota suficiente.

## 28 nov 2026 (noche) · Filtro de entrada en el VPS (relay R2)

- [`relay/filtro/`](relay/filtro/README.md) v0.1: entre Evolution y n8n, solo reenvía lo que E15-00 procesaría (misma regla que `entrada.js` v0.5); descarta chats privados, otros grupos y entregado / leído. 15 casos ✓ y cruce con `prueba-entrada.js` ✓ (36 casos: nada que E15-00 procese se descarta). n = 0.
- Desplegado 16:4x en el VPS (contenedor `sintonia-filtro`) y el webhook de la instancia de prueba apunta a él; la configuración anterior está guardada para volver. Evento de prueba en el filtro ✓; falta ver pasar el primer mensaje real del grupo del equipo.
- Motivo: ≈ 1.370 avisos de Evolution en 24 h (391 de chats privados, 208 de 7 grupos, 773 de entregado / leído) con un número personal; 1.522 ejecuciones de n8n en 24 h frente a 2.500 al mes del plan.

## 28 nov 2026 (tarde) · En n8n: SW · Redactar v0.2, banco de 260 y E15-00 v0.6; s1-c sin construir

- `SW · Redactar` v0.2 importado desde el commit `5e1e990` (inactivo, flujo de errores). `max_ms` quedó en 30 000 en n8n (tope provisional; en el repo, 10 000) mientras se decide `ag.F1-a`.
- «P2 · Banco de SW · Redactar» con el banco de 260 casos (`/en_casa` incluido) y apuntado a `SW · Redactar`. Corrida completa iniciada a las 15:41 (n = 0, verificación técnica); resultados: [Dato pendiente].
- `E15-00` v0.6 publicado (16:0x): los 5 nodos de la rama «¿Evento al backend?» con el mismo sha que el repo, conexión desde «¿Se atiende?» y `backend_eventos = false` y `backend_url` en Config. La Config del grupo, la sal y la ruta del webhook no se tocaron. Versión anterior publicada: `8ef28b32`.
- s1-c (pendiente 53): `construir.sh` y el parche bajados al VPS con el mismo sha que el repo; el `docker build` se quedó sin memoria (KVM 1: 1 CPU, 4 GB, sin swap). El kernel mató Evolution, Postgres y Traefik; se reiniciaron solos y la instancia volvió a «CONNECTED TO WHATSAPP» (≈ 15:57–16:04, mensajes de esa ventana posiblemente perdidos). Se paró la construcción. Después (16:2x): swap de 4 GB permanente en el VPS (`/swapfile`, `vm.swappiness=10` hasta reiniciar) y Evolution con `oom_score_adj = -800` (se pierde si el contenedor se reinicia). `construir.sh` terminó en ✓: imagen `sintonia/evolution-api:2.3.8-s1` (`f3a5aa0f19d6`, 1,86 GB) con el arreglo de rc12 y sin los disparadores de texto. **No se cambió el contenedor**: sigue `evoapicloud/evolution-api:latest` (v2.3.8), que es la vuelta atrás. Faltan los pasos 2–5 y las pruebas con WhatsApp real del §3 de `conector/README.md`.

## 28 nov 2026 · Conector parchado (s1-c), SW · Redactar v0.2 y E15-00 → backend

- [`conector/`](conector/README.md) v0.1 (pendiente 53): `sintonia-evolution-2.3.8.patch` amplía el `patch-package` de Baileys rc.9 con el arreglo de rc12 (descarta `HISTORY_SYNC_NOTIFICATION`, `APP_STATE_SYNC_KEY_SHARE`, `LID_MIGRATION_MAPPING_SYNC` y `PEER_DATA_OPERATION_REQUEST_RESPONSE_MESSAGE` que no vienen de un dispositivo propio) y quita los disparadores de texto de `whatsapp.baileys.service.ts`. Los mensajes con `requestId` se siguen recibiendo: con el arreglo solo vienen del propio teléfono. `prueba-cve.mjs`: 5 de 5 con el parche, 1 de 5 sin él; `tsc` y `tsup` ✓; `construir.sh` verificado hasta el `docker build` (sin Docker en la sesión). n = 0.
- `flujos/sw-redactar.json`: flujo de errores (`SW · Errores del motor`); `revisar-flujos.py` sin bloqueos ni validez. Decisiones `ag.F1-a–c` en `agentes/contrato.md` §7.1.
- `E15-00-entrada.json` v0.6 con [`motor/evento-backend.js`](motor/evento-backend.js) v0.1: rama «¿Evento al backend?» → `e15_planes` del grupo → `evento` con `MOTOR_KEY` y `req_id` fijo por plan y mensaje. Apagada (`backend_eventos = false`); `pid` vacío y seudónimo en `nota` (`relay.D1`, `n8n.N22`). 15 casos ✓ y el nodo corrido con stubs de n8n. Guion en `PRUEBA-E2E.md` §6. n = 0.

## 28 nov 2026 · Seguridad del conector, Revisor con la plantilla de E1 y banco completo

- [`SEGURIDAD-conector.md`](SEGURIDAD-conector.md) v0.1 (pendiente 53): no hay versión estable de Evolution con Baileys rc12+ (la 2.3.8 y las 2.4.0-rc1/rc2 traen rc.9; solo `develop` trae rc13). Evolution atiende `requestPlaceholder` y `onDemandHistSync` escritos por cualquier persona, que es la vía de la falla. El motor no puede filtrar desde n8n (el webhook no trae `requestId`). Tres opciones (`s1-a` a `s1-c`); recomendación: parche de 2 líneas sobre 2.3.8. n = 0.
- [`motor/redactar.js`](motor/redactar.js) v0.2: el Revisor recibe `referencia_e1` (la plantilla aprobada) para no rechazar como inventado lo que ya dice E1. Prueba: 30 de 30 ✓ sin red. `flujos/sw-redactar.json` regenerado; **falta pegarlo en n8n** (sigue inactivo) y volver a correr el banco con Gemini.
- [`motor/banco-redactar.js`](motor/banco-redactar.js) v2: `/en_casa` por su versión a una persona (260 entradas, 13 tipos) y 8 errores de forma verificados contra las guardas (8 de 8 atrapados).
- `PRUEBA-E2E.md` (paso 14 de `prueba.P1`): por el código de Evolution 2.3.8, una encuesta de otra persona sí debería llegar; que no llegue nada apunta a un descarte antes del webhook. Se cierra con los registros del contenedor.

## 28 nov 2026 · Servicio de eventos con Baileys (prueba, n = 0)

- [`eventos/`](eventos/) v0.1: servicio aparte de Evolution, vinculado al número como un dispositivo más, que **solo** crea eventos de WhatsApp en grupos permitidos (`POST /evento`) y cuenta las respuestas (voy, no voy, tal vez) con seudónimo, sin nombres. Clave, lista de grupos (R2), freno de corchetes (`n8n.N3`), un evento por grupo cada 10 s (R6) y `PAUSA=1` (R7). Pruebas: [`eventos/prueba.js`](eventos/prueba.js), 17 de 17 ✓; arranque, clave y lista de grupos verificados sin WhatsApp. **Falta el envío real** con un número de repuesto (`prueba.E1`, [`eventos/README.md`](eventos/README.md)).
- Por qué: Evolution 2.3.8 no tiene ruta para enviar eventos (13 rutas de envío, ninguna de eventos) y `/confirmado` en E1.5 pide marcar en un evento que nadie crea. Baileys sí trae el envío y el descifrado de respuestas. Su función de conteo (`getAggregateResponsesInEventMessage`) lee un campo que la librería no llena, así que el conteo es propio.
- **Seguridad:** Baileys por debajo de 7.0.0-rc12 tiene una falla crítica de suplantación de mensajes (CVE-2026-48063, GHSA-qvv5-jq5g-4cgg, 20/05/2026). El servicio usa rc14. **Evolution 2.3.8 trae 7.0.0-rc.9**: el conector actual está expuesto. Pendiente: revisar si hay una versión de Evolution con rc12 o más, o aplicar la mitigación del aviso.

## 28 nov 2026 · W1 v2: opciones con los textos de la consola y encuesta nativa

- [`motor/opciones.js`](motor/opciones.js) v0.1: de la respuesta de `proponer_ia` a la secuencia de la consola 2.16.0 (`/opciones`, `/opcion_1–3`, `/dia` con 2 o más fechas, `/encuesta` nativa con `msg_opciones`), freno de corchetes (`n8n.N3`) y entrada de `SW · Redactar` solo para los textos. Prueba: [`motor/prueba-opciones.js`](motor/prueba-opciones.js), 39 casos ✓ (n = 0).
- [`motor/construir-w1.py`](motor/construir-w1.py) → [`flujos/w1-plan-creado-opciones.json`](flujos/w1-plan-creado-opciones.json): dos entradas (formulario temporal con `fechas` y «Desde el motor»), `publicar_plan` con `req_id` antes de enviar (`n8n.B5`, `n8n.N20`), un mensaje por vuelta con pausa de 3 s y parada con aviso si uno falla; `redactar` en Config (false = Ruta A); flujo de errores conectado.
- Guardado en n8n el mismo día, inactivo (versión `a012dfdd`; el código de «Armar mensajes» coincide con el repo por sha-256). Se quitaron los grupos de nodos de la versión anterior.
- [`qa/revisar-flujos.py`](qa/revisar-flujos.py): los corchetes de los snippets pasan a Info cuando el nodo frena con `SINTONIA.tieneCorchetes`. Votos: se quedan en `e15_entrada` y el backend recibe la decisión en W3, como en E1 ([`PRUEBA-E2E.md`](PRUEBA-E2E.md) §1.2).

## 28 nov 2026 · Encuesta nativa: envío y lectura de votos

- [`motor/encuesta-enviar.js`](motor/encuesta-enviar.js) v0.1: rama de encuesta de `SW · Enviar` (entrada `encuesta` = `{ q, ops, multi }`, nodo «Validar encuesta», `/message/sendPoll`, «Guardar encuesta» en `e15_encuestas`). Si llegan texto y encuesta, sale primero el texto. Se aplicó con `transformar()` a [`flujos/sw-enviar-mensaje.json`](flujos/sw-enviar-mensaje.json) y al flujo publicado (en n8n quedó en los grupos de nodos «Resolver grupo destino» y «Publicar en el grupo»). Prueba: [`motor/prueba-encuesta.js`](motor/prueba-encuesta.js).
- [`motor/entrada.js`](motor/entrada.js) v0.5: forma real de Evolution 2.3.8 (28/11): `messages.upsert` con `message.pollUpdateMessage.vote.selectedOptions` (texto de las opciones) y `data.pollUpdates` = `[{ name, voters }]`. Devuelve `opciones`, `n_opciones`, `votante` (seudónimo con `sal_votante` de Config), `conteos` y `n_votantes`; un voto en `messages.update` amarrado a una encuesta propia ya no se descarta como «propio». La encuesta que crea alguien del grupo se registra sin escalar. 65 casos ✓.
- En n8n: tabla `e15_encuestas`; columnas `encuesta_id`, `votante`, `opciones`, `conteos` y `n_votantes` en `e15_entrada`; `sal_votante` en Config de E15-00 (solo ahí); flujo «Prueba · encuesta nativa» (manual, inactivo; no se exporta porque lleva el grupo).
- [`PROTOCOLO-migracion-numero.md`](PROTOCOLO-migracion-numero.md) v0.1.

## 28 nov 2026 · Entrada v0.4: la bienvenida solo sale cuando entra el número

- [`motor/entrada.js`](motor/entrada.js): en el grupo del equipo, sacar a una persona disparó la bienvenida. Ahora un evento de participantes solo va a la bienvenida si `action` es `add` y entre quienes entran está el número de la instancia (`sender` de Evolution; busca el número en `participants` y `participantsData`). Sacar, promover, degradar o agregar a otra persona se registra (`registrar`, tipo `participantes`) sin eco ni aviso.
- [`motor/prueba-entrada.js`](motor/prueba-entrada.js): 7 casos nuevos, 3 con la forma real que mandó Evolution 2.3.8 el 28/11 (el número solo viene en `participantsData`), 49 ✓. `E15-00-entrada.json` regenerado. Publicado en n8n el mismo día ([`PRUEBA-E2E.md`](PRUEBA-E2E.md) §0.2).

## 28 nov 2026 · `SW · Redactar` y banco de `prueba.P2` (ag.F1, sin red)

- [`motor/redactar.js`](motor/redactar.js): Redactor → guardas → Revisor → texto o plantilla de E1, con la fila de `e15_mensajes` (sin texto; sha-256 propio porque n8n Cloud puede no dejar usar `crypto`). Gemini por HTTP con salida JSON y esquema.
- [`motor/prueba-redactar.js`](motor/prueba-redactar.js): rutas `prueba.P2.1`–`prueba.P2.9` con respuestas simuladas, 30 casos ✓. Incluye que el Redactor no ve los valores ni recibe llaves y que el Revisor no ve la entrada del Redactor.
- [`motor/banco-redactar.js`](motor/banco-redactar.js) → [`qa/banco-redactar.json`](qa/banco-redactar.json): 240 entradas con las plantillas de la consola 2.16.0 (ficticias) y 18 casos del Revisor.
- [`motor/construir-redactar.py`](motor/construir-redactar.py) → `flujos/sw-redactar.json` y `flujos/p2-banco-redactar.json`, inactivos. Falta la credencial de Gemini y la tabla `e15_mensajes` en n8n.
- En n8n el mismo día: credencial de Gemini, tabla `e15_mensajes` y los dos flujos, inactivos. Primera corrida y modelos en [`PLAN-pruebas.md`](PLAN-pruebas.md) §3.2.
- Ensayo de voz en el grupo del equipo con un plan ficticio: flujo «Ensayo · voz E1.5» y [`motor/ensayo-voz.js`](motor/ensayo-voz.js) → `qa/ensayo-voz.json` ([`PRUEBA-E2E.md`](PRUEBA-E2E.md) §0.1). Para el ensayo, `SW · Redactar` quedó con `max_ms` = 30 000 en n8n mientras el equipo decide el tope (§5.3 del plan); en el repo sigue en 10 000.
- `/reprogramar` no redacta (regla del 27/11: lo que cambia día, hora, lugar o precio sale de plantilla).

## 26 nov 2026 · Revisión frente a E1 2.16.0, snippets y relay

- Sin cambios en los flujos. Revisión contra la consola 2.16.0: N12–N27 en la §8 de [`GUIA-CONTINUACION.md`](GUIA-CONTINUACION.md).
- [`snippets/`](snippets/README.md): lógica y textos de la consola para los nodos Code, generados desde `piloto/v2.16.0` y probados contra la consola (753 casos).
- [`relay/SPEC.md`](relay/SPEC.md): especificación del relay entre Evolution y n8n.
- Canal: Evolution con envío automático después de aprobar (decisión del equipo, 26/11). Falta `SW · Aprobar` (N25).

## 15 nov 2026 · La consola de E1 cambió: ajustes pendientes para E1.5

- **Backend 2.7.2 desplegado.** Para el motor: `reabrir_opciones` ya está en `MOTOR_ACCIONES` (2.7.1, solo planes de E1.5), hay eventos nuevos (`msg_hoy`, `msg_checkpoint`, `msg_todos`, `msg_en_casa`, `msg_evento`, 2.4.0) y `cerrar_plan` acepta `decision` con los conteos de la ronda (2.4.0).
- **Sin cambios todavía en los flujos.** La lista de ajustes (N1–N11: encuesta nativa, textos de la consola 2.7.0, regla de corchetes, eventos, relojes, pulso por persona, ronda 2, paradas completas y medición) está en la §7 de [`GUIA-CONTINUACION.md`](GUIA-CONTINUACION.md) y en [`../ESTADO.md`](../ESTADO.md) §3.1. Pruebas nuevas: T13–T16.
- Los textos que se pegaron el 3/11 (B3) corresponden a la consola de esa fecha; hay que volver a copiarlos de `piloto/mago.html` (lista `TPL`).

## 6 nov 2026 · Aviso de privacidad v2 aprobado

- Néstor aprobó el aviso v2 (R6 del estado del 30/10). Falta publicarlo en `piloto/aviso.html` y subir `AVISO_VERSION` antes de usar datos reales en E1.5.

## 3 nov 2026 (noche) · Arreglos sin depender del canal

Hechos directamente en la instancia, sin tocar la lógica de los flujos:

- **E1.5-01 (I2, I3):** no guarda ejecuciones (éxito, error y manuales), zona `America/Bogota`, y se quitaron los datos fijados del nodo `Interpretar texto`.
- **Textos (B3, B4):** plantillas de W0–W5 con los textos de la consola. W0 ya no lleva la pregunta del constructor. Ajustes para que encajen con el código: en `/confirmado` y `/salida`, `{dir}` → `{direccion}` y `{salida}` → `{hora_salida}`.
- **W1:** `/opciones` usa `{n}` y la lista sale en el formato de la consola (`1️⃣ título — paradas · salida · presupuesto`). Se cambiaron `Normalizar opciones` y `Armar texto /opciones`.
- **W3:** `/confirmado` llena `{presupuesto}` con la opción ganadora (`Analizar cierre` y `Armar textos`); la hora de salida usa la de la opción si el formulario no la trae. `Ver plan antes de salida` envía `pid`.
- **`view=plan` con `pid` (B2):** W2, W4 y W5 envían `pid = pid_organizador`. W5 `Toca paso` ahora pasa `pid_organizador`. Follow Redirects activado en esos nodos (M1).
- **Eventos (I1):** `evento_msg` vacío en W4 `/llegaron` y W5 `/en_casa`.

Siguen abiertos: **B1** (canal; depende de C14), **B5** (orden de W1; depende de `SW · Aprobar`), **I5** (W3 `Ver plan` todavía sin `pid`: hay que mover `Buscar plan en tabla` antes).
Respaldo previo a estos cambios: `sintonia-n8n-flujos-2026-11-03.json` (9 flujos, sin credenciales ni datos fijados), en la carpeta de descargas de Jose. Falta pasarlo a `n8n/` y separarlo por flujo.

## 30 oct 2026 (tarde) · Revisión nodo por nodo

- Revisados los 9 flujos. Bien: deduplicación con `e15_planes`, ramas de error, zona horaria, sin IA, sin claves en el JSON, credenciales del motor enlazadas.
- Bloqueantes: envío por Evolution API sin aprobación (contradice C9 y C12), `view=plan` sin `pid` en W2–W5, plantillas sin llenar en W1–W5, texto equivocado en W0, y W1 envía antes de publicar.
- Importantes: eventos inexistentes (`llegaron`, `en_casa`), E1.5-01 guarda ejecuciones y tiene datos fijados con un número.
- Nueva `GUIA-CONTINUACION.md` con los arreglos y 12 pruebas.

## 30 oct 2026 · Revisión de estado de la instancia

- Revisada la instancia `sintonia.app.n8n.cloud` (proyecto personal de Jose): **9 flujos**, **todos inactivos** (sin publicar) y **0 ejecuciones** de producción.
- Detectado: `E1.5-01 · Voto mínimo` quedó **sin** `saveDataSuccessExecution: none` ni `saveDataErrorExecution: none` y sin zona horaria. Los otros 8 flujos sí los tienen (`America/Bogota`).
- Detectado: los flujos W0–W5 y los dos sub-flujos **no están exportados al repo**. Solo `E15-01-voto-minimo.json` está en `n8n/`.
- Prueba gratuita de n8n: **9 días restantes** al 30/10 (vence hacia el 8 nov), 0 de 1.000 ejecuciones usadas.

## 24 oct 2026 (noche) · Flujos creados en n8n

Creados en la instancia entre las 21:22 y las 22:08 (hora de Bogotá), siguiendo `PROMPT-n8n-builder.md`:

| Flujo | Rol |
|---|---|
| `SW · Avisar revisor` | Sub-flujo: notifica a quien revisa |
| `SW · Enviar mensaje` | Sub-flujo: deja el texto final listo (marcador de posición, opción C) |
| `W0 · Ingreso` | `/ingreso` al crear el grupo |
| `W1 · Plan creado → opciones` | `proponer_ia` → revisión → `publicar_plan` → `/opciones` |
| `W2 · Recordatorio de voto` | Recordatorio único a las 2 h si faltan votos |
| `W3 · Cierre y salida` | `cerrar_plan` → `/confirmado` → `/salida` 2 h antes |
| `W4 · Día del plan` | `/checkpoint` y `/llegaron` |
| `W5 · En casa y pulso` | `/en_casa` y `/retro` |

Cambio frente al prompt: el sub-flujo único «Aprobar y pegar» quedó dividido en **dos** (`Avisar revisor` y `Enviar mensaje`).

## 24 oct 2026 · Diseño y primer flujo

- **Decisión de canal** (`.cowork/decisiones-p7.md` §9, C9–C13): E1.5 corre con la **opción C** (automatización asistida: una persona copia y pega). La API de grupos de Meta queda como fase posterior. El número mexicano de la app no se toca. Pasarelas no oficiales descartadas. n8n sin MCP.
- `E15-01-voto-minimo.json`: formulario → `resolver` → interpretar texto → `votar` o `evento`. Escala si el mensaje no se entiende o es sensible. Parser probado con 18 casos en local. **Sin probar contra el backend.**
- `GUIA-IMPLEMENTACION.md`: puesta en marcha en 5 pasos.
- `PROMPT-n8n-builder.md`: prompt para el constructor de IA de n8n, que mapea los 8 cuadros del storyboard M2 a W0–W5 más un sub-flujo.
- `README.md` de la carpeta `n8n/`.
