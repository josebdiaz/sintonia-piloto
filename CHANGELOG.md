# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Cada componente usa [SemVer](https://semver.org/lang/es/) y su propio tag de git.
Las fechas son de 2026 (hora de Colombia).

## Repositorio

### 2026-12-09 (noche) · Backend 2.14.4 desplegado
- José pegó el 2.14.4, corrió `probarMontaje()` (sin ❌: `feedback_abierto` con las 8 columnas de precio al final y `retro_publica` creada) y publicó la nueva versión. Trae la 2.14.3 y la 2.14.2: `unirse.html` ya muestra la autorización de E1.5 (76).

### 2026-12-09 · Frontend 2.18.6 y backend 2.14.4: precio en el feedback abierto (72)
- `opina.html` (opina 1.2.0) pasa a 5 pasos: «Si Sintonía costara», igual al de `retro.html` (los cuatro precios solo con Sí o Tal vez, opcionales y del más bajo al más alto; preventa; quién paga; en cuántos parches).
- Backend 2.14.4: `feedback_abierto` guarda `suscripcion`, `quien_paga`, `parches`, los 4 precios y `preventa` en la misma fila, en columnas nuevas al final; con «No», sin precios ni preventa. QA 170 ✓.
- Falta desplegar (José: pegar, `probarMontaje()`, «Nueva versión»); trae la 2.14.3 y la 2.14.2. Verificado con Playwright en Pixel 7 y backend simulado: Sí con precios, No y precios en desorden (n = 0).

### 2026-12-09 · Frontend 2.18.5 y backend 2.14.3: encuesta de cierre pública con precio (72)
- `retro.html` sin enlace personal muestra la encuesta completa de la vista de revisión (más «¿Cómo estuviste en el plan?», 18+ y autorización) y la guarda con `retro_publica`; `?recorrido=1` quita las preguntas del plan y `?o=` marca el origen.
- Backend 2.14.3: hoja nueva `retro_publica` (plan, SEQ, SUS, confort, «¿Le pedirías…?», precio y preventa), campo trampa, cupo de 60 por 10 min y se conserva al limpiar. QA 166 ✓. Corregido: la espera al enviar fallaba en la vista de revisión.
- Falta desplegar (José: pegar, `probarMontaje()` por la hoja nueva, «Nueva versión»); trae también la 2.14.2. Verificado con Playwright en Pixel 7 (n = 0).

### 2026-12-09 · POP: un solo volante con el storyboard al reverso
- Los dos volantes del 8/12 pasan a uno (dec. José, 9/12): frente con el llamado a la acción y el QR `qr-volante`; reverso «Así se arma el plan.» con 4 viñetas cuadradas del storyboard M2 (02, 05, 06 y 07) y «sintonía» escrito abajo a la derecha. Sale la viñeta del mago.
- `Volante-media-carta_v4` (`.af` y PDF de imprenta en el Escritorio); vistas previas `docs/pop/artes/volante-frente.jpg` y `volante-reverso.jpg`; fuera las de los volantes del 8/12. QR verificado en el render.

### 2026-12-08 (noche) · POP: dos volantes para la sustentación
- El brochure plegable se parte en dos volantes media carta de dos caras (sync del 6/12): «Para tu parche · Para invertir» y «Cómo lo construimos» (metodología). Diseño del cartón v3; sin precios (sync del 8/12); «Los graduados» en el chat de ejemplo; reglas al día (metas movibles con registro; MVP para aprender e iterar).
- QR nuevos `qr-inversion` y `qr-metodo` en `tools/qr-pop.py` y `docs/pop/`; los 3 QR de los volantes decodifican a su URL en el render. Vistas previas en `docs/pop/artes/volante-*.jpg`; `.af` y PDF de imprenta en el Escritorio (`Sintonia POP`).

### 2026-12-08 · Incidente: WhatsApp bloqueó el número; envíos congelados (73, 72)
- Cuenta Business bloqueada por «spam» (19:00). `SW · Enviar mensaje` con `envios_pausados = true`; relay en pausa (`/pausa` y `PAUSA=1`, salud `pausado: true`).
- 73 y 72 detenidos hasta la revisión; plan B por decidir (`estado/decisiones.md`, 8/12).

### 2026-12-08 · Frontend 2.18.4 y backend 2.14.2: autorización de E1.5 (76)
- `piloto/assets/sintonia.js`: en E1.5 (`E2`) la 4.ª autorización dice «una IA escribe y otra revisa; con HUMANO, una persona», como el aviso v3; E1 igual. `unirse.html` toma la condición de la vista `invitacion` (backend 2.14.2, sin desplegar; QA 163 ✓).
- Invitación única en `piloto/index.html` y `plan.html`, sin «nuestro +1»; guía: «ideal de 3 a 6; se aceptan de 2 a 8» (dec. José, 8/12).
- Playwright a 390 px: inscripción y unirse con E1, E2 y sin el campo nuevo; sin desborde ni errores (verificación técnica, n = 0).

### 2026-12-08 · Textos de participantes: QA de voz y ajustes en guía, home y arranque (76)
- `docs/guia-testers.html` (el formulario no pide nombres; «Sintonía te agregue»; sin «early adopters»), `index.html` (coma y menú con «parches» y «hay que vernos»), `piloto/arranque.html` (votar en la encuesta, «dos planes», sin género).
- Pendiente nuevo 76: consentimiento de E1.5 y seis ajustes de plantillas, propuestos sin aplicar (`claude/qa-copy-touchpoints-2026-12-08.md`, Proyecto). Verificación de textos, n = 0.

### 2026-12-08 · Motor: reloj-auto v0.2 en n8n y encendido (75)
- SW · Reloj y SW · Crear grupo con `reloj-auto.js` v0.2 (Claude por el navegador); SW · Reloj publicado con `reloj_auto = true` (dec. José, 8/12).
- RA1, RA2 y RA4 pasaron (verificación técnica, n = 1); RA3 cubierta por la prueba sin red. Registro en `n8n/IMPORTAR-reloj-auto.md`.

### 2026-12-08 · Guía de testers: botón grande «Registra tu parche aquí» arriba (72)
- `docs/guia-testers.html`: botón de ancho completo bajo la entrada, con el `origen` del enlace; oculto en la vista «Soy del parche» (Playwright, 390 px, n = 0).

### 2026-12-08 · Guía de testers: individual con nombre, sin selector de papel (72)
- `docs/guia-testers.html`: con `#hola=` la guía es de quien organiza sin pedir `?p=organiza`, oculta el selector de papel, guarda el avance por persona y recarga si cambia el enlace (Playwright, 390 px, n = 0).

### 2026-12-08 · Guía de testers: saludo por nombre y origen en el enlace (72)
- `docs/guia-testers.html`: guía individual con `#hola=<nombre de pila>` (vista de quien organiza, sin selector de papel, avance propio) y `#o=<origen>` en el botón de inscripción. Va en el fragmento: el nombre no sale del teléfono ni queda en el repo.
- Probado con Playwright (390 px): nombre con tilde, HTML escapado y `p=parche` sin saludo (verificación técnica, n = 0).

### 2026-12-08 · Decisión: techo de 12 parches de testers (72, 75)
- José (8/12): 12 parches con n8n Starter; plan Pro si hace falta más data. `estado/decisiones.md`, `n8n/CAPACIDAD.md` §3, §0 de `ESTADO.md`.

### 2026-12-08 · Tareas de José: cupo, reloj_auto, Gemini, pitch y flujos (75, 25, 60)
- `n8n/CAPACIDAD.md` §3: proyección del cupo por escenarios (se agota hacia el 13/12, o el 12/12 con 8 parches de testers; cálculo, I) y corrección de la línea del 8/12 14:40; §1: límites de `gemini-3.8-flash` (V, AI Studio).
- 75: RA1 no corrió (v0.1 tomaba `confirmado` como abierto); `reloj-auto.js` v0.2 con huellas nuevas y prompt para Gemini en `n8n/IMPORTAR-reloj-auto.md`. 25 → cocreación; 29, 30, 32 y 27 aprobados (José, 8/12).
- 60 cerrado: 8 flujos de prueba archivados en n8n (34 → 26). Borradores privados: `claude/tareas-jose-2026-12-08.md` (Proyecto).

### 2026-12-08 · Decisión: RA1–RA4 ya y reloj_auto encendido al pasar (75)
- Decisión de José (8/12, 14:40): pruebas en el grupo del equipo, sin planes vivos del MVP; encender al pasar. Línea en `estado/decisiones.md`; fila 75 del §4.

### 2026-12-08 · Motor: reloj-auto v0.1 en n8n, apagado (75)
- Gemini lo importó y publicó en `SW · Reloj` y `SW · Crear grupo` («gemini · reloj-auto v0.1»), 6 de 6 huellas iguales al repo; tabla `e15_motor` y credencial «Sintonia n8n API» (José). `reloj_auto = false`.
- Lo publicado de `SW · Reloj` tenía el `const c` repetido: el bucle de 1 min del recorrido fallaba; ya corregido en n8n. Traspaso `2026-12-08-motor-reloj-auto-v01`.
- Falta RA1–RA4 antes de encenderlo (n = 0).

### 2026-12-08 · Frontend 2.18.3: retro del recorrido, espera al enviar y `ocupado` (72, 74)
- `piloto/retro.html`: en el recorrido (modo prueba y hora real sin llegar, o `?recorrido=1`) se ocultan las 4 preguntas del plan vivido; llegan vacías al backend (dec. José 8/12, `estado/decisiones.md`; ajusta rec.L4).
- Al enviar: High-5 simplificado (`assets/marca/saludo.js`, sin piedra ni ondas), «Gracias por participar» → «Ya puedes cerrar esta pantalla», con `aria-live` y glifo quieto con movimiento reducido. Con `ocupado`, 3 reintentos solos (1,5, 3 y 6 s); texto nuevo en `ERR.ocupado` de `sintonia.js`. Enunciados de las preguntas en peso regular (dec. José 8/12).
- Verificado con Playwright en Pixel 7, recorrido y parche real, con y sin movimiento reducido, backend simulado (2 `ocupado` y éxito; 4 `ocupado` y vuelta al formulario). Verificación técnica, n = 0.

### 2026-12-08 · Motor: el reloj se prende y se apaga solo (opción A, 75)
- `n8n/motor/reloj-auto.js` v0.1 (27 ✓ en `prueba-reloj-auto.js`) y `construir-reloj-auto.py`: `SW · Reloj` se despublica sin trabajo pendiente y `SW · Crear grupo` lo publica al llegar el aviso de grp.G5, con la versión guardada en `e15_motor`. Llega con `reloj_auto = false`.
- Arreglado en el repo: «¿Otra vuelta? (recorrido)» declaraba `const c` dos veces (error de sintaxis); falta ver la versión publicada.
- Decisión de José (8/12). Pasos de José, prompt para Gemini y pruebas RA1–RA4: `n8n/IMPORTAR-reloj-auto.md` (n = 0).

### 2026-12-08 · Backend 2.14.1: candado de 30 s y Gemini fuera del candado (74)
- `doPost` espera el candado 30 s (antes 10); `gemini_` lo suelta mientras espera la respuesta y lo vuelve a tomar para escribir; `proponer_ia` relee el plan y no escribe si cambió (`plan_cambio`).
- Si el candado vence, la respuesta es `{ ok: false, error: 'ocupado', reintentar: true }` en vez del texto de Apps Script. QA 163 ✓ (4 casos nuevos). Sin hojas nuevas.
- Pendiente 74: falta desplegar (José) y repetir la retro con varias personas. Detalle del porqué: `n8n/CAPACIDAD.md`.

### 2026-12-08 · Motor: continuidad.js v0.6 publicado en W2, W4 y W5 (72)
- Gemini lo pegó y publicó en n8n («gemini · vuelta 72 · continuidad v0.6»); sha-256 de los 4 nodos Code igual a `Claude outputs/pegar-vuelta72b/` y a `n8n/flujos/` (revisado por Claude). Traspaso `2026-12-08-vuelta72b-continuidad`.
- W1 sin publicar: borrador sin diferencias de nodos ni conexiones con lo publicado, aunque n8n marca `sameAsDraft = false` (falta revisarlo en la interfaz).
- Sin ejecuciones ni mensajes (verificación técnica, n = 0).

### 2026-12-08 · Motor: diagnóstico de capacidad de E1.5 (nuevo 75)
- `n8n/CAPACIDAD.md`: límites por componente (backend, n8n, reloj, conector, relay, Gemini), cuello de botella para 3, 10 y 50 grupos, ajuste mínimo para el MVP, prueba de carga ficticia y uso de la inversión para el pitch.
- Pendiente nuevo: 75. Sin cambios de versión ni de decisión; 2.14.1 queda como propuesta del pendiente 74.
- Evidencia: vuelta 72 (n = 1, verificación técnica) y documentación oficial; cálculos con supuestos declarados (n = 0).

### 2026-12-08 · Recorrido acelerado, segunda vuelta: el día simulado corre solo (72; frontend 2.18.2, continuidad.js v0.6)
- **Vuelta** (12:08–12:43, parche de prueba «Esta vez si que si», plan 2 `pl_609c95662e`; verificación técnica, n = 1; la SEQ y la SUS del equipo no cuentan como testers): el plan nace por «Desde el motor» de W1 (segunda corrida, pendiente 49) y desde ahí nadie toca nada. El reloj de 5 min cierra `/empate` (12:18), `/horario` (12:23) y `/confirmado` (12:28); sin salto suelto; `/checkpoint` con el aviso (12:32) → `/todos` → `/en_casa` (12:38, +5 min) → `/retro` (12:42, +4 min 53 s), una vez cada uno. Registro en `n8n/PRUEBA-recorrido.md` §5.3.
- **Hallazgos:** en Android no se ven las vistas previas de los planes 2 y 3, y las de 1200 × 630 alargan la conversación; quien dijo «No voy a poder» sintió que «¿Ya en casa?» lo esperaba; al enviar la retro salió el error del candado del backend (`doPost` espera 10 s; pendiente 74 nuevo). Las ejecuciones exitosas del reloj no se guardan en n8n: `pasado_min` no se pudo leer.
- **Arreglos (dec. José 8/12, antes de datos de testers):** frontend 2.18.2, vistas previas cuadradas de 400 × 400 en `mapa/*-og.jpg` y `piloto/assets/retro-og.jpg` (recorte del centro), con `?v=2.18.2` en `og:image`; `continuidad.js` v0.6, la encuesta de `/en_casa` pregunta «Para quienes fueron: ¿ya en casa?» (mismas opciones; diferencia declarada con la consola 2.16.0). `prueba-continuidad.js` 49 ✓; `construir-todo.py --revisar` ✓. Código para pegar en W2, W4 y W5: `Claude outputs/pegar-vuelta72b/` (Gemini).
- **n8n (Claude, en el editor):** `recorrido_grupos` vacío en W3 («claude · vuelta 72 · recorrido_grupos vacío») y en `SW · Reloj` («… vacío, 5 min»), los dos publicados; `SW · Reloj` sigue cada 5 min (dec. José). Datos fijados quitados en W1 y W3; `crear_plan_motor = false` en el borrador de W1, sin publicar.

### 2026-12-08 · Recorrido acelerado: vuelta con el grupo del equipo y arreglos del día simulado (72; frontend 2.18.1)
- **Vuelta** (10:30–11:05, parche de prueba «Esta vez si que si», verificación técnica, n = 1; la SEQ y la SUS del equipo no cuentan como testers): plan 1 por la entrada «Desde el motor» de W1 (`crear_plan_motor = true` solo en el borrador, ejecución manual; pendiente 49, una corrida) → opciones y encuesta una vez → 3 de 3 votos → `/horario` (franjas sin acuerdo) → `/confirmado` × 3 → salto → día simulado → `/retro` con enlace personal por privado ✓. Claude corrió W3 a mano dos veces para no esperar al reloj de 30 min (intervención declarada). Registro en `n8n/PRUEBA-recorrido.md` §5.2.
- **Hallazgos:** cada puerta de decisión espera al reloj (hasta 30 min); con el salto fuera del reloj el día simulado salió en desorden (`/en_casa` → `/checkpoint` → `/retro` en 6 s); vistas previas: plan 2 y «Hay plan» no cargan bien y la de `/retro` sale pixelada (`retro.html` sin `og:image`; el conector manda miniatura de 192 px con 3 s para traer la imagen); en `/confirmado` la hora sale en dos formatos («5:00 p. m.» y «16:00»), pendiente.
- **Arreglos (dec. José 8/12, antes de datos de testers):** `continuidad.js` v0.5 (sin `/hoy` en el recorrido, aviso del salto como texto de `/checkpoint`, `/en_casa` espera a `/checkpoint` + 3 min, `/retro` 4 min después; 49 casos sin red, REC.5–REC.8 nuevos). W3 sin la conexión a «Enviar salto». `SW · Reloj` cada 5 min con `intervalo_min = 5` (la ejecución termina 1,5 min antes de la siguiente vuelta). Vistas previas de 1200 × 630 en JPEG: `mapa/*-og.jpg` y `piloto/assets/retro-og.jpg` con sus `og:*` (frontend 2.18.1, solo etiquetas de vista previa).
- **n8n:** W3 publicado por Claude en el editor («claude · vuelta 72 · salto sin mensaje suelto»); W2 `4ed690ad` → `32cf79aa`, W4 `5ec8a011` → `3598be0b`, W5 `738bbbb7` → `5c4a5693` y `SW · Reloj` `3bbd4a13` → `61ebd3a9`, publicados por Gemini por MCP (traspaso `2026-12-08-vuelta72-publicar`), sha-256 de los 5 nodos Code igual al repo.

### 2026-12-08 · Relay de salida v0.3.1: el respaldo por enlace sale aunque haya LID (73)
- `grupo.mjs` v0.2: después de crear el grupo vuelve a pedir la lista de participantes (trae el número aunque haya LID) y manda el enlace a quien no aparece; si no se puede saber, igual se lo manda (OK de José, 8/12). 20 ✓ y 58 ✓ sin red.
- Desplegada el 8/12 (José, por SSH): Sintonía le mandó el enlace a Kathe y entró (n = 1, verificación técnica).
- Motivo: en el parche de prueba del 8/12 Kathe no quedó en el grupo y no le llegó el enlace (grp.V1: 1 agregado, 1 sin determinar; n = 1).

### 2026-12-08 · Backend 2.14.0: el grupo de E1.5 se crea solo (grp.G5; sale 63, nuevo 73)
- `registrar_` avisa a n8n cuando un parche de E1.5 queda completo; `SW · Crear grupo` v0.2 tiene la entrada «Backend: parche completo» (webhook con cabecera) y `todos = true`. QA del backend 159 ✓. Verificado el 8/12 con un parche de prueba (n = 1).
- Ensayo de crear grupo (7/12, n = 1, verificación técnica): G1, G3, G4, G5, grp.V3 (Android) y relay.D4 ✓; G2 omitido; grp.V1 con 1 «sin determinar»; grp.V2 y G6 sin probar (no bloquea, dec. José). Registro en `n8n/PRUEBA-grupos.md` §4.
- `relay.D1` (7/12): `GRUPOS` con el `g_…` del grupo del equipo en los dos `.env`, `PAUSA=0`; `SW · Enviar a una persona` encendido. Pendiente 63 sale; 73 = MVP con el parche real.

### 2026-12-07 · Migración al número de Sintonía cerrada (51)
- §7 con OK de José: la instancia `sintonia-prueba` (unos 23.800 mensajes del número de prueba) se borró del conector a las 10:58; queda solo `sintonia`, conectada. Ningún flujo activo la usaba (solo «Prueba · flujo de errores», apagado). Sale el pendiente 51 de ESTADO §4. Registro en `n8n/PROTOCOLO-migracion-numero.md` §10.

### 2026-12-07 · Migración: 5.10 ✓, §5 en 10 de 10 (51, verificación técnica, n = 0)
- A las 8:41 (tarea programada, solo lectura por el Evolution Manager): `connectionState` de la instancia `sintonia` = `open`; `sintonia-prueba` sigue desconectada. José confirmó (9:30) que el teléfono de Sintonía no mostró avisos de WhatsApp: §5 en 10 de 10. Borrar `sintonia-prueba` (§7) espera su OK. Registro en `n8n/PROTOCOLO-migracion-numero.md` §10.

### 2026-12-07 · Las reglas del equipo se pueden mover con registro
- Dec. José (7/12, 00:14): metas, descarte, métricas por fase y lecturas del recorrido dejan de ser fijas para poder iterar y cocrear con usuarios. Cada cambio se registra en `estado/decisiones.md` con fecha, quién, si fue antes o después de ver datos y qué lo motivó, y se reporta como iteración. Cambian `ESTADO.md` §0, `estado/decisiones.md`, `docs/metricas-por-fase.md` y `n8n/PRUEBA-recorrido.md` §4. Prompt maestro v4.0 en el Proyecto.

### 2026-12-06 · Recorrido acelerado: rec.L4 ajustada, el recorrido mide disposición a pagar (72)
- Dec. José (6/12, 23:56, antes de los datos; el recorrido no ha corrido, n = 0): la disposición a pagar del recorrido se reporta como fuente propia que orienta el precio, con su n y el sesgo de `rec.L5`, sin etiqueta aparte (José, 7/12, 00:12). No entra a las metas del 27/11 ni decide la señal del pagador único. Sin cambios en la encuesta, el motor ni la guía de testers. → `n8n/PRUEBA-recorrido.md` §1 y §4, `estado/decisiones.md`

### 2026-12-06 · Backend 2.13.0 desplegado: feedback abierto en marcha (70)
- José desplegó el backend 2.13.0 el 6/12 a las 22:00 (pegar, `probarMontaje()` con la hoja `feedback_abierto` y «Nueva versión»). Verificado sin escribir nada: `feedback_abierto` sin autorizaciones responde `faltan_autorizaciones` (la 2.12.0 respondía `accion_desconocida`). QA del backend en el repo: 153 OK.
- `piloto/opina.html` (opina 1.1.1) ya está en `main` desde el 4/12 y sintonia.my la sirve (200, `noindex`); enlace `sintonia.my/piloto/opina.html` (`?o=` marca el origen; la guía de testers usa `?o=testers`). Sin respuestas todavía: n = 0. El feedback abierto es una fuente aparte, con su n, y no se suma a E1 ni a E1.5.

### 2026-12-06 · Recorrido acelerado: salto construido y publicado apagado; rec.D1–rec.D4 decididos (72)
- Motor: `cierre.js` v0.5 (`CIERRE.salto`), `continuidad.js` v0.4 (`/en_casa` a los 6 min sin `noche_desde`, `/retro` personal por plan), W3 con el salto después de `/confirmado` (sin `/salida` en el recorrido) y `SW · Reloj` con vueltas de 1 min. `recorrido_grupos` vacía por defecto; solo vale con modo prueba. `msg_salto` queda en `e15_planes` (el backend no se toca). Detalle en `n8n/PRUEBA-recorrido.md` §5.1 y `n8n/CHANGELOG.md`.
- Pruebas sin red: `prueba-cierre.js` 30 ✓ y `prueba-continuidad.js` 45 ✓ (8 casos nuevos), `construir-todo.py --revisar` ✓, `revisar-flujos.py` sin bloqueos. Verificación técnica, n = 0.
- Decisiones (José, 6/12, antes de los datos): `rec.D1` = A, `rec.D2` = A, `rec.D3` como se propuso, `rec.D4` ajustada (SEQ y SUS como KPI de facilidad, reportadas como aprendizaje). → `estado/decisiones.md`

### 2026-12-06 · Recorrido acelerado con testers: diseño y guía (72)
- `n8n/PRUEBA-recorrido.md` (dueño del ámbito `rec`, nuevo en `docs/convenciones.md` y `tools/codigos.json`): después del ensayo de crear grupo (63), parches de testers viven de verdad la activación y la decisión; al salir `/confirmado`, el motor anuncia que adelanta el reloj y recorre el día del plan en minutos hasta `/retro`. Reglas de lectura `rec.L1`–`rec.L8` fijadas antes de los datos: condición propia «E1.5 · recorrido acelerado», SEQ activación vivida, SEQ interacción y SUS como usabilidad del flujo, y llegadas, repetir y precio fuera de las metas. Especificación del salto (§5, sin construir) y decisiones `rec.D1`–`rec.D4` abiertas.
- `docs/guia-testers.html?p=organiza|parche`: guía para los testers con el agradecimiento a los early adopters, los cuatro momentos (antes, durante, el día simulado y la encuesta) y el progreso guardado en el navegador. Tarjeta en el home. Revisada en 390 px, sin errores. Sin testers todavía: n = 0.

### 2026-12-06 · Ensayo de crear grupo: una vista por persona y José con las tareas de Néstor (63)
- `docs/prueba-grupos.html?p=jose|kathe|juanjo`: cada enlace muestra completas solo las tarjetas de esa persona (José 14, Kathe 6, Juan José 5) y las demás en gris como «Turno de…», con su propio progreso guardado en el navegador. Sin `?p=` se ve todo.
- Las tareas de Néstor pasan a José (dec. José, 6/12): entra al parche con su teléfono personal como teléfono B y borra el número de Sintonía de sus contactos antes de aceptar.
- Titulares y entradas de cada vista redactados con la skill «ogilvy» (a quién le habla, qué gana y los hechos de su papel). Revisado en 390 px, sin errores. Verificación técnica, n = 0.

### 2026-12-06 · Guía del ensayo de crear grupo al día para el 7/12 (63)
- `docs/prueba-grupos.html` entra a `main` (venía de la rama `claude/2026-11-29-guia-pruebas`, commit `419ec90`, nunca integrada) y se pone al día: número de Sintonía en vez del de prueba; fase 0 nueva con el aviso `n8n-en-uso`, la 5.10 de la migración como condición (si falla, no hay ensayo), `relay.D1` **antes** del ensayo (lo piden el recordatorio por privado y el respaldo por enlace, dec. José 6/12, 17:31) y `/salud`; Config y publicación después de inscribir el parche (1.4–1.5); voto por el relay (`relay.T12`) y vista previa del mapa (71) en la 5.3; `/pausa` y `/reanudar` por `docker exec`. Capa visual 2.17.0 como la guía de entrada. Tarjeta en el home.
- Hallazgo sin resolver: `/salud` de la salida marcaba `ultimo_error: corchetes` el 6/12 a las 19:35 (un mensaje frenado por R5). Se revisa en la 0.4 del ensayo. Sin ensayo todavía: n = 0.

### 2026-12-06 · Motor: enlace del mapa publicado en n8n (W1 y W3)
- Traspaso de Gemini `2026-12-06-motor-mapa-enlace` (base `35a417c`): `Pedir plan (w1.js)` y `Armar mensajes` en W1, y `Decidir ronda` en W3, publicados como «gemini · mapa · enlace sintonia.my/mapa». Detalle en `n8n/CHANGELOG.md`.
- Huellas sha-256 de los 3 nodos iguales al repo (revisado por Claude). Pendiente 71: solo falta ver la vista previa en WhatsApp (63). Verificación técnica, n = 0.

### 2026-12-06 · Mapa: el estado de carga usa el logo animado del home (High-5)
- `mapa/<n>/index.html` lleva el mismo SVG y la misma entrada del glifo de `index.html` (la piedra cae, las ondas se abren y los anillos se asientan); a los 3,3 s, como en el home, corre el saludo de `piloto/assets/marca/saludo.js` y se repite mientras la página siga abierta. Con movimiento reducido, el glifo queda quieto. Revisado cuadro a cuadro en el navegador, sin errores.

### 2026-12-06 · Enlace del mapa con vista previa propia (motor, sin tocar la consola ni el relay)
- **Problema (José, 6/12):** el enlace «Mapa» / «Cómo llegar» buscaba el título del plan en Google Maps y no el punto de encuentro, y la vista previa la armaba el conector desde el servidor (un mapa genérico de Brasil).
- **Ajuste del motor:** `mapaDe()` pasa a `https://sintonia.my/mapa/<1|2|3|fijado>/?ll=lat,lng` (coordenadas si están en Cali; si no, `?q=` con dirección + Cali). Se aplica en `n8n/snippets/construir.py` (`MAPA_MOTOR`, `ajustar_motor`) sobre la copia de la consola 2.16.0; el texto de los mensajes no cambia. La consola sigue congelada con el enlace viejo.
- **Páginas nuevas:** `mapa/1/`, `mapa/2/`, `mapa/3/` y `mapa/fijado/` con `og:image` fijo (PNG de 600 × 175: Plan 1 mostaza, Plan 2 vitral, Plan 3 crema, «Hay plan» noche, glifo con ondas) y `mapa/ir.js`, que solo lleva a Google Maps (coordenadas dentro de Cali o una búsqueda de máx. 160 caracteres) y no guarda nada. Mientras redirige muestra un estado de carga con el logo animado (el saludo de la S, `piloto/assets/marca/saludo.js`, en bucle) y «Abriendo el mapa…»; si en 2,5 s sigue ahí, aparece el botón «Abrir en Google Maps».
- **Pruebas:** `node n8n/snippets/prueba.js` 753 ✓ (compara todo igual salvo la URL del mapa); `node n8n/snippets/prueba-mapa.js` ✓ (nuevo: motor y página); `construir-todo.py --revisar` ✓; pruebas del motor (opciones, cierre, guardas, continuidad, evento, encuesta) ✓. Verificación técnica, n = 0.
- **Falta:** push a `main` para que sintonia.my sirva las páginas, reimportar W1 y W3 en n8n (W2, W4 y W5 solo cambian el snippet embebido) y ver la vista previa en WhatsApp en el ensayo de crear grupo (63).

### 2026-12-06 · Relay B3 en uso: salida v0.3 y filtro v0.4; el motor sale por el relay
- Servidor: `/root/sintonia-relay-b3/` (commit `8a4a574`), HTTPS en `relay-sintonia.srv2205093.hstgr.cloud` (solo `/out`, `/grupo*`, `/salud`), `GRUPOS_ARCHIVO` compartido, `INSTANCIA = sintonia`. Pruebas T2, T3 y T6–T11 ✓ con `n8n/relay/salida/prueba-b3-servidor.js` (verificación técnica, n = 1, grupo del equipo).
- n8n: `relay_url`, `relay_base` y `firma_clave` en los 3 flujos; bearer corregida y enlazada; `SW · Enviar mensaje` publicado con `salida_relay = true` (`47af7345`). Pendiente 38 pasa a «Ahora» (falta `relay.D1`); 51 sin `INSTANCIA`.
- Decisiones (José, 6/12): respaldo por enlace del relay en el MVP; la parada del 40 % sale del MVP (validado por Néstor).

### 2026-12-06 · Frontend 2.18.0: aviso de privacidad v3 publicado (pendiente 40)
- Fusionada la rama `aviso-v3` (3/12) con el OK de Néstor (lo informa José, 6/12): los tres bloques nuevos (ficha temporal, recordatorios a quien organiza y creación del grupo), lo que estaba por validar (n8n y Hostinger, transferencia a Brasil) y la frase del contexto temporal (65). Se quitan las marcas internas `[Nuevo · Néstor]` y `[Por validar]` del HTML; el texto no cambia.
- `piloto/aviso.html` = v3-2026-12, la v2 queda en `piloto/aviso-v2.html`; `AVISO_VERSION` = `v3-2026-12` en `piloto/assets/sintonia.js`. Quien se inscriba desde hoy acepta la v3; el parche del MVP entra con ella.
- Nombra a Google (Gemini escribe y revisa) y dice que la conexión con WhatsApp no es la API oficial de Meta. Cumple G3 del MVP. El párrafo «Creación del grupo» describe el grupo creado por el número de Sintonía (relay, grp.V3): si el MVP corre con el grupo creado por una persona, ese párrafo se ajusta antes de escribirle al parche.

### 2026-12-06 · PdC de E1.5 demostrada (dec. José, 16:06)
- PdC-0 a PdC-3 en el grupo del equipo (verificación técnica, n = 1): el motor llevó planes completos sin consola. Sale el pendiente 62 de ESTADO §4; G2 del MVP cubierta. Siguen G3 (aviso v3, 40), G4 (5.10 de la migración, 51) y G6 (contarle a Néstor el cambio del cuadre).

### 2026-12-06 · PdC-3: ronda 2 de punta a punta y /salida; la ronda 2 sale sola (verificación técnica, n = 1)
- **`w1.js` v0.5 (hallazgo de la PdC-2):** las restricciones de la ronda 2 se cuentan por votante seudonimizado (su último voto reemplaza al anterior, como en `cierre.js`); el agregado de cada voto queda de respaldo. Antes decía «1 de 1» porque, sin historial en el conector, cada voto trae un conteo parcial. `prueba-w1.js` 32 ✓ (2 casos nuevos). En n8n: W1 (4 nodos Code con la huella del repo).
- **PdC-3 en el grupo del equipo** (15:46–16:00, 3 teléfonos, relojes cortos, reloj cada minuto), plan `pl_a679b2f170` para el mismo día: ronda 1 con 2 «Ninguna» (uno después de cambiar su voto) y 1 opción → W3 abrió la ronda 2 y «Limpiar t_publicado» corrió solo ✓; restricciones «Route 66 (0); La Iguana (1); Billar (0). «Ninguna me sirve»: 2 de 3 que votaron», sin nombres ni números ✓; la ronda 2 se publicó con opciones distintas y el reloj pasó durante la publicación sin escalar (`cierre.js` v0.4) ✓; `/horario`, 3 `/confirmado` y `/salida` una vez, 12 s después (encuentro a menos de 2 h) ✓; aviso de `/evento` a quien atiende (por diseño).
- **Ronda 2 automática (dec. José, 6/12):** con «Ninguna», W3 ya no le avisa a quien atiende («Dispara W1»): llama a W1 «Desde el motor» con el plan, quien organiza, el grupo y las fechas, ronda 2 (`construir-w3.py`, nodo «Lanzar ronda 2»). Publicado en W3; sin correr todavía con teléfonos. Diferencia de operación con E1 declarada en `estado/decisiones.md`.
- **Ajustes de prueba (revertidos):** cruce de agendas con anticipación 0 h y luego −4 h (para proponer la fecha de hoy en la tarde) → 24 h; `relojes_cortos_grupos` y `crear_plan_motor` en W1 → vacío y `false`; `SW · Reloj` cada minuto con `w2`, `w4` y `w5` en `false` → 30 min, en `true` y apagado. Un primer intento creó el plan en el backend y el cruce lo frenó por anticipación (escalado, sin mensaje al grupo); se publicó pasando el `plan_id`. La ronda 2 la lanzó Claude a mano, por el diseño de entonces. W4 y W5 no corrieron sobre este plan.

### 2026-12-06 · Motor E1.5: arreglada la carrera de la ronda 2 (cierre.js v0.4; hallazgo de la PdC-2, n = 0)
- **Causa:** W1 guarda `t_publicado` y `ronda_publicada = 2` antes de mandar la encuesta; en ese hueco W3 tomaba la encuesta de la ronda 1 (sus «Ninguna») como vigente y escalaba `ninguna_sin_rondas` (PdC-2, 13:41:29), dejando puesta la clave del aviso de la ronda 2.
- **Arreglo (`cierre.js` v0.4):** solo cuentan las encuestas enviadas desde `t_publicado` (30 s de tolerancia). Con encuestas viejas y ninguna nueva, W3 espera (`encuesta_pendiente`); pasada la gracia (`gracia_encuesta_min`: 30 min; relojes cortos, 2) escala una vez (`encuesta_no_registrada`). De paso, un `/empate` de la ronda 1 ya no se arrastra a la ronda 2. El formulario con opción explícita no espera.
- **Desestimado lo que dependía de Cali (dec. José, 6/12: «blockers innecesarios» tras el cierre de E1 del 5/12):** salen de ESTADO §4, sin completarse, el ensayo con WhatsApp real (1), la fecha del encuentro de Cali (3), aplicar las reglas a los resultados de Cali (28), la fila del cierre de E1 (31, ya cerrada) y `ag.F1` (45, solo le quedaba la nota de textos del mago en Cali). Se quitan los pasos «en Cali» de las filas 27, 50 y 54, y el «después de Cali» de las filas 10, 36 y 39, que quedan sin bloqueo. Las metas de E1 siguen sin leerse.
- **Pruebas dadas por cubiertas (dec. José, 6/12):** `tramo.T3` (pendiente 55, T3.1–T3.9 en la PdC-1; `/salida` sigue en el 62) y, del pendiente 48, el guion de W1, el cierre automático de W3 y el desempate con plazo (PdC-1 y PdC-2). Lo de la PdC sigue siendo verificación técnica (n = 1).
- `prueba-cierre.js` 26 ✓ (casos 7c–7f nuevos); las demás pruebas del motor ✓; `revisar-flujos.py` sin bloqueos.
- **En n8n:** publicado en W2, W3, W4 y W5 (Claude por el navegador con OK de José, 6/12, 14:01, «claude · cierre v0.4 carrera ronda 2»); lo publicado tiene la huella del repo en los 5 nodos Code. Falta correr la ronda 2 de punta a punta en el grupo del equipo.

### 2026-12-06 · PdC-2: los caminos que no son el feliz, y la ronda de votación (verificación técnica, n = 1)
- En el grupo del equipo, con relojes cortos y el reloj cada minuto (13:12–13:44), 3 teléfonos. Plan 1 `pl_b19b4c8793`: **W2** mandó un solo `/recordatorio` (2 de 3 votos, 13:14) ✓; **empate** 1-1-1 → una sola encuesta de desempate (13:16) ✓; **PZ5** con el grupo en pausa: voto y dos cambios en la encuesta nueva, las 3 filas en `e15_entrada` ✓ (pendiente 58); el plazo del desempate (2 min) venció en pausa, el motor frenó `/horario` y lo mandó una vez al quitar la pausa; luego un solo `/confirmado` ✓.
- **«Ninguna me sirve» → ronda 2 ✗ en la primera pasada:** el backend guarda en `planes.ronda` el número del plan dentro del grupo, y el motor lo leía como ronda de votación (el plan 4 del grupo «ya iba en la ronda 4»): W3 escaló `ninguna_sin_rondas` en vez de abrir la ronda 2, y en W1 el cruce de agendas salió en nivel 3 en vez de 2. Le pasaría al plan 2 (continuidad) de un parche real. **Arreglo:** `cierre.js` v0.3 (la ronda sale de `e15_planes.ronda_publicada`) y `w1.js` v0.4 (un plan nuevo entra a la ronda 1; el número del plan queda en `plan_n`). `prueba-cierre.js` 22 ✓ (el caso 7 traía el error) y `prueba-w1.js` 30 ✓. En n8n: W1, W2, W3, W4 y W5 (11 nodos Code con la huella del repo).
- **Al repetir (con ajuste de prueba: `ronda_publicada` 4 → 1 en `e15_planes`):** W3 abrió la ronda 2 (`reabrir_opciones`), pero «Limpiar t_publicado (ronda 2)» falló: escribía `''` en una columna de fecha. Arreglado (`null`, `construir-w3.py`); el paso se hizo a mano y el nodo nuevo queda sin correr de punta a punta. W1 publicó la ronda 2 con opciones distintas ✓; las restricciones (reconstruidas con `W1.restricciones` sobre las filas reales) no traen nombres ni números de teléfono, pero el conteo dice «1 de 1» porque cada voto de WhatsApp trae su conteo parcial (menor, sin arreglar).
- **Hallazgo sin arreglar:** mientras W1 publica la ronda 2, si el reloj llega antes de que la encuesta nueva esté en `e15_encuestas`, W3 cuenta la encuesta de la ronda 1 y escala `ninguna_sin_rondas` (pasó a las 13:41:29). Además deja la clave del aviso puesta, así que un «Ninguna» real en la ronda 2 ya no avisaría.
- No corrido: recordatorio de aceptación con `enviar_solo` (necesita el relay de salida, 38).
- **Ajustes de prueba (revertidos):** `relojes_cortos_grupos` y `crear_plan_motor` en W1, reloj cada minuto (de vuelta a 30 min y apagado), pausa del grupo a mano para PZ5. El plan 1 quedó con W4 y W5 marcados como hechos y su `/salida` del 8/12 cancelada (dec. José); el plan 2 `pl_0d19f9f171`, caído por el formulario de W3 (sin mensaje al grupo). El primer intento del plan 1 se cayó por la anticipación de 24 h del cruce (d7) y se relanzó con el 8/12.

### 2026-12-06 · PdC-1: un plan completo del motor en el grupo del equipo (verificación técnica, n = 1)
- Plan `pl_082fed2099` creado por el motor y llevado sin consola por las tres fases: opciones y encuesta, votos de 3 personas, texto libre (señal), HUMANO con pausa y aviso a quien atiende, `/horario`, `/confirmado` (3 mensajes, un aviso de `/evento`), «¿Ya llegaron?», aviso de llegada (2 de 3), `/todos`, «¿Ya en casa?», «Toca /retro» y «todavía no en casa» (1 de 2). Cada mensaje salió una vez.
- **Ajustes de prueba (revertidos al terminar):** anticipación del cruce en 0 h (d7 pide 24 h); conteos de disponibilidad pasados a mano («hoy 3 de 3, mañana 2 de 3»), porque el registro solo los toma al inscribirse; encuentro movido de 5:00 p. m. a 12:35 en `e15_planes` y espera de `/salida` cancelada; `pid_organizador` completado a mano (lo omitió el flujo de prueba). Relojes cortos, `crear_plan_motor`, `senales`, W4 `ventana_h` y W5 `casa_h` volvieron a su valor; `SW · Reloj` apagado (30 min, `w2 = true`).
- **Hallazgo y arreglo:** al prender el reloj, el plan del 4/12 recibió «¿Ya en casa?» 19 h tarde. `continuidad.js` v0.3: `/en_casa` no sale al grupo más de 12 h después de su hora y pasa a una persona (`en_casa_tarde`); en n8n en W2, W4 y W5 (Code 12 de 12 iguales). `prueba-continuidad.js` 41 ✓.
- Sin probar: `/salida` (cancelada por el ajuste de hora) y `/hoy` con un encuentro real a más de 2 h.

### 2026-12-06 · El motor de E1.5 ya usa el número de Sintonía (migración 51, verificación técnica)
- Instancia `sintonia` vinculada (sin historial) y en uso en los 8 nodos que nombraban la de prueba; la de prueba, desvinculada. El número de Sintonía está solo en el grupo del equipo `g_5697542268`.
- Pruebas de §5 en el grupo del equipo: 9 de 10 (n = 0); falta 5.10 (7/12). Registro en `n8n/PROTOCOLO-migracion-numero.md` §10.
- **Entrada v0.9** (lo que salió de las pruebas, en n8n y en el repo; `prueba-entrada.js` 81 ✓): un mensaje de solo emojis se anota como `solo_emoji` y ya no se escala como «vacío»; el mapa de stickers de Sintonía se lee de la Config (`stickers`), con la huella de «Hay que vernos, y esta vez sí». Protocolo de migración v0.3: escanear solo con los envíos pausados, desvincular el número de prueba antes de agregar el nuevo al mismo grupo y qué esperar de 5.1 y 5.2.
- **Arreglo:** los avisos de E15-00 (HUMANO, lo sensible, lo no entendido) iban al grupo por una regla de pruebas del 27/11; ahora van a `revisor_wa`, el teléfono de quien atiende (dec. equipo 4/12, decisión 2). `construir.py` y n8n.

### 2026-12-05 · E1 cerrado, PdC-0 montada y migración del número en pausa
- **E1 cerrado (dec. José, 5/12):** sin la hoja de hallazgos de Cali; los hallazgos dejan de bloquear y el feedback se recoge en E1.5. Las metas de E1 no se leen.
- **Migración (51):** 2 grupos de E1 con despedida; por el Evolution Manager, instancia `sintonia` creada sin historial, con llamadas rechazadas y el webhook de 5 eventos. El QR falló: WhatsApp no deja vincular dispositivos al número. Se devolvió sin borrar la instancia (`close`, 0 mensajes); reintento antes del MVP. La PdC corre en el número de prueba (dec. José). Registro en `n8n/PROTOCOLO-migracion-numero.md` §10.
- **PdC-0 (motor E1.5, verificación técnica, n = 0):** `w1.js` v0.3 (conteos de disponibilidad), `registro.js` v0.3 (`delGrupo`) y `eco = false` importados a n8n en 5 flujos; nodos Code iguales al repo (27 de 27). E15-00 sube a entrada v0.8 (en n8n seguía v0.7). Avisos a quien atiende prendidos y probados con el flujo de errores (5.8).
- `prueba-registro.js`: los JID ficticios usan el de ejemplo del revisor de datos.

### 2026-12-04 · Indicativo 1.1.0: el campo de WhatsApp se ve como un solo campo
- En sintonia.my el selector salía roto (bandera encima del +57 y el select nativo a la vista): el HTML nuevo llegó con la `sintonia.css` vieja en caché. Ahora `indicativo.js` trae sus propios estilos y arma el campo; se cargan con `?v=1.1.0`. Se quitan las reglas `.prefix .pais` de `sintonia.css` y `.tel` de la landing.
- Diseño: el indicativo vive dentro del borde izquierdo del campo, con flecha dibujada y un divisor fino; hereda borde, fondo, radio y foco del campo de cada página. Sin bandera (en Windows sale como letras); el código ISO aparece solo cuando el indicativo es compartido (US +1, CA +1). Foco de teclado de 3 px dentro del campo. Verificado a 390 px en `unirse.html`, `piloto/index.html` y la landing.

### 2026-12-04 · Indicativo de país en el registro y la lista de espera (indicativo 1.0.0, backend 2.13.0)
- **`piloto/assets/indicativo.js` (indicativo 1.0.0):** el WhatsApp del registro ya no está fijo en +57. Selector con 193 países y Colombia preseleccionado (arriba de la lista). Colombia sigue exigiendo celular de 10 dígitos que empieza por 3; otros países, número internacional de 8 a 15 dígitos (E.164), sin el 0 de marcación nacional. Si la persona escribe el número con + o 00, se respeta tal cual.
- Lo usan los dos formularios de registro: `piloto/index.html` (quien organiza) y `piloto/unirse.html` (invitados). Se envía `whatsapp` en formato `+<indicativo><número>`; el backend (`registrar`) ya lo guardaba así. Estilo en `sintonia.css` (`.prefix .pais`). No toca `sintonia.js` ni `FRONTEND_VERSION` (la rama `aviso-v3` ya usa la 2.18.0).
- **Lista de espera de la landing** (`index.html`) con el mismo selector. **Backend 2.13.0** (aún sin desplegar, va en el mismo despliegue): `listaEspera_` acepta cualquier país cuando el número llega con + o 00 (8 a 15 dígitos); sin +, sigue exigiendo celular de Colombia. Guarda `+<indicativo><número>` y el duplicado se busca por el número completo. QA backend 153/153 ✓ (1 nueva).

### 2026-12-04 · Feedback abierto (backend 2.13.0, sin desplegar) y modo prueba dentro del análisis
- **Backend 2.13.0:** acción pública `feedback_abierto` con su hoja: rol, repetiria, qué sirvió, qué cambiaría, SEQ por momento (1–7; «no aplica» queda vacío), los 10 ítems del SUS (completo con `sus_puntaje`, u omitido; uno a medias no se guarda), origen y autorizaciones. Sin pid ni grupo, sin nombres ni números (`limpiar_` y `quitarSensibles_`), campo trampa, `req_id` y un freno de 40 respuestas cada 10 minutos. Se conserva al limpiar registros. El panel trae `feedback_abierto` (n, rol, repetiria y medias de SEQ y SUS, cada una con su n) aparte de E1 y E1.5. QA backend 152 ✓ (4 nuevas).
- **`piloto/opina.html` (opina 1.1.0):** enlace público con el estilo de la encuesta de cierre (4 pasos, barra, mismas escalas): armar el plan (rol, SEQ de activación y de continuidad), el día (SEQ de interacción), tu +1 de confianza (¿le pedirías el próximo plan? y SUS con «prefiero saltarme») y para cerrar (dos textos opcionales y dos autorizaciones). Enunciados de SEQ y SUS iguales a `retro.html`; cada SEQ admite «no participé». «Prefiero saltarme estas frases» va arriba de las diez frases, no al final (1.1.1). No toca `sintonia.js` ni `FRONTEND_VERSION` (consola congelada; la rama `aviso-v3` ya usa la 2.18.0).
- **Decisión (José, 4/12, después de ver datos de E1):** los grupos en modo prueba cuentan y se marcan. El panel los incluye (`grupos_prueba` cuenta, `grupos_prueba_ids` los lista) y `registrar_cambio` también les pone versión. Texto del panel ajustado. Pendiente 70.
- Mismo cambio en el aviso de «Modo prueba activo» de la consola (`mago.html`, solo texto, sin subir versión) y en `n8n/PARADA-y-RELOJ.md` §4: los grupos de prueba que cuenten se agregan a `grupos_contados` en la Config de la parada. Prompt maestro v3.8 en el Proyecto (`claude/prompt-maestro-v3.8.md`).

### 2026-12-03 · Motor E1.5: P3 corrido (sin pasar) e Intérprete v0.3 en n8n
- P3 en el editor, 3 corridas (n = 0): `listo = false`; la causa son errores de la llamada a Gemini (5–11 de 44), no lecturas fuera de lista. Detalle en `n8n/CHANGELOG.md`.
- Intérprete v0.3 (`thinkingLevel = low`), 15 s y reintento, publicados en n8n con huellas iguales. Toca 56 y 48.
### 2026-12-03 · Motor E1.5: ajustes del 3/12 e Intérprete v0.2 en n8n (Gemini)
- 10 flujos publicados y P3 en borrador, interruptores apagados (traspaso `2026-12-03-motor-ajustes`); huellas iguales al repo. Detalle en `n8n/CHANGELOG.md`.
- Toca 48, 49, 56 y 59. Falta P3 en el editor (José) y la comprobación de `n8n/IMPORTAR-ajustes-3-12.md` §3. Verificación técnica (n = 0).
### 2026-12-03 · Motor E1.5: arreglos del verificador, d3.3 y plan 1 al crear el grupo (cierra 69)
- `req_id` fijo por mensaje en `SW · Enviar mensaje` (W0, W1 y W3) y desempate de W3 con 2 h propias desde `/empate` (`cierre.js` v0.2). Detalle en `n8n/CHANGELOG.md`; importar con `n8n/IMPORTAR-ajustes-3-12.md`.
- Decisiones del equipo (3/12): d3.3 = mínimo de 10 acciones, desempate de 2 h y plan 1 al crear el grupo con los inscritos (49, apagado). Toca 59 y 49.
- Verificación técnica (n = 0): pruebas del motor ✓, sin bloqueos.
### 2026-12-03 · Motor E1.5: Intérprete v0.2, verificador, guion de T3 y migración lista
- Intérprete v0.2 (caso sensible 28 del banco P3) y dos arreglos del verificador independiente (sin bloqueos, 4 importantes) para importar con `n8n/IMPORTAR-interprete.md`. Pendiente nuevo 69 con los otros dos.
- `n8n/PRUEBA-T3.md` (pendiente 55) y migración v0.2 con `n8n/conector/migrar.sh` (pendiente 51). Aviso v3 en la rama `aviso-v3` (pendiente 40). Opciones de d3.3 y del 25 en el Proyecto.
### 2026-12-03 · Motor E1.5: `/evento` importado a n8n por Gemini, apagado
- `SW · Enviar evento` publicado con `activo = false`, W3 conectado a él (solo ese nodo) y `SW · Respuestas al evento` en borrador; huellas iguales al repo (traspaso `2026-12-03-motor-evento`). Detalle en `n8n/CHANGELOG.md`.
- Verificación técnica sin WhatsApp (n = 0): con el interruptor apagado sale el mismo aviso de ola.D6. Falta la prueba HTTP del webhook (José). Toca el pendiente 52.
### 2026-12-03 · Motor E1.5: columnas de `/evento`; «Available in MCP» se queda encendido
- 7 columnas de texto en `e15_planes` para `/evento` (`n8n/IMPORTAR-evento.md` §1). Verificado en el store de la página: 33 columnas.
- «Available in MCP»: Claude lo apagó en 27 flujos y lo volvió a encender el mismo día. Decisión del equipo: no hace falta, porque el único cliente MCP es Gemini y lo necesita para editar. Estado de n8n igual al de antes (28 con MCP; 21 publicados; `SW · Reloj` sin publicar). El pendiente 60 queda solo con archivar flujos de prueba.
### 2026-12-03 · Motor E1.5: `/evento` y `/asistencia` construidos y apagados
- `SW · Enviar evento` y `SW · Respuestas al evento` (nuevos), W3 los llama; servicio de eventos v0.2. Apagados: hoy W3 avisa igual que antes (ola.D6). Detalle en `n8n/CHANGELOG.md`; importar con `n8n/IMPORTAR-evento.md` (Gemini).
- Crear grupo ya estaba construido (`SW · Crear grupo`, pendiente 63). Lo demás que sale por una persona es por decisión (d4.1).
- Toca el pendiente 52. Verificación técnica sin WhatsApp (n = 0): 22 ✓ y 20 ✓.

### 2026-12-02 (23:40) · Motor E1.5: ajustes de nodo devueltos a n8n (cierra 68)
- Gemini devolvió 60 de 62 ajustes de nodo («Always Output Data», «Execute Once», «On Error», reintentos) en 11 flujos (1/12; traspaso `2026-12-01-motor-e15-ajustes-n8n`). 58 en lo publicado de 10 flujos y 2 en el borrador de `SW · Reloj`, que sigue sin publicar.
- Claude aplicó los 2 que faltaban en el editor (2/12): `SW · Intérprete` · Config con «Execute Once» (publicado, versión `claude · aod-2026-12-02 · ajustes de nodo`) y `P3 · Banco del Intérprete` · nodo `SW · Intérprete` (solo borrador, es un flujo de prueba).
- Huella con ajustes: `n8n/qa/huella.js --ajustes` imprime los ajustes de cada nodo según el repo. Pasada en el navegador (solo lectura del store, sin `/rest/`, n = 0): 354 de 354 ajustes iguales al repo en el borrador de los 22 flujos que los tienen y en lo publicado de los 18 que están publicados. Código: igual al repo salvo las 3 diferencias aceptadas (`SW · Intérprete` 2 nodos, E15-00 «Armar evento», E1.5-01). Cierra el 68 y toca el 62.
- Para decidir: E15-00 tiene 2 grupos en `grupos_permitidos`; se dejó igual.

### 2026-12-01 (22:40) · Motor E1.5: pruebas del equipo, bloque 1 en pausa
- PZ5 repetido (1/12, n = 1): 2 cambios de voto en una encuesta vieja, reenviados por el filtro, sin fila en `e15_entrada`. Grupo del equipo reanudado (22:01). Pendiente 58.
- W1 por el formulario «Plan creado» no publica: se detiene en «Leer encuestas». Causa: n8n perdió «Always Output Data» en unos 45 nodos de 10 flujos al publicar la ola (la huella del paso 6 solo mira los nodos Code). Pendiente nuevo: 68. José decidió no tocar n8n hoy.
- El formulario «Pausa del grupo» tiene en n8n otro `webhookId` que `n8n/flujos/sw-pausa-grupo.json` (el enlace se lee del editor).

### 2026-12-01 (21:50) · Backend 2.12.0 desplegado
- José desplegó el backend 2.12.0 en Apps Script (1/12). Tag `backend/v2.12.0` después del push. Toca el pendiente 62.

### 2026-12-01 (21:45) · Pitch y POP: reunión con Sebastián; cartón a producción
- Reunión con Sebastián (1/12, opinión experta, n = 1): sin decisiones que cambien el producto; recomendaciones para el discurso (por qué un grupo del plan) en `claude/reunion-sebastian-2026-12-01.md` (Proyecto). Suma al pendiente 29.
- Pendiente nuevo: 67 (invitación a la sustentación del 12/12, vía Néstor).
- Pendiente cerrado: 4. Los imprimibles de cartón se enviaron a producción el 1/12 (José).

### 2026-12-01 (21:50) · Estado: decisiones del 30/11 que solo estaban en el Proyecto
- Cerrar E1 con un plan del operador de Cali y parar; relay B3 adelantado (José, 30/11, 21:55). Toca los pendientes 31 y 38 y `estado/decisiones.md`.

### 2026-12-01 (00:00) · Marca: sin etiquetas «Piloto»
- Fuera las etiquetas «Piloto en Cali» (barra del home), «Piloto en curso» (tarjeta del menú del equipo, vía `home.json`), «Piloto · Cali» (inscripción y unirse) y «Piloto con IA» (arranque). En inscripción y unirse la etiqueta solo aparece como «Ensayo» en modo prueba. `tools/home.py` omite la etiqueta de una tarjeta si viene vacía. Decisión de José (30/11): no se vuelven a poner.

### 2026-11-30 (noche, 23:58) · Piloto: arranque con el saludo del isotipo
- `piloto/arranque.html`: el glifo de la portada pasa a SVG en línea con cuerpo y brazos, y corre `piloto/assets/marca/saludo.js` una vez después de la caída (como el home), solo si se ve y sin movimiento reducido.
- Corrección (30/11, 23:55): el commit anterior no llevaba el saludo (se copió una versión vieja); este sí.
- Pie: «Menos vueltas, / más plan.» siempre en dos líneas (cortadas por la coma).
- El logo de la barra lleva al home (`../`); antes abría la inscripción sin condición («Usa el enlace que te envió el equipo»).

### 2026-11-30 (noche, 23:55) · Piloto: arranque con «Qué entiende y qué no»
- `piloto/arranque.html`: la sección de palabras suma «Sí hace» (cuenta votos y confirmaciones, manda recordatorios, llama a una persona con HUMANO) y «No hace» (preguntas o charla libre, notas de voz ni fotos, chats privados ni otros grupos, decidir por el parche). El Intérprete sigue apagado (estado/motor.md).

### 2026-11-30 (noche, 23:50) · Piloto: arranque más corto, ola continua y «Crear mi grupo» fijo
- `piloto/arranque.html`: titular «Sintonía, en automático.» en dos líneas y más chico; la ola naranja es una pista que se repite (antes se partía); barra fija abajo con «Crear mi grupo» hacia la inscripción de E1.5 (`index.html?exp=E2&origen=arranque`).

### 2026-11-30 (noche, 23:45) · Marca: favicons con el isotipo nuevo
- `favicon.svg`, `favicon.ico` (16, 32 y 48), `apple-touch-icon.png` y `icon-192/512.png` salen de `piloto/assets/marca/isotipo.svg` (antes, el glifo viejo). Los íconos de pantalla de inicio van sobre campo mostaza, con el isotipo al 80 % (zona segura de los íconos adaptables); el manifiesto los marca `any maskable` y pasa a mostaza.

### 2026-11-30 (noche, 23:40) · Piloto: página de arranque para inscritos (E1.5)
- `piloto/arranque.html` nueva, en el mundo del POP v3 (Resonancia) sobre la capa de frontend 2.17.0: «Tu parche prueba a Sintonía en automático», 3 pasos, palabras que entiende el motor y datos en una línea. Textos de la bienvenida opción A y del aviso v3.
- Sin enlazar y con `noindex`; no toca encuestas ni instrumentos. El botón del aviso apunta a `aviso.html` (v2 hasta publicar v3, pendiente 40).

### 2026-11-30 (noche, 22:50) · POP y home: artes de cartón v3, QR con origen y copy sin «3 a 6»
- Artes de cartón (tótem triangular 40×185, cubo 40×40 y panel 30×100) armados en Affinity sobre las plantillas de Universo de Cartón; viven fuera del repo (`Escritorio/Sintonia POP/Carton 1-12`, v3). QR nuevos `qr-cubo` y `qr-panel` en `tools/qr-pop.py` y `docs/pop/`.
- Home: «tu +1 de confianza en el WhatsApp de tu parche», nota «Solo mayores de 18» y la pregunta frecuente sin el rango 3 a 6. `.gitignore` deja fuera los .ai, .af, .pdf y .jpg de `Brand assets`.
- Pendiente 4 al día. Decisión del equipo (30/11): las piezas no dicen el tamaño del parche.

### 2026-11-30 (noche, 21:15) · Motor E1.5: ola del 29/11 publicada en n8n e igual al repo
- n8n: José publicó la ola en el orden del traspaso `2026-11-29-motor-ola-tarde` con el asistente de n8n; `SW · Reloj` sigue sin publicar. Claude comparó lo publicado con `gh/main` en el navegador (24 flujos, nodos Code iguales salvo las diferencias aceptadas; verificación técnica, n = 0). Pendiente 62.
- Falta: confirmar backend 2.12.0, apagar «Available in MCP» a mano (pendiente 60) y sacar el grupo del equipo de la pausa. Recorrido de pruebas y paso a paso del Config del relay para la migración: `claude/prueba-e15-recorrido.md` (Proyecto).

### 2026-11-30 (noche) · Motor E1.5: repo y n8n en la misma versión, banco del Intérprete y Revisor del 2235
- Comparados los nodos Code de los borradores de n8n con `gh/main`: 57 iguales byte a byte y 9 en lógica. Herramienta nueva `n8n/qa/huella.js` (huella exacta y huella de lógica, sin comentarios ni espacios), para no depender del sha exacto.
- n8n: W3 · «Normalizar entrada» (estaba en la versión del 28/11) corregido en el borrador; lo publicado no cambió.
- Repo: tres versiones de n8n que eran mejores pasan al repo: Cerrar de `SW · Redactar`, «Pedir plan» de W1 sin `opciones.js` (no lo usaba) y detalles equivalentes de `continuidad.js` y `persona.js`. `revisar-flujos.py` registra «Pedir plan» como nodo sin salida al grupo. Pruebas sin red ✓; `construir-todo.py --revisar` ✓.
- Verificación técnica (n = 0): el banco `prueba.P3` del Intérprete no pasa (caso sensible 28); `interprete` sigue apagado. «Resumen del Revisor» de `2235`: 15 de 15 malos rechazados, 1 de 3 buenos aprobados. Detalle: `estado/motor.md` §4 (filas 62, 56 y 45).

### 2026-11-30 · Casa: filas del §4 cortas y Proyecto sin duplicados
- 14 filas del §4 de más de 60 palabras quedan en 40 a 50; el texto completo pasa a `estado/motor.md` §4. Ningún pendiente cambia de estado ni de frente en el tablero.
- Proyecto: 9 documentos archivados con copia en el repo, en git o en el Mac salen del Proyecto; `claude/archivo.md` v5 dice dónde queda cada copia.

### 2026-11-30 · Casa: estado liviano y cierre en un comando (forma de trabajo 3.0)
- `ESTADO.md` de unas 8.600 a 3.700 palabras: §0 con tope de 250 palabras y 10 viñetas, §4 en tres tramos (Ahora, Siguiente, Estacionado). El detalle se movió sin cambios a `estado/motor.md`, `estado/decisiones.md` y `estado/detalle.md`; filas 62 y 63 con lo de la copia del Proyecto (29/11, noche).
- `tools/revisar-estado.py` (también en «Home al día»), `tools/cierre.sh` con chequeo de base contra `gh/main` y `estado/plantillas/cierre.md`. `CLAUDE.md`: el remoto es `gh` y la base es `gh/main`.
- Decisión del equipo (30/11): el grupo real de E1.5 entra esta semana, apenas se cierre E1. Pendientes reordenados, ninguno nuevo ni cerrado.

### 2026-11-29 (noche) · Tablero y guía de prueba con la capa 2.17.0; solo woff2 de Graphik
- Tablero (`tools/tablero-plantilla.html`) en el mundo cartel y solo en modo claro; guía `docs/prueba-entrada.html` con Graphik, barra superior y tarjetas suaves.
- Licencia web de Graphik Semibold (Commercial Type, 1 dominio: sintonia.my; detalle en el Proyecto, `claude/licencia-graphik.md`). Se quita el TTF de escritorio del repo; las páginas cargan solo el woff2.

### 2026-11-29 (noche) · Frontend 2.17.0: capa de marca publicada, titulares en Graphik, barra superior y textura
- **Se rompe el congelamiento del 26/11 por decisión del equipo (José, 29/11, noche):** cambio solo visual. Mismos textos, pasos, campos y lógica; el modo tarjetas sigue apagado.
- Se publica la capa de marca del 29/11 (`piloto/assets/marca.css`, antes propuesta) y se extiende a la consola del mago, el panel y el mapa de investigadores.
- Titulares en Graphik Semibold (`Brand assets/`, woff2 con el TTF de respaldo) en lugar de Kanit, en la landing y en las 8 páginas del piloto; el texto sigue en Inter. Solo hay peso 600, sin negritas falsas.
- Barra superior fija: en la landing, noche con el logo papel, «Así queda un plan», «Así participas», «Mi grupo» y la acción en mostaza (reemplaza la barra de la portada); en el piloto, esmerilada sobre el papel.
- Textura: grano fino en cada campo de color (claro sobre noche y vitral), ondas quietas alrededor del glifo de la portada y grano en la barra de la consola.
- Logos actualizados en `piloto/assets/marca/logo-noche.svg` y `logo-papel.svg` desde `Brand assets/`.
- Aviso de privacidad con el estilo de la inscripción y la encuesta: portada mostaza y una tarjeta por sección (mismo texto, versión `v2-2026-11`).
- Más aire a los lados: 20–32 px en el piloto y 20–64 px en la landing (antes 16 px).
- Verificación técnica (n = 0): landing y 8 páginas en 1280 y 390 px, sin desborde horizontal ni errores de consola, sin datos del backend.
- Validez: las mediciones de E1 con 2.16.0 y con 2.17.0 se separan por `consola_version` (riesgo O3).

### 2026-11-29 (noche) · Integra el traspaso de Gemini `2026-11-29-motor-ola-tarde`
- La ola del 29/11, tarde, quedó en n8n en borrador (10 flujos, tabla `e15_senales` y columnas nuevas), con el código igual al repo; ids en `n8n/motor/instancia.py`. Segunda vuelta: `SW · Aceptación` y `SW · Enviar a una persona` también en borrador. Faltan publicar desde el editor, el relay en el servidor y el backend 2.12.0. Detalle: `n8n/CHANGELOG.md`; pendiente 62.

### 2026-11-29 · Marca: titulares en Kanit
- Los titulares de cartel del home y de las páginas de participantes (`--f-cartel`) pasan de Archivo condensada (75–88 % de ancho, peso 850) a Kanit (Google Fonts, pesos 700–800). Interlineado de 0,9 a 1 y tamaño de portada en el celular algo menor, para que Kanit (más ancha) quepa sin cortes.
- Archivos: `index.html`, `piloto/assets/marca.css` y el enlace de fuentes de `piloto/aviso`, `index`, `plan`, `retro` y `unirse`. El DS 3.0 (Archivo) y la consola del equipo no cambian. Solo cambia cómo se ven: sin cambios de texto ni de comportamiento.

### 2026-11-29 (tarde) · Motor E1.5: aviso de entrega del relay, crear grupo y backend 2.12.0 en el repo
- Decisiones del equipo ola.D1–ola.D8 (`ESTADO.md` §0). Todo en el repo, inactivo, sin importar ni instalar (n = 0). Detalle: `n8n/CHANGELOG.md`.
- **Backend 2.12.0** (sin desplegar): `view=miembros_relay` también responde en `reclutando`, solo con quien organiza (aceptación sola, ola.D8). QA 148 ✓.
- Relay de salida v0.3 (aviso de entrega, crear grupo, a quien organiza sin grupo) y filtro v0.4 (`GRUPOS_ARCHIVO`). Guion `n8n/PRUEBA-grupos.md`. `/horario` sin acuerdo en W3 (`n8n/motor/horario.js`). Contexto temporal con señales sin texto (`n8n/motor/senales.js`), apagado. Pendientes 62, 63, 65 y 66 nuevos.
### 2026-11-29 · Home: el saludo del glifo pasa por Interstate
- En la pose cruzada, los brazos toman la posición de `Brand assets/Interstate.svg` (su forma visible, con el trazo que la adelgaza): el hombro derecho baja y el izquierdo sube; a mitad de camino forman una sola línea.
- Solo se mueven los brazos: el cuerpo de la S queda fijo y las esquinas superior derecha e inferior izquierda no cambian nunca. Cuando un hombro se corre, la punta de la S se alarga recta y la base del brazo entra limpia a la silueta.
- Los roces se ubican donde las formas se tocan de verdad: palmas al 27 % del camino de ida y dorsos al 73 % del de vuelta. Mismo uso en la portada: una vez, sin loop. Revisión en `/marca/logo-animado/`.

### 2026-11-29 · Home: el glifo saluda una vez
- Nuevo movimiento del isotipo: los contraformas de la S son brazos que se rozan palma con palma al cruzarse y dorso con dorso al volver, en un solo movimiento continuo; en reposo la S es idéntica a `piloto/assets/glifo.svg`.
- El movimiento vive en `piloto/assets/marca/saludo.js`. La portada lo reproduce una sola vez, sin loop, unos 3,3 s después de cargar (cuando la entrada del glifo terminó) y solo si el glifo está a la vista; con movimiento reducido no se mueve.
- Página de revisión con línea de tiempo, cámara lenta y prueba de tamaños: `/marca/logo-animado/`, enlazada en «Documentación» del menú del equipo.

### 2026-11-29 · Motor E1.5: resto importado a n8n (Gemini), bloque B apagado
- Gemini importó por MCP `n8n/IMPORTAR-resto.md`: bloque A publicado, bloque B en borrador y apagado, tablas `e15_pulso` y `e15_aceptacion`; ids en `n8n/motor/instancia.py` y JSONs regenerados (traspaso `2026-11-29-motor-e15-importar-resto`, verificación técnica, n = 0).
- Pendiente 61 cerrado; 38, 49, 55 y 56 actualizados. Detalle por flujo: `n8n/CHANGELOG.md`.

### 2026-11-29 · Motor E1.5: resto construido en el repo y backend 2.11.0 en main
- Bloques `resto.A1–A8` y `resto.B1–B5` del motor en el repo, inactivos y sin importar (n = 0): Intérprete, pulso d6, guarda de d4.4, Config de la parada con d3, W1 por ronda, aceptación, envío a una persona y relay de salida v0.2. Detalle y sha: `n8n/CHANGELOG.md`.
- Para importar: `n8n/IMPORTAR-resto.md`; cobertura por código y tipo de mensaje: `n8n/COBERTURA.md`. Pendiente 37 cerrado; 36, 48–50, 56 y 59 actualizados; 61 nuevo (importar).
- Ámbito `resto` en `docs/convenciones.md`; `tools/revisar-datos.py` ya no toma un sha-256 por teléfono.

### 2026-11-29 · Néstor aprobó d3–d6 y tablero por épicas del roadmap
- Néstor aprobó las propuestas del equipo de `claude/nestor-d3-d6.md` (lo informa José, 29/11): d3 = B, d4 (d4.1 = A, d4.2 = B, d4.3, d4.5 = A), d5 (aviso v3) y d6 = A. Ética del aviso v3 = A: la frase sobre la IA va en la bienvenida de E1.5 (José, 29/11; pendiente 46). El deck para Néstor sigue (pendiente 57).
- W0 publicado en n8n con esa bienvenida (versión `b740d385`, igual al repo; n = 0) y `n8n/agentes/bienvenida.md` con la decisión vigente. Pendiente 46 cerrado. Detalle: `n8n/CHANGELOG.md`. Queda por proponer el mínimo de acciones (d3.3). Pendiente 26 cerrado; nuevos 59 (cargar lo aprobado en el motor) y 60 (ordenar los flujos de n8n, que estaba solo en §0).
- Tablero: roadmap en 8 etapas y 19 épicas por frente con sus tareas hechas (61 de 107 al 29/11), épica por pendiente y dos chequeos nuevos de la casa (pendientes sin épica, retirados sin pasar a «hechas»). Capa curada auditada: niveles mal escritos en 51–53 y 58, decisiones y plan rehechos.

### 2026-11-29 · Motor E1.5: paso 3, W1 publicado y guion de W1 y eventos
- W1 y `SW · Redactar` publicados en n8n; `link()` sin `URL` (el sandbox de n8n no lo trae) en W1–W5 del repo. §6 de `n8n/PRUEBA-E2E.md` corrido (n = 1). Pendientes 48, 54 y 56.
- CV1 parcial (una votante): la hora es la del voto; `entrada.js` v0.8 la toma en ms, sin importar. Sin pausa llegaron todos los cambios de voto (pendiente 58). Detalle: `n8n/CHANGELOG.md`.

### 2026-11-29 · Relay del conector: filtro v0.3 y salida v0.1 en el servidor, apagados
- Filtro v0.3 sin `SECRETO` ni `pid` y salida v0.1 en pausa en `/root/sintonia-relay/`, sha igual al repo; nada cambia en el grupo (n = 1, verificación técnica). Pendiente 38.
- Vuelta atrás probada en seco (v0.1 en `/root/sintonia-filtro.v0.1/`). Detalle: `n8n/relay/filtro/README.md`, `n8n/relay/salida/README.md` y `n8n/CHANGELOG.md`.

### 2026-11-29 · Motor E1.5: paso 2, pausa del grupo encendida y PZ1–PZ8
- E15-00 v0.7 y `SW · Enviar` publicados en n8n con la pausa encendida; PZ1–PZ4 y PZ6–PZ8 ✓ (n = 1), PZ5 ✗. Pendientes 51 y 58 (nuevo).
- 13 nodos de n8n llevados al `onError`/`alwaysOutputData` del repo. Detalle: `n8n/CHANGELOG.md`.

### 2026-11-29 · Motor E1.5: paso 1 de la activación en n8n (hojas publicadas y ES2)
- `parada.js` v0.2 en n8n; cruce, pausa, escalamientos y parada publicados como «claude · paso1», sha igual al repo; ES2 ✓ (n = 0). Pendiente 56.
- Ruta de los formularios v2.2 en `options.path`: corregida en n8n, falta en el repo. Detalle: `n8n/CHANGELOG.md`. Pendientes 51 y 56.

### 2026-11-29 · Motor E1.5 en n8n (reloj, parada, pausa) y cuadre de votos en la parada
- Traspaso de Gemini `2026-11-29-motor-reloj-parada` integrado: W1–W5 y los flujos de reloj, parada, pausa y escalamientos en n8n, inactivos; RL1–RL2, ES1, PA1–PA2 y OP1 ✓ (n = 0). Pendientes 55 y 56.
- `parada.js` v0.2 (dec. equipo, 29/11): cuadre de votos, 31 ✓, sin importar. `claude/nestor-d3-d6.md` con d3.6 y el mínimo de acciones. Pendiente 26.
- `n8n/PARADA-y-RELOJ.md` v0.2: cupo revisado, `reloj.R2`, `reloj.R3` y orden de activación (§5.1). Pendientes 51, 55 y 56.

### 2026-11-28 (noche, 23:11) · Conector con s1-c aplicado (CVE-2026-48063)
- Evolution corre con `sintonia/evolution-api:2.3.8-s1` (Docker Manager de hPanel, `pull_policy: never`); filtro de entrada intacto. Detalle y vuelta atrás: `n8n/CHANGELOG.md`.
- Pruebas de `n8n/conector/README.md` §3 en el grupo del equipo (n = 1): 4 de 4; el voto, con el flujo de prueba y no con el motor. Pendiente 53.

### 2026-11-28 (noche) · Decisiones del equipo, /en_casa solo plantilla y traspaso de Gemini (Redactor v0.4 y tablas)
- d2 cerrada: E1 se cierra con los hallazgos de Cali a Claude antes del miércoles 2/12 y una manifestación explícita de fin de pruebas. Pendiente 31.
- `redactar.js` v0.5: `/en_casa` solo plantilla (`piso_seguridad`); banco en 12 tipos, 240 entradas; 50 de 50 ✓, sin importar. Pendiente 45.
- Traspaso de Gemini `2026-11-29-motor-redactar-v04-tablas` integrado: `SW · Redactar` v0.4 en n8n (sha igual al repo), banco `2235` leído (n = 0) y tablas de los pendientes 51, 55 y 56 creadas.
- «Sin historial» definido (se borra al terminar el ciclo); paso 14 de `prueba.P1` explicado; con Néstor, deck HTML (pendiente 57). Pendientes 26, 39, 44 y 57.

### 2026-11-28 · Motor E1.5: backend 2.11.0 en rama, relay de salida y paquete para Néstor
- Backend 2.11.0 en `claude/backend-motor-2.11`, sin desplegar: `view=motor`, `crear_plan` y `cerrar_reclutamiento` del motor, `view=miembros_relay` (147 ✓). Pendiente 37.
- Relay: salida v0.1 (`n8n/relay/salida/`, relay.R4–R8, 33 ✓) y filtro v0.3 con relay.R1, sin desplegar. Pendiente 38.
- Proyecto: `claude/nestor-d3-d6.md` y aviso v3 reescrito con el punto de ética de la bienvenida. Pendientes 26, 40 y 46.

### 2026-11-29 · Motor E1.5: reloj único, registro de escalamientos, parada al 40 % y /opcion_n (d4 = B)
- Decidido (equipo, 28/11, noche): reloj único cada 30 min, la parada pausa y avisa, `/opcion_n` sin el «por qué» y formulario al cerrar cada escalamiento. Pendientes 26 y 55.
- `SW · Reloj`, `SW · Escalamientos` y `SW · Parada E1.5` nuevos; W1–W5, `SW · Enviar`, `SW · Avisar revisor` y `SW · Pausa del grupo` regenerados. Sin importar, n = 0. Detalle en `n8n/PARADA-y-RELOJ.md`.

### 2026-11-29 · Motor E1.5: W2, W4 y W5 v2 y traspaso de Gemini (banco Flash, cruce en W1)
- `continuidad.js` v0.1 y `construir-continuidad.py`: W2, W4 y W5 con textos de la consola 2.16.0 y encuestas nativas (38 ✓), sin importar. Pendiente 55 (nuevo).
- Gemini (29/11, `2026-11-29-motor-banco-flash`): cruce de agendas v0.2 conectado a W1, `unit: seconds` y Revisor en Flash en n8n, inactivos; banco `2235` sin leer. Pendientes 45 y 54.

### 2026-11-28 · Motor E1.5: /confirmado en una llamada y pausa del grupo (repo)
- `redactar.js` v0.4: `/confirmado` con una llamada al Redactor y un Revisor, todo o nada (49 ✓). Pendiente 45.
- Pausa del grupo construida y apagada: `pausa.js`, `entrada.js` v0.7, E15-00, `SW · Enviar` y `SW · Pausa del grupo` (`n8n/PAUSA-grupo.md` v0.2). Pendiente 51.
- Sin importar a n8n (lo tenía Gemini). Detalle en `n8n/CHANGELOG.md`.

### 2026-11-28 · Decisiones del motor E1.5: modelo único y pausa del grupo
- Equipo: Redactor y Revisor en `gemini-3.8-flash`, sin control con Pro (`n8n/agentes/contrato.md` §7.1); `pausa.P1–P3` = (a) (`n8n/PAUSA-grupo.md` §6). Pendientes 45 y 51.
- Propuestas para Néstor: d3 = B por etapa, d4 = tabla recomendada (pendiente 26). Plan por olas en el artifact «Roadmap del motor E1.5».

### 2026-11-28 · Integrado el traspaso de Gemini ag.F1: redactar.js v0.3
- `redactar.js` v0.3 (30 s, `/confirmado` en tres mensajes, `tipo_parche`) y `SW · Redactar` en n8n, inactivo, con el mismo sha que el repo. La cuota que se agotó es el límite diario del Revisor (250 peticiones). Pendiente 45.
- Decidido (equipo, José): `/confirmado` en una llamada con tres textos, banco por partes, `tipo_parche` desde el backend nuevo (pendiente 37). Ping de Evolution apagado.

### 2026-11-28 · Creación automática de los grupos de E1.5: diseño y decisiones
- `n8n/PLAN-grupos.md` v0.2: opciones A, B y C; decidido B con respaldo por enlace y `grp.G2–G4` (equipo, José). Recomendación original A, conservada como divergencia.
- Pendientes 37 (cambios de backend para crear grupos) y 48 (`grp.V1–V4`). Ámbito `grp` en `docs/convenciones.md`.

### 2026-11-28 · Motor E1.5: d7 en agenda.js, relay.D1–D2 y pausa por grupo (repo)
- `n8n/motor/agenda.js` v0.2 con d7 y `sw-cruce-agendas.json` regenerado (pendiente 54). Sin importar a n8n.
- relay.D1 (`n8n/relay/pid.mjs`, filtro v0.2, `entrada.js` v0.6, `evento-backend.js` v0.2) y relay.D2 (`n8n/relay/firma.js`), n = 0, sin desplegar (pendiente 38).
- `n8n/PAUSA-grupo.md` v0.1, con `pausa.P1–P3` abiertas para el equipo (pendiente 51).

### 2026-11-28 · Decisiones del motor E1.5 cerradas por el equipo
- `ag.F1-a–c` (`n8n/agentes/contrato.md` §7.1): 30 s y banco con p95 ≤ 30 s; `/confirmado` en tres mensajes como E1; voz media con el tipo de parche como única señal de tono. Sin aplicar todavía en `Config` ni en `redactar.js` (pendiente 45).
- Conector: s1-c ahora y s1-a al salir (`n8n/SEGURIDAD-conector.md`, pendiente 53). `relay.D1` = C, el relay pone el `pid` (`n8n/relay/SPEC.md`, pendiente 38).
- Migración del número: `migracion.m1–m3` = (a) (`n8n/PROTOCOLO-migracion-numero.md` §1, pendiente 51). Aceptación: `d-acep.1–5`, con un máximo de 3 recordatorios (`n8n/agentes/aceptacion.md` §7, pendiente 50).
- `relay.D2` = token firmado (`n8n/relay/SPEC.md` §10). d7: 24 h de anticipación, piso de 2 en el nivel 1, plazo de 24 h en el nivel 2, y el mago lo aplica en Cali (`docs/protocolo-cruce-agendas.md`; `agenda.js` sin ajustar, pendiente 54). d2: un plan caído cuenta como cierre si tiene causa y encuesta; la opción A, B o C queda para el 29 o el 30/11.

### 2026-11-28 · Integrado el traspaso de Gemini: W3 y cruce de agendas en n8n, inactivos
- Gemini por MCP: `W3 · Cierre y salida` actualizado en su lugar y `SW · Cruce de agendas` v0.1 creado, los dos inactivos; el sha de los 10 nodos Code coincide con el repo (traspaso `2026-11-28-motor-importar-w3-agenda`, sin código, n = 0). Pendientes 48 y 54.
- Visto: por MCP, publicar activa el flujo y no nombra la versión; el cruce se apagó enseguida. Falta revisar las tablas de W3 en el editor y apagar «Available in MCP».

### 2026-11-28 · Integrados dos traspasos de Gemini: MCP de n8n funcionando
- Gemini se conecta a n8n por MCP y lista los flujos (solo lectura): 19 flujos, 6 activos. Traspasos `2026-11-28-motor-listar-flujos-n8n` y `2026-11-28-n8n-listar-flujos-mcp`, sin código.
- ESTADO §0 y §1: la conexión ya funciona; «E1.5 · Prueba Evolution (ping)» activo y fuera del registro, por apagar o justificar (José).

### 2026-11-28 · Integrados el cierre de W3 (Gemini) y el cruce de agendas
- `n8n/motor/cierre.js` y `n8n/flujos/w3-cierre-y-salida.json` desde la rama de Gemini, 14 de 14 ✓ (pendiente 48); sin importar a n8n.
- `SW · Cruce de agendas` v0.1 y `docs/protocolo-cruce-agendas.md`, que habían quedado sin commit en el Mac; pendiente 54 y decisión d7.
- ESTADO §0: la conexión MCP de Gemini con n8n aún no funciona (falta el token, José).

### 2026-11-28 · n8n en vivo, s1-c construida y Gemini con acceso completo a n8n
- En n8n: `SW · Redactar` v0.2 (inactivo), banco de 260 casos corriendo y `E15-00` v0.6 publicado con `backend_eventos = false` (pendientes 45 y 48). Detalle en `n8n/CHANGELOG.md`.
- Conector: swap de 4 GB en el VPS e imagen `sintonia/evolution-api:2.3.8-s1` construida, sin aplicar (pendiente 53). El primer intento sin swap reinició Evolution unos 6 min.
- `docs/protocolo-gemini.md` v1.1 y `GEMINI.md`: Gemini con acceso completo a n8n por MCP (dec. José, 28/11), con bloqueo de una sola sesión (`.gemini/n8n-en-uso.md`), versión nombrada y sha por nodo en el traspaso.

### 2026-11-28 · Casa: protocolo de Gemini para tareas laterales
- `GEMINI.md` y `docs/protocolo-gemini.md` v1.0: Gemini lee el §0, trabaja en su rama `gemini/<id>` o en borradores privados y deja un traspaso; Claude lo integra y cierra.
- `.gemini/settings.json`, `.geminiignore` y plantilla del traspaso; contexto, borradores y copias de trabajo fuera del repo (`.gitignore`).
- Enlace en la tarjeta «Documentación» del home.

### 2026-11-28 · Motor E1.5: conector parchado, SW · Redactar v0.2 y eventos al backend
- `n8n/conector/` v0.1 (s1-c, pendiente 53): arreglo de Baileys rc12 traído a rc.9 y sin los disparadores `requestPlaceholder` y `onDemandHistSync`; `prueba-cve.mjs` 5 de 5 con el parche y 1 de 5 sin él; Evolution compila (n = 0). `SEGURIDAD-conector.md` v0.2.
- `SW · Redactar` v0.2 con el flujo de errores; las decisiones `ag.F1-a–c` con opciones en `n8n/agentes/contrato.md` §7.1 (pendiente 45).
- E15-00 v0.6 con `n8n/motor/evento-backend.js` v0.1 (15 casos ✓): eventos del grupo a `evento` con `req_id`, apagado por defecto y sin `pid` (`relay.D1`); guion de W1 en `n8n/PRUEBA-E2E.md` §6 (pendiente 48).

### 2026-11-28 · Motor E1.5: seguridad del conector y Revisor con plantilla (44, 45, 53)
- `n8n/SEGURIDAD-conector.md` v0.1: sin versión estable de Evolution con Baileys rc12+; opciones `s1-a–c` para el equipo (pendiente 53).
- `n8n/motor/redactar.js` v0.2: el Revisor ve la plantilla de E1; banco v2 con `/en_casa` y 8 errores de forma (pendiente 45). n = 0.
- Paso 14 de `prueba.P1`: diagnóstico desde el código de Evolution en `n8n/PRUEBA-E2E.md` (pendiente 44).

### 2026-11-28 · Motor E1.5: servicio de eventos con Baileys (pendientes 52 y 53)
- `n8n/eventos/` v0.1: dispositivo vinculado aparte de Evolution que solo crea eventos de WhatsApp y cuenta respuestas con seudónimo; 17 de 17 ✓ sin WhatsApp (n = 0). Envío real: pendiente 52.
- Evolution 2.3.8 no tiene ruta de eventos y trae Baileys rc.9, con CVE-2026-48063: pendiente 53. Detalle en `n8n/CHANGELOG.md`.

### 2026-11-28 · Motor E1.5: W1 v2 con los textos de la consola y encuesta nativa
- `n8n/motor/opciones.js` v0.1 y W1 v2 (`n8n/motor/construir-w1.py`): la secuencia de la consola 2.16.0 (opciones, día y encuesta nativa), `publicar_plan` antes de enviar (`n8n.B5`), `req_id` y Redactor opcional; 39 casos ✓, guardado en n8n inactivo (n = 0).
- Los votos se quedan en n8n y el backend recibe la decisión de la ronda en W3, como en E1 (`votar` no se usa en WhatsApp); queda en `n8n/PRUEBA-E2E.md` §1.2 y en el pendiente 48.

### 2026-11-28 · Motor E1.5: encuestas nativas de WhatsApp y protocolo de migración del número
- Con aprobación de Néstor (28/11), `SW · Enviar` manda encuestas nativas (`sendPoll`) además de texto: valida de 2 a 12 opciones, sin repetidas ni corchetes, y guarda cada encuesta con las huellas de sus opciones en la tabla nueva `e15_encuestas`. Lógica en `n8n/motor/encuesta-enviar.js` v0.1 (`prueba-encuesta.js` ✓, con las encuestas de la consola 2.16.0). Publicado en n8n.
- `n8n/motor/entrada.js` v0.5: lee el voto ya descifrado que manda Evolution 2.3.8 (la selección de quien vota, con un seudónimo de 12 caracteres cuya sal vive solo en n8n, y el conteo de toda la encuesta, sin quién). 65 casos ✓, publicado en n8n con el mismo sha-256 que el repo.
- Prueba en el grupo del equipo (n = 1, Kathe): la encuesta del motor salió y quedó en `e15_encuestas`; sus 4 cambios de voto (A → A y B → B → ninguno) llegaron en orden. La encuesta que creó Kathe en el paso 14 de `prueba.P1` no dejó fila: por revisar.
- `n8n/PROTOCOLO-migracion-numero.md` v0.1: cómo pasar el motor al número de Sintonía al cerrar E1 (decisiones `migracion.m1–m4`, preparar, migrar, 10 pruebas, devolverse y cerrar). Pendiente 51.

### 2026-11-28 · Motor E1.5: la bienvenida ya no sale al sacar a alguien del grupo
- Sacar a una persona del grupo del equipo disparaba la bienvenida. `n8n/motor/entrada.js` v0.4: solo dispara cuando entra el número de Sintonía (lo busca en `participantsData`, la forma real de Evolution 2.3.8); lo demás se registra sin eco. 49 casos ✓, publicado en n8n y verificado con WhatsApp real (n = 1) → `n8n/PRUEBA-E2E.md` §0.2.
- `docs/prueba-entrada.html`: el paso 20 ahora espera que no llegue nada (pendiente 44).

### 2026-11-28 · Motor E1.5: agentes con Gemini, ensayo de voz y disparadores
- `SW · Redactar` (Redactor → guardas → Revisor → texto o plantilla de E1) con lógica en `n8n/motor/redactar.js` (30 casos simulados ✓), banco de 240 entradas y tabla `e15_mensajes`, en n8n e inactivos. Primera corrida (n = 3): el Revisor rechazó 15 de 15 malos; 10–32 s por mensaje. Pendiente 45 → `n8n/PLAN-pruebas.md` §3.2.
- Ensayo de voz con un plan ficticio (13 de 13 enviados, 6 de 11 del Redactor), flujo de errores publicado y reloj de W2 probado con datos fijados; corregida la conexión de Evolution por defecto en `SW · Enviar` y `SW · Avisar revisor`. Queda una fila de evento de prueba (`PRUEBA-W2-A`) en el backend → `n8n/PRUEBA-E2E.md` §0.1–0.2.
- Grupo nuevo del equipo habilitado en E15-00 (dec. José); `docs/prueba-entrada.html` reordenada para Kathe, con los pasos pendientes arriba y los hechos abajo (pendiente 44).

### 2026-11-28 · Instrucciones del Proyecto v3.7 pegadas (pendiente 42)
- José pegó en el Proyecto la v3.7 y la base de conocimiento §4, con las reglas del 27 y el 28/11, las métricas por fase y el Redactor y el Revisor con Gemini. Pendiente 42 cerrado.

### 2026-11-28 · Métricas por fase fijadas antes de los datos (pendiente 24)
- `docs/metricas-por-fase.md` (dec. equipo 28/11): diagnóstico sin umbral salvo metas y parada; convocatoria = se apuntaron / invitadas; acompañamiento con piso de seguridad; el pagador único cae solo si la señal aparece en E1 y en E1.5.
- Pendiente 24 cerrado. Pendiente 42: v3.7 de las instrucciones y base §4 redactadas; falta revisarlas y pegarlas en el Proyecto.

### 2026-11-28 · Home: portada sin etiqueta y «Qué es» con tono comercial
- Portada: sale la etiqueta «Piloto en Cali» encima del titular, como en el tablero; el dato pasa a la letra chica de «Cómo funciona».
- «Qué es / Qué no es» pasa a tres promesas en una banda oscura: «El parche que ya tienen», «Lugares de Cali, revisados uno por uno» y «Cero apps nuevas», con la letra chica aparte (piloto académico de la Universidad Icesi, solo mayores de 18). Sin afirmaciones nuevas.
- Celular: el carrusel de pasos va de borde a borde; las viñetas ya no se cortan a 16 px del borde izquierdo.
- Detector de diseño: excepción de `cramped-padding` solo para `index.html` (falso positivo medido: 74 px sobre el borde de `.sec`).

### 2026-11-28 · Sesión creativa: reglas antes de los datos y bloqueos
- Reglas de descarte elegidas antes de Cali (dec. equipo 28/11, iguales en E1 y E1.5): el parche donde paga quien organiza se incluye y se marca; el equipo no interviene fuera de la consola y un contacto por fuera se marca; las métricas por fase son diagnóstico, no criterio de parada; un parche excluido se reporta aparte. Falta la lista de métricas de cada fase y llevarlo a v3.7 (pendientes 24 y 42).
- d1 cerrada: Cali confirmó el grupo para E1. La fecha del encuentro se confirma el 29/11.
- Motor: `ag.F1` se retoma con la credencial de Gemini que crea José en n8n. El aviso v3 nombra a Google como proveedor del modelo.
- POP: el equipo ya tiene la plantilla del tótem y el logo vectorial de Icesi; el pendiente 4 sale de bloqueos. d3 y d4 van a Néstor la semana del 30/11.

### 2026-11-27 · Tablero: revisión de diseño
- «Tablero de frentes» pasa a la línea de la marca: ya no hay etiqueta encima del título.
- Excepciones del detector de diseño solo para `tablero/index.html` y su plantilla (`.impeccable/config.json`): el contraste pasa AA en los dos temas (el detector cruza colores de uno y otro) y las celdas de la tabla ya tienen relleno.

### 2026-11-27 · Pendientes heredados al día con el motor con agentes
- ESTADO §3.1 y §4: `n8n.N6` sale de «Ajuste» (cancelado); los pendientes 36 y 39 nombran todo lo que canceló el pivote (`n8n.B1`, `n8n.I4`, `n8n.N6`, `n8n.N25`, `n8n.M3`) y `n8n.B5` queda sin el paso de aprobar.
- Pendiente 38: el relay es el freno de salida sin aprobación humana; la autenticación del webhook, el filtro de grupos y los reintentos pasan del 39 al 38. `n8n/relay/SPEC.md` citaba el pendiente 11 (numeración vieja) y Telegram.
- Pendiente 26, d3 y d4: apuntan a las propuestas de `n8n/PLAN-agentico.md` §3 y §5.2. d6 mide a quien atiende escalamientos, no a quien revisa por Telegram.
- Tablero: notas de 26, 36, 38, 39, 46 y 48 al día (48 pasa de «en espera» a abierto); la acción 5 apunta al ensayo del 28–29/11 y se suman las acciones 13 (d3 y d4 a Néstor) y 14 (credenciales de los modelos).

### 2026-11-27 · Tablero en ASCII puro: las tildes se ven en Safari
- `tools/tablero-html.py` escribe la página solo con ASCII (entidades en el HTML, `\u` en el JS y escapes en el CSS). Safari mostraba «QuÃ©» al abrir el archivo; ahora no depende del charset.

### 2026-11-27 · Tablero: nivel de innovación de cada pendiente
- `tools/tablero-curado.json` gana `niveles` (cimientos, núcleo, adyacente, transformacional, con la mezcla 70/20/10 de *Managing Your Innovation Portfolio*) y un `nivel` en cada pendiente y decisión.
- `tools/tablero.py` cuenta el trabajo abierto por nivel y suma el chequeo «Pendientes sin nivel de innovación»; el tablero muestra la sección «Niveles de innovación», la columna «Nivel» y su filtro.
- Al 27/11: núcleo 7 abiertos (30 %, referencia 70 %), adyacente 10 (43 %, ref. 20 %), transformacional 6 (26 %, ref. 10 %) y cimientos 5, fuera de la mezcla. Es gestión del trabajo, no un resultado (n = 0).

### 2026-11-27 · Cierre del día del motor E1.5 (n = 0)
- En el grupo del equipo funcionan clasificar, registrar sin datos de personas, responder «🧪 Prueba» y avisar al equipo. `prueba.P1`: 13 de 20 pasos ✓.
- Construido y publicado, sin probar todavía: bienvenida automática (eventos de grupo, código en la descripción, `e15_grupos`, W0 con entrada automática). Evolution aún no manda el cambio de descripción.
- Sigue: pasos 13–18 y 20 de `prueba.P1`; después la Ruta A (votos al backend, W1, cierre automático de W3, relojes cortos). Pendientes 44, 48 y 49; backend nuevo después del congelamiento (37).

### 2026-11-27 · Aviso a una persona: probado en el grupo del equipo (n = 0)
- 7:24 p. m.: «HUMANO» de Kathe → fila `escalar · pidio_humano` y, en el mismo minuto, la respuesta «🧪 Prueba» y el aviso «⚠️ Sintonía E1.5…» en el grupo. Paso 19 de la guía marcado como hecho.
- Bienvenida automática: todavía no llega ningún evento de grupo desde Evolution al cambiar la descripción; E15-00 anota los eventos de grupo descartados para diagnosticarlo.

### 2026-11-27 · Avisos al grupo del equipo mientras se prueba (decisión de José)
- `SW · Avisar revisor` acepta un `destino`; E15-00 le pasa el grupo del equipo, así que el aviso de HUMANO, sensible, no entendido y SALIR sale en el mismo grupo sin configurar números. Antes del piloto real se quita el destino y el aviso va a `revisor_wa`. Publicado.

### 2026-11-27 · Bienvenida automática (W0 sin formulario, n = 0)
- Evolution: eventos `GROUP_PARTICIPANTS_UPDATE`, `GROUP_UPDATE` y `GROUPS_UPSERT` activados en el webhook de E15-00 (Claude, en Evolution Manager); los de mensajes, sin cambios.
- `entrada.js` v0.3: los eventos de grupo dan `accion: grupo` con el código `g_` de la descripción (solo el código, nunca la descripción); `prueba-entrada.js` 42 casos ✓.
- E15-00: lee el grupo en Evolution si el evento no trae la descripción, guarda el grupo en la tabla nueva `e15_grupos` (una bienvenida por grupo) y llama a W0. W0 tiene una segunda entrada automática hacia «Normalizar entrada», como el formulario; ya no registra `msg_ingreso` porque todavía no hay plan. `SW · Enviar` toma la URL y la instancia de Evolution de quien llama. Los tres publicados.

### 2026-11-27 · Bienvenida automática: el código del grupo va en la descripción (decisión de José)
- Quien crea el grupo de WhatsApp pone el código del grupo de la consola en la descripción; W0 lo lee al entrar el número. `n8n/PRUEBA-E2E.md` §5.

### 2026-11-27 · Ruta A con formularios temporales que se integran al backend (decisión de José)
- Regla: cada flujo con formulario temporal tiene una segunda entrada automática hacia el mismo nodo «Normalizar entrada»; al abrir el backend se apaga el formulario sin reescribir (`n8n/PRUEBA-E2E.md` §5). W0 y W3 se automatizan ya; W1 espera `crear_plan` para el motor y `view=motor`.
- `ESTADO.md`: pendiente 48 con la regla y pendiente 49 nuevo (quitar el formulario de W1 al abrir el backend).

### 2026-11-27 · Motor E1.5: lo automatizado reemplaza las tareas del equipo (decisión de José)
- `n8n/PRUEBA-E2E.md` §5: los formularios de W0, W1 y W3 pasan a disparadores automáticos (evento de participantes de Evolution, bienvenida → plan, cierre por votos o plazo). Solo quedan en una persona crear el grupo de WhatsApp (`n8n.N16`) y HUMANO.
- Sin tocar el backend: bienvenida automática, votos y eventos al backend, cierre automático. Con un backend nuevo después del congelamiento: `crear_plan` para el motor y `view=motor` (pendiente 37).
- `n8n/GUIA-CONTINUACION.md` §9; `ESTADO.md` pendientes 37 y 48.

### 2026-11-27 · Cierre del día: `prueba.P1` 12 de 18 (n = 0)
- Kathe escribió en el grupo del equipo de 6:36 a 6:44 p. m. (hora de Bogotá). Casos 1–12 bien clasificados: votos («2», «la 3», «TODAS», «NINGUNA»), eventos («ME APUNTO», «LLEGUÉ», «YA EN CASA», «SALIR»), HUMANO, dos sensibles y charla. Cada fila llegó en 1–2 s y ninguna trae texto, nombre ni número. Desde las 6:42 p. m. Sintonía responde en el grupo lo que entendió.
- Faltan los casos 13–18 (stickers, encuesta V1, ubicación, audio, chat privado y otro grupo) y probar el aviso a una persona cuando José ponga `revisor_wa`.
- `ESTADO.md` §0, §1 y pendientes 44 y 48; `n8n/PLAN-pruebas.md`; tablero.

### 2026-11-27 · E15-00 avisa a una persona del equipo (n = 0)
- `entrada.js`: `aviso()` para HUMANO, lo sensible, lo no entendido y SALIR, sin texto, nombre ni número (stickers, medios y votos cifrados no avisan). 38 casos ✓.
- E15-00 llama a `SW · Avisar revisor` con la URL y la instancia de Evolution que trae el mensaje; `SW · Avisar revisor` las acepta como entrada y ya no imprime «[plan_id]» sin plan. Los dos publicados en n8n. Falta que José ponga `revisor_wa` en su Config.

### 2026-11-27 · E15-00: respuesta de prueba en el grupo del equipo y veto en la tabla (n = 0)
- `prueba.P1` en curso: «2», «la 3», «TODAS» y «NINGUNA» llegaron y se clasificaron bien (6:36–6:37 p. m.). Hallazgo: `e15_entrada` no guardaba el veto, así que «NINGUNA» y «TODAS» quedaban iguales; columna `veto` nueva.
- `n8n/motor/entrada.js` v0.2: `eco()` arma una respuesta de prueba por acción («🧪 Prueba · entendí: voto por la opción 2»), sin nombres ni texto del grupo y con un emoji. E15-00 la manda al grupo del equipo con `eco = true`, usando la URL y la instancia que Evolution trae en cada mensaje. En el piloto real va apagada: el mago de E1 no contesta cada voto. `prueba-entrada.js`: 32 casos ✓. Publicado en n8n por MCP.
- `docs/prueba-entrada.html` y `n8n/PRUEBA-P1.md` dicen que ahora hay respuesta.

### 2026-11-27 · Home: guía de la prueba de entrada para el celular
- `docs/prueba-entrada.html`: los 18 pasos de `prueba.P1` como tarjetas con «Copiar» y «Lo mandé», barra de avance y la misma estética del home (crema, noche, naranja, Inter). Recuerda el avance en el teléfono; no manda nada a ningún lado. Enlazada en «Operación del piloto» (`home.json`).

### 2026-11-27 · Motor E1.5, Ruta A (1/4): bienvenida y envío (flujos inactivos, nada enviado al grupo)
- Decisión de José: la transparencia sobre la IA va en el aviso v3, no en la bienvenida. Para las pruebas, la bienvenida de E1 sin «una persona del equipo revisa todo» (`n8n/agentes/bienvenida.md`, pendiente 46).
- En n8n, por MCP, y espejado en `n8n/flujos/`: W0 con esa bienvenida y sin corchetes de respaldo (el bloqueo `n8n.N3` de W0 queda en 0); `SW · Enviar mensaje` con la credencial «Evolution API · Hostinger», freno de corchetes y llaves antes de enviar y `req_id` al registrar el evento (`n8n.N20`); `SW · Avisar revisor` con la misma credencial. Siguen inactivos.
- Falta que José llene en n8n la URL de Evolution, la instancia y el número de quien recibe los avisos (hoy son marcadores), sin pasarlos al repo.

### 2026-11-27 · Motor E1.5: guía de la prueba de punta a punta (sin cambios de consola, backend ni flujos)
- `n8n/PRUEBA-E2E.md`: recorrido completo con disparadores (formularios de W0, W1 y W3; relojes de W2–W5; entrada por E15-00), lo que debe pasar en el grupo y lo que se revisa en cada paso. Ruta A con plantillas, Ruta B con agentes; pasos 7–8 bloqueados por `n8n.N27`. Hallazgo: E15-00 todavía no le escribe al backend (`votar`, `evento`).
- `ESTADO.md` §4: pendiente 48 nuevo. `n8n/PLAN-pruebas.md` enlaza la guía.

### 2026-11-27 · Motor E1.5: guía de `prueba.P1` y opciones de bienvenida (sin cambios de consola, backend ni flujos)
- `n8n/PRUEBA-P1.md`: paso a paso de la prueba de entrada en el grupo del equipo (pendiente 44), con el mensaje exacto y la fila esperada de cada caso. Revisado por MCP: E15-00 activo, sin guardar datos de las ejecuciones, zona `America/Bogota`.
- `n8n/agentes/bienvenida.md`: 4 opciones de bienvenida para E1.5, todas pasan las guardas; recomendada la de E1 con una frase cambiada y como plantilla fija.
- `ESTADO.md` §4: pendiente 45 se retoma con E1 en ejecución; nuevos 46 (elegir la bienvenida) y 47 (ajustar los avisos cuando `prueba.P1` pase). `n8n/PLAN-pruebas.md` enlaza la guía.

### 2026-11-27 · Motor E1.5: revisión tras el pivote a agentes y plan de pruebas (sin cambios de consola, backend ni flujos)
- `n8n/GUIA-CONTINUACION.md` §9: qué cancela el pivote (`n8n.B1`, `n8n.I4`, `n8n.N6`, `n8n.N25` y `n8n.M3`; E1.5-01 superado por E15-00), qué cambia de uso (`n8n.N2`, `n8n.N3`, `n8n.N17`), qué queda por redefinir con d6 (`n8n.N10`, `n8n.N11`, `n8n.N19`) y el orden vigente. Nuevo: E1.5 necesita su propia bienvenida, porque la de la consola dice que una persona revisa todo.
- `n8n/PLAN-pruebas.md` v0.1: capas `prueba.P0` (sin red) a `prueba.P5` (continuidad; ámbito nuevo `prueba`), con casos, «listo cuando» y lo que ya no se prueba (`n8n.T1–T4`, `n8n.T7`, `n8n.T14`).
- Fases del plan con agentes renombradas de A0–A6 a `ag.F0–F6` (ámbito nuevo `ag`, dueño `n8n/PLAN-agentico.md`), porque chocaban con los criterios globales A1–A6. `tools/codigos.json` y `docs/convenciones.md` §4.
- `n8n/README.md` alineado con el motor con agentes (cierra el pendiente 43); `GUIA-IMPLEMENTACION.md` y `PROMPT-n8n-builder.md` marcados como superados (opción C); `relay/SPEC.md` y `PLAN-construccion.md` sin la aprobación humana previa.
- `n8n/agentes/contrato.md`: el Redactor recibe y devuelve el marcador `@@BLOQUE@@` (las llaves chocan con los prompts de n8n); las guardas lo cambian por `{{bloque}}`.
- `n8n/snippets/prueba.js`: con Node 26 la salida del proceso hijo se cortaba en 64 KB y la prueba fallaba; ahora sale después de vaciar la tubería. 753 casos ✓.
- `ESTADO.md` §0, §1 (fila del motor), §3.1 y §4: pendientes 34 (cubierto por los carriles del plan y d4), 35 (dentro del 44) y 43 cerrados; 36, 44 y 45 actualizados. `tools/tablero-curado.json`.

### 2026-11-27 · Motor E1.5 con agentes: fase `ag.F0` (contrato, voz y guardas; sin red, sin cambios de consola, backend ni flujos)
- `n8n/agentes/contrato.md` v0.1: entrada y salida en JSON del Redactor (tipo, momento, descripción del bloque y plantilla de E1 → texto con `{{bloque}}`; no recibe los valores del bloque), de las guardas, del Revisor QA (texto final + bloque + reglas → `ok`/`falla` + motivo; no reescribe) y del Intérprete (salida cerrada: voto 1/2/3, evento o escalar). Diseño de la Data Table `e15_mensajes`, sin texto del grupo ni datos de personas; no se creó en n8n.
- `n8n/agentes/voz.md` v0.1: reglas de voz (una idea, conteos y nunca nombres, máximo un emoji, nada inventado, `MARCA_TU`/`MARCA_SU`) con referencias de la consola 2.16.0 y ejemplos buenos y malos por carril (datos, social).
- `n8n/motor/guardas.js` y `n8n/motor/prueba-guardas.js`: corchetes y marcadores, bloque ausente o repetido, horas, cifras, enlaces y lugares que no están en el bloque, nombres propios, más de un emoji, marca mal escrita y largo. 36 casos ficticios ✓, 23 malos sembrados (n = 0).
- Ámbito nuevo `tramo` (dueño `n8n/PLAN-construccion.md`) en `tools/codigos.json` y `docs/convenciones.md` §4, para no confundir `tramo.T1–T3` con `n8n.T1–T16`. `n8n/PLAN-agentico.md`: citas como `tramo.T1–T3` y `ag.F0` marcada como hecha (falta la nota de Cali).
- `ESTADO.md` §0 y pendiente 45.

### 2026-11-27 · Cierre: luz verde de Néstor confirmada para el motor con agentes
- La luz verde de Néstor al motor E1.5 con agentes queda confirmada (José, 27/11); d5 queda solo para el aviso v3.
- `ESTADO.md` §0 y pendiente 45; `n8n/PLAN-agentico.md` (encabezado y `ag.F6`); `tools/tablero-curado.json` (d5).

### 2026-11-27 · Motor E1.5: plan para pasar a agentes (sin cambios de consola, backend ni flujos)
- `n8n/PLAN-agentico.md` v0.1: Redactor con la voz de Sintonía alrededor de un bloque de datos fijo, guardas en código, Revisor (QA) independiente y plantilla de E1 si algo falla; seguridad con plantilla y escalamiento; relojes de E1 sin cambios. Carriles por tipo de mensaje para d4, fases `ag.F0–F6`, decisiones y riesgos.
- Decisión del 27/11: luz verde de Néstor al qué y al cómo, según José; falta por escrito (d5). Reemplaza la recomendación de flujos fijos (`ESTADO.md` §0; `n8n/PLAN-construccion.md` §7.1).
- `ESTADO.md` §0 y pendiente 45 nuevo.

### 2026-11-27 · Motor E1.5, fase 1: MCP de n8n conectado, `e15_entrada` y E15-00 en la instancia (inactivo)
- Claude conectado al MCP de la instancia de n8n con OAuth. Solo ve los flujos marcados «Available in MCP»; por ahora ninguno de los 9 anteriores.
- Data Table `e15_entrada` creada con las 11 columnas de texto de `n8n/PLAN-construccion.md` §2.1.
- `E15-00 · Entrada (modo prueba)` importado desde `n8n/E15-00-entrada.json`: validado, código idéntico a `n8n/motor/entrada.js`, tabla enlazada, credencial del ping enlazada (se llama «Evolution API · Hostinger»). **Inactivo**, con el JID todavía como marcador. No se ejecutó nada (n = 0).
- `ESTADO.md` §0 y pendiente 44; `n8n/PLAN-construccion.md` §1 y §2.1.
- Los 9 flujos, expuestos al MCP y exportados por MCP a `n8n/flujos/`, idénticos a lo que hay en la instancia: mismos nodos, credenciales solo con id y nombre, 0 claves. Revisor: 5 bloqueos (corchetes que irían al grupo en W0, W1 y W3), 28 de validez, 9 de ajuste. «Enviar al grupo» y «Enviar al revisor» (Evolution) sin credencial; los textos de W0 son anteriores a la consola 2.16.0 (`n8n.N17`).
- `tools/revisar-datos.py`: acepta solo el JID de ejemplo todo en ceros; un JID real sigue fallando.
- Fase 1 cerrada: E15-00 activo y Evolution apuntando a él (cambiado por Claude en Evolution Manager, con `MESSAGES_UPSERT` y `MESSAGES_UPDATE`). El formulario no permite encabezados, así que el webhook usa una ruta difícil de adivinar, como el ping (decisión de José); la ruta no va al repo. Prueba: `HUMANO` → `escalar · pidio_humano`, sin texto, nombre ni número (n = 0). El diagnóstico que registraba también lo ignorado se quitó.

### 2026-11-27 · ESTADO compacto: de 43 a 16 KB, mismos hechos
- §0 en una pantalla: solo el presente, cada hecho en un solo lugar y con su fecha y su fuente. Salen la historia por versión (antes §2), la tabla `n8n.N1–N11` (vive en `n8n/GUIA-CONTINUACION.md` §7), los QA viejos y lo resuelto de §4.1 y §4.2; todo sigue en este archivo o en su documento dueño.
- No cambian hechos, fechas, dueños, metas ni números de pendiente. Versión extensa: `git show 1c1426e:ESTADO.md`.

### 2026-11-27 · Motor E1.5: plan por tramos, revisor de flujos y entrada E15-00 (sin cambios de consola, backend ni flujos activos)
- `n8n/PLAN-construccion.md` v0.1: 6 fases con dueño y «listo cuando», casos del tramo T1, tabla de puertas del motor (stickers como propuesta), decisiones del equipo, conexión de Claude al MCP de la instancia de n8n como primer paso (§2.0, según la documentación de n8n consultada el 27/11) y costo y beneficio de trabajar con varios agentes (§7).
- `n8n/qa/revisar-flujos.py`: revisa flujos exportados sin llamar a n8n (corchetes al grupo, claves, números o JID escritos, credenciales sin enlazar, falta de manejo de error y de flujo de errores, escrituras sin `req_id`, webhook sin autenticación, ejecuciones guardadas, zona horaria). Sobre el respaldo del 3/11: 5 bloqueos de corchetes (W0, W1 y W3).
- `n8n/motor/entrada.js` y `prueba-entrada.js`: clasificación de lo que llega de Evolution (voto, evento, escalar, ignorar; stickers, ubicación, medios y votos de encuesta), sin devolver texto, nombre ni la llave del conector. 24 casos ficticios ✓ (n = 0).
- `n8n/E15-00-entrada.json`, generado con `n8n/motor/construir.py`: webhook con autenticación por encabezado, filtro al grupo de prueba y registro mínimo en la Data Table `e15_entrada`; modo sonda para V1. Sin importar todavía.
- `ESTADO.md` §0, §1 (Motor E1.5), §4 (pendiente 36 ampliado, pendiente 44 nuevo).

### 2026-11-27 · Orquestación de E1.5 y Nod (sin cambios de consola, backend ni flujos)
- `ESTADO.md` §0: recomendación (no decisión) de flujos fijos en n8n con IA solo para clasificar con salida cerrada; Nod fuera del grupo y como asistente personal del equipo, sin datos de participantes; vigilancia de sintonia.my cada 6 horas en Claude; propuesta de la columna «quién interpreta» para d4.
- `ESTADO.md` §4: pendiente 43 nuevo (alinear `n8n/README.md` con la decisión del 26/11).

### 2026-11-27 · Tablero de frentes en el sitio, una sola vista (sin cambios de consola ni backend)
- `tablero/index.html` (sintonia.my/tablero): la página del Tablero de frentes, generada por `tools/tablero-html.py` desde el JSON de `tools/tablero.py`; ahora escribe en el repo con su propio `<head>`. Enlace en «Detrás de escena» → Documentación (`home.json`).
- Una sola vista: el tablero de tipo Data y la página privada en HTML quedan retirados y ya no se actualizan (decisión del equipo, 27/11). Actualizarlo cuesta lo mismo que cualquier push.
- `ESTADO.md` §0 y §1.

### 2026-11-27 · Pendientes 8 y 9 hechos (sin cambios de consola ni backend)
- Pendiente 8: el monitor confirmó su respuesta de Desempeño (escala anterior a la consola 2.7.1). Pendiente 9: `probarMontaje()` corrido. Aviso del equipo, 27/11. Quedan como `[Dato pendiente]` el texto de la línea «Ubicaciones» (ESTADO §1) y si cambió algo en `pulso_mago` (§4.1).
- `tools/tablero-curado.json`: 8 y 9 fuera; acción 12 del plan (repartir 8 y 9) hecha.

### 2026-11-27 · Stickers cargados en el número Sintonía (sin cambios de consola ni backend)
- Pendiente 5 hecho: el paquete v1 de `docs/stickers/` quedó cargado en el WhatsApp del número Sintonía antes del encuentro con Cali (aviso del equipo, 27/11).
- `ESTADO.md` §0, §4 y §4.1; `tools/tablero-curado.json` (pendiente 5 fuera, acción 6 del plan hecha).

### 2026-11-27 · Pasada final del verificador del taskforce (sin cambios de consola ni backend)
- `ESTADO.md`: definiciones precisadas antes de ver datos (decisión del equipo): la base del 60 % son quienes se apuntaron («se apuntó» en la consola); la intención de repetir cuenta cuando la mayoría de quienes respondieron la encuesta de cierre dice «Sí» a pedirle a Sintonía el próximo plan («Tal vez» no cuenta). d3 y d4 escritos con su significado. Nota de herencia de accesos en el pendiente 16. Pendiente 42 nuevo: llevar «al menos 2 parches por condición» a las instrucciones (v3.7) y a la base de conocimiento.
- `tools/tablero-curado.json`: la acción 4 del plan vuelve a pendiente (las reglas tienen borrador, falta elegir) y el pendiente 42 en el frente casa.
- Proyecto: `claude/reglas-antes-de-los-datos.md` y `claude/canvas-9-bloques.md` con las mismas precisiones.

### 2026-11-27 · Taskforce «Tareas de José» corrido (sin cambios de consola ni backend)
- Proyecto: borradores con opciones y una recomendada, revisados por un verificador independiente: `claude/reglas-antes-de-los-datos.md` (pendientes 24, 25, 26 y 31), `claude/canvas-9-bloques.md` (27, con 4 variantes de pagadores), `claude/pitch-lecturas-29-30-32.md` (29, 30 y 32) y `claude/casa-8-9-16.md` (8, 9 y 16).
- Decidido por el equipo antes de ver datos: el 60 % de llegadas se calcula sobre quienes confirmaron «Voy»; un parche tiene intención de repetir cuando la mayoría dice que volvería a usar Sintonía para el próximo plan; más de 2 preguntas de vuelta después del cierre (A3) indican que el cierre no funcionó; las metas se leen con al menos 2 parches por condición. Las metas no se mueven. Lo de Néstor (qué es error en E1.5 y la tabla por tipo de mensaje) queda listo para llevárselo.
- Pendiente 33 hecho: el JTBD nuevo («quiero que conectar con los míos sea tan fácil como mandar un mensaje») en el doc de las lecturas y en las notas de la diapositiva 6 de `docs/deck-pitch-final.html` (aprobado por el equipo).
- Pendiente 16: `Feedback y pruebas de usuario/` subido al Drive del equipo (carpeta `Sintonía`, 6 de 6 verificados); el original sigue en el Mac.
- `tools/tablero-html.py` y `tools/tablero-plantilla.html`: página HTML compartible del Tablero de frentes, armada desde el JSON de `tools/tablero.py` (sin el código del generador).
- `ESTADO.md` §0, §1 y §4 (41 y 33 fuera; en cada pendiente queda solo lo que falta) y `tools/tablero-curado.json` (pendientes 41 y 33 fuera, acción 11 del plan hecha).

### 2026-11-27 · Taskforce «Tareas de José» preparado (sin cambios de consola ni backend)
- Proyecto: `claude/prompt-taskforce-tareas-jose.md`, con 5 subagentes (reglas antes de los datos, pitch y lecturas, canvas, casa y un verificador independiente) para los pendientes 24 a 27, 29 a 33, 8, 9 y 16. Claude prepara borradores y opciones; las reglas y decisiones siguen siendo del equipo.
- `ESTADO.md`: pendiente 41 (correr el taskforce en una sesión nueva) y resumen del sprint del fin de semana en el §0.
- `tools/tablero-curado.json`: pendiente 41 en el frente casa, para el 28/11.

### 2026-11-27 · Pendientes fusionados para el sprint del fin de semana (sin cambios de consola ni backend)
- `ESTADO.md` §4: el 2 («Empezar piloto real») y el 19 (pruebas en teléfono real) entran al 1, el ensayo; el 6 (disposición a pagar, hecha en la 2.16.0) entra al 27, el canvas; el 23 (resto de la auditoría) entra al 18; el 15 entra al 16, con la decisión del 27/11 de que el clon de trabajo es `Gemini dump/sintonia-piloto`. El 12 queda en espera hasta el cierre. Aprobado por el equipo el 27/11; no cambian el alcance ni las fechas.
- `ESTADO.md` §0 y §1: referencias a los pendientes fusionados al día. Pendiente 1: «Bloquea» dice el encuentro con Cali a más tardar el 30/11.
- `tools/tablero-curado.json`: pendientes fusionados fuera, el 12 en espera, la decisión d7 tomada y la acción 12 del plan sin el 19.

### 2026-11-27 · Ensayo corrido al sprint del fin de semana (sin cambios de consola ni backend)
- `ESTADO.md` §0 y pendiente 1: el ensayo con WhatsApp real del 25/11, sin resultado registrado, pasa al sprint del 28 y 29/11 (decisión del equipo, 27/11). El encuentro con Cali sigue a más tardar el 30/11.
- `tools/tablero-curado.json`: fecha del pendiente 1 y del hito del ensayo al 29/11.

### 2026-11-27 · Orden de la casa: ESTADO limpio, columna «Frente» y épicas partidas (sin cambios de consola ni backend)
- `ESTADO.md` §4: salen los pendientes hechos 7 (configuración de GitHub, 24/11; su resto opcional, `https://` y «su +1» en la descripción, pasa al 18), 13 (68 tags anotados, 24/11), 14 (lo archivado no es fuente, prompt v3.4), 20 (prompt v3.6 pegada en las instrucciones del Proyecto, 27/11) y 22 (este taskforce). El 17 (auditoría de estándares, hecha el 24/11) sale y deja el pendiente 23 con lo que queda: Icesi, `aud.D2` y `aud.D3`.
- `ESTADO.md` §4: las épicas 21 (compromisos de las lecturas) y 11 (motor E1.5) se parten en filas de una fecha y un dueño: 24 a 33 y 34 a 40, aprobado por el equipo el 27/11. Texto, fechas, dueños y metas sin cambios; la fecha del 2/12 (resuelta el 27/11) queda dentro de la fila del 3/12 (31) y los códigos que se tocaron llevan su ámbito (`n8n.N1–N27`, `relay.D1–D3`).
- `ESTADO.md` §4: columna «Frente» al final de la tabla; `tools/tablero.py` ya la lee y le da prioridad sobre la capa curada, y `tools/home.py` sigue leyendo las columnas 0 a 3.
- `ESTADO.md` §0 (v3.6 pegada; skill «sintonia-tablero» guardada; avance del taskforce), §1 (licencia opción C hecha; el 57 % del perfil de comunidad es anterior a la licencia), §3.1 (plan de n8n Cloud pagado el 26/11) y §4.2 («la entrega final es el 4/12» superada el 27/11).
- `tools/tablero-curado.json`: pendientes renumerados, acciones 1, 7, 8, 9 y 10 del plan hechas y hallazgos corregidos fuera de `casa_manual`.
- Proyecto: `claude/wow-sintonia.md` v2.3 (prompt v3.6, el tablero como vista derivada, briefs «Motor E1.5 (n8n)» y «Orden de la casa», y el brief de investigación sin el 4/12 como entrega).

### 2026-11-27 · Tablero de frentes y auditoría de la casa (sin cambios de consola ni backend)
- `tools/tablero.py`: genera el JSON del Tablero de frentes desde `ESTADO.md` (§0, §1 y §4), `tools/tablero-curado.json` y git (commits sin subir, carpetas sueltas, `tools/home.py --check`). Reglas de estado: vencido, bloqueado, en espera, hecho por retirar y abierto; salud por frente.
- `tools/tablero-curado.json`: frente de cada pendiente, hitos hasta el pitch, 7 decisiones abiertas, plan de 12 acciones y hallazgos manuales de la auditoría.
- `.gitignore`: `_archivo-2026-11-24/` (notas y audios con datos de personas) y `Claude outputs/`.
- Tablero privado con la capa de marca (artefacto, fuera del repo). Skill «sintonia-tablero» y paso 3.4b de «sintonia-wow» propuestos; prompt del taskforce en el Proyecto.
- `ESTADO.md`: §0 (tablero), §1 (fila nueva) y pendiente 22.

### 2026-11-27 · Deck de las lecturas al día y respuestas propias a A y C (sin cambios de código)
- Deck «Seis lecturas, un rumbo» (artefacto privado): diapositiva 9 con el orden E1 → E1.5, A1–A6 como diagnóstico del flujo manual y el modelo de negocio en construcción; fila del 2/12 resuelta (E1.5 después de cerrar E1, que se define el 3/12).
- JTBD del deck: «quiero que conectar con los míos sea tan fácil como mandar un mensaje» (reemplaza «que alguien proponga…»). Falta llevarlo al doc de las lecturas.
- Diapositiva 14 nueva: respuestas del equipo a A1 (Drucker), A2 (Kanter), C1 (Prahalad y Hamel) y C2 (Pisano), con su estatus.
- `ESTADO.md`: §0 (lecturas) y pendiente 21.

### 2026-11-27 · Instrucciones del Proyecto v3.6 tras la revisión académica (sin cambios de código)
- Proyecto: prompt maestro v3.6 (`claude/prompt-maestro-v3.6.md`), que corrige la v3.5 con el Contraste 2 del doc de las lecturas y las decisiones del 27/11: orden E1 → E1.5 (§4.1), el 4/12 ya no es entrega (§4), automatización por tipo de mensaje (§4.1), criterio de parada de E1.5 como regla del equipo (§3.4), límites de la comparación y de la disposición a pagar (§3.8), literatura de automatización citada por su argumento (§3.5), riesgos del conector y del error visible del motor (§5), nunca «disruptivo» (§6) y «lectura E1» frente a «condición E1» (§7).
- Proyecto: `claude/archivo.md` v4 (la v3.5 pasa al archivo) y base de conocimiento al 27/11 (§2, §4, §6, §7, §9, §10 y §12).
- `ESTADO.md`: §0 y pendiente 20. Falta pegar la v3.6 en las instrucciones del Proyecto.

### 2026-11-27 · Lecturas frente a las instrucciones v3.5 y orden E1 → E1.5 (sin cambios de código)
- Contraste 2 en el doc de las lecturas (Proyecto): ningún veredicto aprobado cambia. B2 se refuerza, la tensión con E2 baja y se suma literatura sobre automatización en grupos (Mago de Oz, niveles de automatización, aversión a los algoritmos, bots en comunidades).
- Decisiones del equipo: el motor se construye ya, pero E1.5 no se ejecuta hasta cerrar E1; qué cuenta como «cerrar E1» se define el 3/12; automatización por tipo de mensaje (ajusta el envío sin aprobación del 26/11); E1.5 se para si el margen de error supera el 40 % frente a lo ejecutado.
- Néstor está al tanto y dio luz verde para hacerlo lo más real posible. El aviso v3 sigue antes del grupo real.
- Calendario: el 4/12 ya no es una entrega; el sistema se sigue trabajando. Canvas de 9 bloques el 28 y 29/11; disposición a pagar desde las encuestas de cierre de E1 y E1.5.
- `ESTADO.md`: encabezado, §0, §1 (Motor E1.5) y pendientes 6, 11 y 21.

### 2026-11-26 · E1.5: definición corregida, envío sin aprobación y grupo real antes del 4/12 (sin cambios de código)
- Definición: E1.5 es el producto automatizado (n8n interpreta, decide, redacta y envía) y lo novedoso de la solución. El «una persona aprueba y pega» del 24/10 era un Mago de Oz en la entrega del mensaje mientras no había conector; E1 sigue siendo el Mago de Oz completo.
- Decisión del equipo (reemplaza la de la tarde del 26/11): los mensajes de E1.5 salen sin aprobación previa; una persona entra solo con HUMANO o un error. Por confirmar con Néstor (C12); el aviso v3 se publica antes del grupo real.
- Decisión del equipo: E1.5 corre con un grupo real antes del 4/12. La regla de A1–A6 como requisito para automatizar queda superada; las metas no se mueven.
- `ESTADO.md`: encabezado, §0, §1 (Motor E1.5), §3.4 y pendientes 11 y 20.
- Proyecto: prompt maestro v3.5 (pegada en las instrucciones el 27/11), base de conocimiento (§1, §2, §4, §5, §6, §10–§13) y `claude/archivo.md` v3 (la v3.4 pasa al archivo).

### 2026-11-26 · Lecturas del curso: cruce aprobado por el equipo (sin cambios de código)
- Tarea «Diez lecturas, seis escogidas» (Reto de Innovación): B1, B2, D1, D2, E1 y E2 leídas contra el proyecto. El equipo reconstruyó su lectura con un cuestionario y aprobó el cruce: 3 «Ya lo hacemos» (B1, B2 y E1) y 3 «Qué pasaría si» (D1, D2 y E2).
- El análisis, el cuestionario y el instrumento de compromisos viven en un doc del Proyecto; el deck de la sesión (estilo de `docs/deck-wow.html`) es un artefacto privado. Ninguno entra al repo porque son notas internas.
- `ESTADO.md`: §0, pendientes 12 y 15, y pendiente 21 nuevo (compromisos hasta el 4/12).

### 2026-11-26 · Convenciones de códigos y versiones (sin cambios de consola ni backend)
- `docs/convenciones.md`: cada código tiene un documento dueño y fuera de él se cita con su ámbito (`n8n.N17`, `aud.D1`, `relay.D1`, `ui.C3`, «pendiente 15»). Globales: E1, E1.5, E3 y A1–A6. Versiones siempre con su componente («consola 2.16.0», «backend 2.10.0»), con dónde vive cada número y cuándo sube. Fechas: `26/11` en prosa, `2026-11-26` en archivos y tags. No se renumeró nada.
- `tools/codigos.json`: registro de 8 ámbitos vivos y 5 cerrados. `tools/revisar-codigos.py`: resumen del repo o, con `--cambios`, solo las líneas nuevas. Se corre después de cambios grandes o a pedido; no corre en las acciones ni bloquea commits.
- Motivo: las mismas letras se repetían con otro significado en 6 documentos (`D1` era la licencia, una decisión del Periodo 7 y el `pid` del relay) y `2.10.0` era tanto una consola como el backend vigente.
- `CLAUDE.md` apunta a la regla. `ESTADO.md`: §0, §1 (Repositorio) y pendiente 20.

### 2026-11-26 · E1.5 frente a E1 2.16.0: revisión, snippets y relay (sin cambios de consola ni backend)
- `n8n/GUIA-CONTINUACION.md` §8: revisión de los 9 flujos (respaldo del 3/11) contra lo que cambió en E1 de la 2.8.0 a la 2.16.0. 16 ajustes nuevos, N12–N27. Bloquean: N16 (antes del grupo), N17 (textos 2.16.0), N25 (`SW · Aprobar`; reabrir C12 por escrito con Néstor) y N27 (con `MOTOR_KEY` el motor no puede leer disponibilidad, `pid` ni llegadas).
- `n8n/snippets/`: `sintonia-e1.js`, generado con `construir.py` desde `piloto/v2.16.0`, trae la lógica y los textos de la consola (fechas, plazo, precio único, opciones, encuestas, enlaces personales, `req_id`, regla de corchetes) para los nodos Code. Fija la hora de Cali porque n8n corre en UTC. `prueba.js`: 753 casos ficticios iguales a la consola en UTC, Asia/Tokyo y Bogotá (n = 0, verificación técnica).
- `n8n/relay/SPEC.md` v0.1: relay en el servidor entre Evolution y n8n (autenticación, lista de grupos, minimización, cola con reintentos, freno de corchetes y sin aprobación, ritmo, interruptor). No es un backend: Apps Script sigue siendo la fuente de verdad. D1 y D2 se deciden al asegurar los flujos, después de probarlos tal como están; D3 con los logs del mago.
- V1: según el CHANGELOG de Evolution, la 2.3.7 agregó el descifrado de votos de encuestas; requiere guardar el mensaje original de la encuesta. Por verificar con el número de prueba.
- `ESTADO.md`: §0, §1 (Motor E1.5), §3.1 y pendiente 11.

### 2026-11-26 · E1.5 retomado: conector de WhatsApp y prueba con n8n (sin cambios de código)
- Infraestructura fuera del repo: Evolution API 2.3.8 en un servidor de Hostinger (Brasil) y conexión con n8n Cloud por webhook (solo el evento de mensajes nuevos). Flujo de prueba «E1.5 · Prueba Evolution (ping)» y credencial de tipo *Header Auth*; la llave no está en el repo.
- Decisión del equipo: en E1.5 los mensajes salen solos después de que una persona los aprueba.
- Revisión de los 9 flujos con las skills oficiales de n8n: N3 sigue abierto en W3, y faltan autenticación del webhook, reintentos y flujo de errores. Ningún flujo cambió.
- `ESTADO.md` (26/11): §0, §1 (Motor E1.5 y Conector de WhatsApp) y pendiente 11. Aviso v3 en borrador (Proyecto), sin publicar: la prueba con Cali sigue con v2.

### 2026-11-25 · Home: decks fáciles de encontrar y código secreto en celular
- `index.html`: en celular, además de los deslizamientos, 5 toques seguidos sobre el glifo abren «Detrás de escena» (en teléfonos reales el gesto fallaba con facilidad). `sintonia.my/#equipo` abre el menú y `sintonia.my/#decks` lo abre en «Presentaciones»; al cerrar se quita el ancla.
- `decks/` y `equipo/`: atajos `sintonia.my/decks` y `sintonia.my/equipo` (redirigen al home, `noindex`).
- `home.json`: «Presentaciones» pasa a ser la primera tarjeta del equipo; «Cómo trabajamos con Claude» sale del archivo (es vigente). `tools/home.py`: `id` opcional por tarjeta.
- `tools/qa-home.js`: pruebas de los toques y de `/decks` y `#equipo` (29 OK en iPhone 13, Pixel 7 y escritorio). Sin cambio de versión del frontend ni del backend.
- `ESTADO.md` (26/11): §0, §1 (fila Home) y pendiente 19 (probar en un teléfono real).

### 2026-11-24 · Licencia del repositorio (opción C, sin cambios de código)
- `LICENSE`: el método de investigación (plan de pruebas, protocolo M2, encuesta de cierre 2.16 y guías del monitor, de la prueba con Cali y del protocolo E2) va con CC BY-NC 4.0. El código, el contenido, los datos y el archivo quedan con todos los derechos reservados; la marca queda reservada aparte; el contenido de terceros conserva su licencia.
- `README.md`: sección «Licencia». `docs/auditoria-estandares.md`: D1 decidida. `ESTADO.md`: pendiente 17 al día.

### 2026-11-24 · Configuración de GitHub y tags hechos (sin cambios de código)
- José corrió `tools/crear-tags.sh` (68 tags, todos anotados; el congelamiento sigue sobre `2a81fd3`) y aplicó en GitHub la regla `main-protegida` (sin borrado ni *force push*), el reporte privado de vulnerabilidades y el About, además de apagar Wiki y Projects y borrar 3 ramas integradas. Verificado por la API. Perfil de comunidad: 57 %.
- Pendientes 7 y 13 cerrados, con *Automatically delete head branches* activo.

### 2026-11-24 · Plan de acción de la auditoría (sin cambios de código)
- `CONTRIBUTING.md`: forma de trabajo, versiones, privacidad y congelamiento (el perfil de comunidad de GitHub lo pide).
- `tools/crear-tags.sh`: crea como anotados los 47 tags de versiones intermedias y recrea como anotados los 2 del congelamiento, sobre el mismo commit. Se corre desde el Mac, porque desde la sesión de Claude GitHub no deja subir tags (403). Probado en una copia: 68 tags, todos anotados.
- Fechas de la 2.4.0 (frontend y backend) corregidas al 14/11, según el commit.
- La configuración de GitHub (About, protección de `main`, reporte privado, Wiki, Projects y ramas) no se puede cambiar desde la sesión: queda con pasos en `docs/auditoria-estandares.md` §7.

### 2026-11-24 · Auditoría de estándares del repo público (sin cambios de código)
- `docs/auditoria-estandares.md`: brechas frente a los estándares de comunidad de GitHub (perfil: 28 %), OpenSSF Scorecard (estimación manual; nunca se ha corrido), SemVer y Keep a Changelog. Lo más grave es que no hay licencia (decisión D1) y que `main` está sin protección. El código coincide con los tags del congelamiento.
- `README.md`: versiones al día (2.16.0 · 2.10.0) y enlace a la auditoría.
- `docs/seguridad-repo.md`: *secret scanning* y *push protection* figuran como activos (verificado por la API); se agrega el reporte privado de vulnerabilidades, por activar.
- `ESTADO.md`: pendientes 7 y 13 al día, 17 hecho, 18 nuevo (CI y CHANGELOG después del análisis).

### 2026-11-24 · Limpieza de archivos (sin cambios de código)
- **Proyecto de Claude:** la copia del estado tiene nombre fijo, `claude/estado-piloto.md`; la copia con fecha quedó como nota de remisión. Prompt maestro v3.4 (nombre fijo y «lo archivado no es fuente», pendiente 14). `claude/archivo.md` v2: 25 documentos, 7 vigentes y 18 archivados. `claude/wow-sintonia.md` v2.2.
- **Mac:** la carpeta vieja `Gemini dump/sintonia-piloto` (rama `M2-gemini`) quedó con todo lo no versionado en `_archivo-2026-11-24/` e `INVENTARIO.md` (361 archivos: 217 ya en el repo o su historial, 13 `.gs` de despliegue con correo, 1 en Drive, 8 versiones distintas, 122 únicos). Nada se borró. Se rescataron a `rescatado-de-git/` 4 archivos de commits locales nunca publicados.
- `docs/protocolo-home.md`: la copia del estado se reemplaza con nombre fijo; prompt v3.4.
- `ESTADO.md`: «En corto» al día; pendiente 14 hecho; pendientes nuevos 15 (clon como carpeta del Proyecto), 16 (respaldo en Drive de lo único) y 17 (auditoría de estándares).

### 2026-11-24 · Encuesta de cierre 2.16.0 · publicada (frontend 2.16.0 · backend 2.10.0 desplegado)
**Aprobada por Néstor (24/11).** Backend 2.10.0 desplegado con `probarMontaje()`. Congelamiento en esta versión: tags `piloto/v2.16.0` y `backend/v2.10.0` creados sobre `2a81fd3`. Detalle y reglas de lectura en `docs/cambio-encuesta-cierre-2.16.md`.
- **Feedback de Katherine:** sale «¿Qué tal terminó la salida?»; se elimina la página «Después»; «¿Qué tan a gusto…?» pasa a la página de Sintonía; la intención de repetir se reescribe en singular y sobre Sintonía («¿Le pedirías a Sintonía que arme el próximo plan de tu parche?»); la SEQ de continuidad pasa a «Antes». SUS y SEQ no cambian.
- **Precio para todo el parche, por persona:** filtro «¿Pagarías una suscripción mensual…, solo por tu parte?»; Van Westendorp con enunciados cortos solo si responde Sí o Tal vez; «¿Quién debería pagarlo?» con los tres escenarios de cobro; «¿En cuántos parches usarías Sintonía?».
- **Backend 2.10.0:** `wtp` con `plan_id`, `rol`, `suscripcion`, `quien_paga` y `parches` (correr `probarMontaje`); una fila por persona y plan (resuelve M8); sin precios si responde No. Panel con resumen por rol.
- **UX writing de la encuesta:** un solo encabezado por paso (sin etiquetas «Antes», «Precio»…); «¿Cómo les fue?» solo se ve en el paso 1; títulos que no repiten la primera pregunta («Para cerrar» en vez de «¿Algo más?»; «Si Sintonía costara» + «¿La pagarías?»; «Tu +1 de confianza»); bajadas solo donde agregan algo. SUS y SEQ textuales.
- **Paso del precio sin amarillo sobre amarillo:** tarjeta blanca como los otros pasos.
- **Inscripción, paso 2:** sin la repetición «¿Qué le gusta a tu parche?» / «Cómo es el parche». El campo se llama «Presupuesto, zona de Cali y lo que no les sirve» y la bajada queda en «Del grupo en general y a ojo».
- **Aviso:** la línea del precio ya no dice «solo para quien organiza». Por decidir si sube `AVISO_VERSION`.
- **QA:** backend 131 de 131 · recorrido 57 de 57 · consola 26 de 26 · ola A 21 de 21 · auditoría E2E 70 OK, 0 graves · contraste y axe sin fallas.

### 2026-11-24 · Deck «Cómo trabajamos con Claude»
- `docs/deck-wow.html`: 15 diapositivas que explican la forma de trabajo sin remitir a secciones numeradas. Cubre el ciclo (abrir, trabajar, cerrar), el árbol «¿Sigo aquí o abro otra?», qué pegar al abrir, el traspaso de 3 líneas, cómo nombrar las conversaciones, los seis frentes, dónde vive cada cosa, la cadencia, las reglas, quién decide, el archivo y una chuleta.
- Enlazado en el home, en «Presentaciones». El texto en el Proyecto (`claude/wow-sintonia.md` v2.1) ya no usa «§».
- `ESTADO.md`: el «En corto» enlaza el deck y el archivo del Proyecto (`claude/archivo.md`); la fila de tags apunta a los del congelamiento (`piloto/v2.15.0`, `backend/v2.9.3`); pendiente 14 nuevo.

### 2026-11-24 · Forma de trabajo (WOW) y estado «En corto»
- `ESTADO.md` tiene una §0 «En corto»: una pantalla con versiones, calendario, bloqueos y dónde está cada cosa. Cada conversación arranca leyendo solo eso.
- La tabla de pendientes (§4) quedó al día al 24/11.
- `CLAUDE.md` apunta a la §0 y a la forma de trabajo, que vive en el Proyecto (`claude/wow-sintonia.md`): un frente por conversación, un brief para abrir y «Cierra el frente» al terminar.

### 2026-11-24 · Backend 2.9.3 desplegado
- Pegado con `probarMontaje()` (columnas `fallos_red` y `fallos_timeout`) y «Nueva versión».

### 2026-11-24 · Reintentos sin duplicados (frontend 2.15.0 · backend 2.9.3)
Aprobado por Néstor. Corrige los riesgos de una respuesta perdida, cuando el servidor sí guardó y la persona vuelve a tocar el botón. No cambia cómo se miden los minutos.
- **Cada envío lleva un identificador (`req_id`)**, que se mantiene mientras no llegue la confirmación. Si el backend ya vio ese id en los últimos 10 min, devuelve la misma respuesta sin escribir otra vez. Aplica a las acciones que escriben: inscripción, minutos manuales, lista de espera, precio, encuesta del mago, eventos, sesiones, medición y planes.
- **Inscripción:** si quien organiza se vuelve a inscribir con el mismo número antes de 60 min y su grupo sigue reclutando, recibe ese mismo grupo, aunque sea desde otra pestaña.
- **Unirse:** quien ya aceptó recibe su enlace personal («¡Ya estabas en sintonía!»), en vez del error «ya registrado».
- **«Mago off»:** si el primer intento sí llegó, el reintento ya no muestra error. Dice que la sesión ya estaba cerrada y recarga.
- **Medición de la consola:** columnas nuevas `fallos_red` y `fallos_timeout`, con los envíos que no llegaron. Darán evidencia en Cali de si la red es un problema real.
- **QA:**
  - Backend 114 de 114.
  - En el navegador, una inscripción con la respuesta perdida y reintento crea un solo grupo.
  - Recorrido 57 de 57, auditoría E2E 69 OK sin hallazgos.

### 2026-11-23 · Estado visible en las opciones y «Sí a todos» (frontend 2.14.0)
- **Estado visible:** cada opción de la inscripción, unirse y la encuesta de cierre muestra si está marcada sin depender del color. Las de varias respuestas llevan una casilla (vacía o con ✓); las de una sola, un círculo.
- **Calendario:**
  - Tiene un botón «Sí a todos», que pasa a «Quitar todos». Cada día elegido lleva su ✓.
  - Quien organiza ya no tiene tope de 4 días: marca todos los que les sirvan.
  - Si marca más de 4, la consola usa para el plan las 4 fechas en que más personas pueden (en empate, la más cercana) y lo dice en «Quiénes pueden». Así, «¿Qué día?» y los mensajes siguen con 4 fechas como máximo.
- **QA:** backend 108 de 108, recorrido 57 de 57, consola 26 de 26, ola A 21 de 21, auditoría E2E 69 OK sin hallazgos.

### 2026-11-23 · Backend 2.9.2 desplegado
- Pegado con «Nueva versión». La propiedad `AVISO_VERSION` pasó a `v2-2026-11`: desde ahora cada inscripción y cada anotación en la lista de espera guardan el aviso v2.

### 2026-11-23 · Aviso de privacidad v2 y términos sensibles afinados (frontend 2.13.0 · backend 2.9.2)
Aprobado por Néstor el 23/11.
- **Aviso v2 (v2-2026-11)** publicado en `piloto/aviso.html`:
  - Nuevos datos: la disponibilidad y la lista de espera.
  - Nueva finalidad: avisar cuando haya cupo, y nada más.
  - Los datos de la lista de espera se borran al cierre del estudio, y hay nota de versión.
  - «En corto» suma una línea sobre la lista de espera.
  - `AVISO_VERSION` del frontend pasa a v2-2026-11.
- **Términos sensibles afinados**, iguales en el formulario y en el backend: «enfermera», «judicial», «operador» y «política de no llegar tarde» ya no frenan la frase.
  - Salud y religión se buscan por palabra completa donde la raíz era ambigua: «enfermo», «operada», «judío».
  - Política se busca por expresiones partidistas, como «partido político» o «de derecha».
- **Backend 2.9.2:** solo cambia la lista de términos. Al desplegarlo, la propiedad `AVISO_VERSION` del script pasa a `v2-2026-11`.
- **Guías:**
  - Onboarding del monitor v1.3, para la consola 2.13.0.
  - El guion de la prueba con Cali queda al día.
  - Capturas del deck regeneradas.
- **QA:** backend 108 de 108, recorrido 57 de 57, consola 26 de 26, ola A 21 de 21, auditoría E2E sin hallazgos.

### 2026-11-23 · Backend 2.9.1 desplegado
- Pegado en Apps Script, con `probarMontaje()` y «Nueva versión». Desde hoy se guardan la lista de espera de la landing y la disponibilidad de cada persona.

### 2026-11-23 · Ola 1 de la auditoría UI/UX (frontend 2.12.0)
Sale de la auditoría del 23/11, que está en el Proyecto.
- **P1:** la inscripción abre con el claim «Menos vueltas, más plan.» (antes decía «Que las ganas se vuelvan plan.»).
- **P2 y P11:** en el calendario, los fines de semana ya no van en gris (parecían no disponibles). Cada día muestra su día de la semana, y el mes va como marca en naranja.
- **P3:** las páginas de participantes usan el sistema de la landing: fondo crema, y acción y selección en noche (antes, azul petróleo). La etiqueta del paso se oscureció para pasar 4,5:1 sobre crema.
- **P4:** fuera la jerga interna. «Modo prueba» pasa a «Ensayo», y «Piloto · Cali · por WhatsApp» a «Piloto · Cali».
- **P5 (en parte):** el aviso de privacidad trae «En corto», 5 líneas que resumen el texto vigente sin agregar nada, y un índice con anclas. **Falta publicar el texto v2 aprobado.**
- **C1:** en celular, el encabezado de la consola se compacta a una línea al bajar (estado del mago y «Mago off»). La barra de pestañas es más baja y deja espacio al final.
- **C3:** el mapa del recorrido nombra cada momento una sola vez: Activación (Grupo, Proponer, Decidir), Interacción y Continuidad. Antes decía «Antes» y repetía «Activación».
- **C5:** los avisos de la consola van abajo y ya no tapan el encabezado.
- **C8:** «Quórum: 3 / 3 consintieron» pasa a «Aceptaron: 3 de 3».
- **QA:** backend 105 de 105, recorrido 57 de 57, consola 26 de 26, ola A 21 de 21, auditoría E2E sin hallazgos. Contraste y axe sin fallas.

### 2026-11-23 · Encuesta de cierre por pasos (frontend 2.11.0)
Se sentía larga: eran 26 campos en una sola página.
- **Pasos:** ahora va por pasos, uno por momento del plan:
  1. **Antes · Armar el plan:** desgaste, carga de quien organiza y SEQ de activación.
  2. **Durante · El día del plan:** cómo funcionó, cómo terminó, SEQ de interacción y cómo te sentiste.
  3. **Después · Lo que sigue:** si repetirían, qué tan a gusto con Sintonía y, en el plan 2, SEQ de continuidad.
  4. **Diez frases rápidas:** el SUS, con «Llevas n de 10» y la leyenda de la escala una sola vez arriba.
  5. **¿Cuánto pagarías?:** solo quien organiza. Es opcional, y el botón dice «Saltar este paso» mientras esté vacío.
  6. **¿Algo más?:** preguntas abiertas y opcionales.
- **Navegación:** barra de progreso, «Paso n de N», «Atrás» y «Seguir».
- **Validación por paso:** marca cada pregunta pendiente («Te falta esta») y dice cuántas faltan, sin bloquear al final.
- **Textos:** más cercanos en los mensajes de error, en los estados («Primero, a disfrutar el plan», «Todavía es pronto») y en la confirmación.
- **Lo que no cambia:** la redacción de las preguntas validadas (SEQ, SUS, Van Westendorp) y del desgaste, que se compara con la línea base. También quedan igual los datos que se guardan y el backend.
- El complemento de usabilidad y la vista de revisión usan los mismos pasos.
- **QA:** auditoría E2E con 68 OK, recorrido 57 de 57 y axe sin fallas en los 6 pasos.

### 2026-11-23 · Ajustes del material POP (sync P8d)
- **Stickers:** los 4 llevan «sintonía» escrito. El sello del logo dice «SINTONÍA» arriba y «WWW.SINTONIA.MY» abajo; la dirección se escribe con «www.» para que se lea como web.
- **Pin B:** «¿Lo repetimos? con este parche» sonaba raro. Lo reemplaza el claim «Menos vueltas, más plan.», con «SINTONÍA» debajo.
- **Volante, ahora de dos caras:**
  - Frente: «¿Hay que vernos?», el claim y un QR de 55 mm (antes 38 mm) con «Escanea y arma el plan con tu parche».
  - Reverso: los 4 pasos, un 45 % más grandes.
  - El QR decodifica a su URL.
- Las vistas previas de `docs/pop/artes/` están al día. El tótem espera la plantilla de la estructura.

### 2026-11-23 · «Escoge tu disponibilidad» para todo el parche, claim y registro (frontend 2.10.0 · backend 2.9.1)
Sale del sync P8d.
- **Disponibilidad de cada persona:**
  - La inscripción y la página de unirse muestran un calendario de las próximas 2 semanas, alineado de lunes a domingo, más la franja (mañana, tarde o noche).
  - Quien organiza marca hasta 4 días y cada miembro, los que quiera. En unirse, un punto señala las fechas que propuso quien organiza.
  - Reemplaza «¿Qué días suelen poder salir?» y las fechas aparte. El texto que se guarda conserva el formato `dias: … · franjas: … · fechas: …`, así que la consola y Gemini lo leen como antes.
- **Backend 2.9.1:**
  - `linea_base` tiene una columna nueva, `disponibilidad`, por persona. `probarMontaje()` la agrega sola al final.
  - `?view=invitacion` devuelve las fechas de quien organiza, sin datos personales.
  - `?view=mago` trae la disponibilidad de cada miembro.
  - Revocar el consentimiento la borra con el resto de la línea base.
- **Consola:** en «Lo que contó el parche» aparece «Quiénes pueden», con cuántas personas pueden cada fecha (por ejemplo, «Dom 29 nov 3 de 4») y otras fechas con coincidencias. Muestra conteos, nunca nombres.
- **Landing:**
  - El claim principal pasa a «Menos vueltas, más plan». «Hay que vernos» queda como gancho en la bajada.
  - Con cupo abierto, el botón dice «Regístrate aquí» y lleva a 3 pasos numerados (inscribir, compartir la invitación, cada quien acepta y marca su disponibilidad) antes de «Inscribir a mi parche».
- **Encuesta de cierre, vista de revisión:** `retro.html?revisar=organiza` (o `=miembro`, y `&ronda=2` para el plan 2) muestra la encuesta completa sin grupo ni backend. No guarda nada; al enviar, muestra lo que iría a cada hoja (retro, usabilidad y disposición a pagar). Los enlaces están en la página del equipo.
- **QA:** backend 105 de 105, recorrido 57 de 57, consola 26 de 26, ola A 21 de 21, auditoría E2E con 67 OK, 0 graves y 2 conocidos. Contraste y axe sin fallas.

### 2026-11-22 · Material POP rediseñado: sistema «Resonancia»
- La filosofía visual está en `docs/pop/filosofia-visual.md`, escrita con la skill de diseño gráfico canvas-design. Retoma la piedra que cae al agua del glifo animado de la landing.
- Las 11 piezas se rehicieron en Affinity con ese sistema:
  - Ondas concéntricas que salen del logo, en un tono apenas separado del fondo.
  - Un solo trazo rojo ondulado por cara.
  - Titulares grandes y alineados a la izquierda, y etiquetas en versalitas espaciadas.
  - El recorrido contado como estaciones numeradas.
  - QR sobre una placa blanca redondeada.
- En los pines y los stickers las ondas se calculan como arcos dentro del círculo, sin máscaras.
- En el volante, el QR pasa a 38 mm, lejos del corte, sobre una banda noche.
- Los cinco QR se verificaron decodificando el render.

### 2026-11-22 · Menú del equipo sobre la landing (frontend 2.9.2)
- Si el código secreto se usaba con la página desplazada, el círculo que revela «Detrás de escena» nacía en el glifo, que estaba fuera de la pantalla, y no alcanzaba a cubrirla: se veía la landing debajo de una curva.
- Ahora el círculo nace en el glifo solo si está a la vista; si no, en el centro de la pantalla. Su radio se calcula para cubrir las cuatro esquinas.
- Con el menú abierto, la landing de atrás ya no se desplaza.
- Probado en escritorio y en iPhone con la página desplazada. Código secreto: 18 de 18.

### 2026-11-22 · Logo actualizado en todo el proyecto (frontend 2.9.1)
El logo nuevo viene del archivo de marca «Sintonia Logo NEW UPDATED.svg». Trae el anillo exterior noche, un anillo rojo #ff2500 más ancho y una «s» redibujada.
- El original recorta la «s» con una máscara en mapa de bits. Se vectorizó como un solo trazado: coincide en un 99,9 % con el render del original, y las esquinas de los remates quedaron rectas. Así sirve para la web y para imprimir a cualquier tamaño.
- **Dónde cambió:**
  - `piloto/assets/glifo.svg`, que es el logo de todas las páginas, la consola y el panel.
  - Los íconos del sitio: `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` e `icon-192/512.png`.
  - El glifo animado de la landing, que conserva su animación.
  - Los decks: pitch final (incluidos los glifos pequeños del circuito y de las ondas), pitch técnico, inducción y onboarding del monitor, y status del 26/10.
  - Los stickers 01, 11 y 14 de WhatsApp, la bandeja y la hoja de contacto.
  - Las capturas de la consola del deck de onboarding, que también usa el pitch.
  - Las 10 piezas del material POP, más un sticker nuevo: el logo con la URL alrededor.
- Código secreto del home: 18 de 18.

### 2026-11-22 · Artes del material POP en Affinity
- **Oleada 1:** tarjeta con QR de 90 × 55 mm (frente y reverso), 2 pines de 58 mm y 3 stickers troquelados de 60 mm.
- **Oleada 2:** tótem de 80 × 200 cm, volante media carta y hablador de mesa.
- Todo en CMYK, con sangrado y en Graphik. Cada QR es un solo trazado vectorial, y los cinco que llevan las piezas se verificaron decodificando el render.
- Vistas previas en `docs/pop/artes/` y especificaciones para la imprenta en `docs/pop/README.md`. Los `.af` y los PDF de imprenta quedan fuera del repositorio.
- Falta el logo vectorial de Icesi.

### 2026-11-22 · Landing pública del QR del material POP (frontend 2.9.0 · backend 2.9.0)
Prompt 8 del plan de la prueba externa. Decisiones del equipo (22/11): dos oleadas de impresión, lista de espera cuando no haya cupo, logo de Icesi (archivo por cargar), sin video.
- **Landing (sintonia.my):** la portada «Algo se está armando» pasa a ser la landing del QR. Conserva el glifo y su animación, y explica lo demás:
  - La frase: «Hay que vernos»… y esta vez, sí.
  - Qué hace Sintonía: «su +1 de confianza» dentro del WhatsApp del parche.
  - Cómo funciona, con las 8 viñetas del storyboard (en WebP, 720 px, con carga diferida).
  - Qué es y qué no es.
  - Un pie con el aviso de privacidad y «Solo mayores de 18».
- **Cupo:**
  - La landing le pregunta al backend (`?view=cupo`). Si hay cupo, el botón principal es «Crear mi grupo». Si no lo hay, no responde o el backend no está actualizado, es «Anotarme en la lista de espera».
  - El formulario de la lista pide nombre, WhatsApp, tamaño del parche (opcional), autorización y mayoría de edad.
  - «Ver el estado de mi grupo» abre el plan si ese celular ya participa; si no, explica que el enlace está en el mensaje de Sintonía.
- **Origen por pieza:** `?o=qr-totem`, `qr-volante`, `qr-tarjeta` o `qr-sticker` llega a la inscripción y a la lista de espera (columna `origen`). Los QR (SVG vectorial para Affinity, PNG de 1200 px y una hoja de prueba) están en `docs/pop/` y se regeneran con `python3 tools/qr-pop.py`.
- **Código secreto:** en celular, los deslizamientos cuentan solo si empiezan sobre el glifo. Así la landing se puede desplazar. `tools/qa-home.js` quedó al día.
- **Backend 2.9.0:**
  - `?view=cupo` es pública. Responde con la propiedad `CUPO_ABIERTO` («si» o «no»; por defecto «no»), no con un conteo.
  - La acción `lista_espera` guarda en la hoja nueva `lista_espera`. Valida un celular de Colombia y no anota dos veces el mismo número.
  - El aviso al equipo no lleva ni el nombre ni el número.
  - «Empezar piloto real» conserva la lista.
  - Despliegue: pegar el código, correr `probarMontaje()` y publicar una «Nueva versión».
- QA: backend 101 de 101 · código secreto 18 de 18 · axe sin hallazgos en la landing (celular y escritorio) · los 4 QR decodifican a su URL.

### 2026-11-22 · QA de punta a punta en el repositorio (`tools/qa/`)
- Las pruebas de punta a punta pasan al repositorio: `tools/qa/correr.sh todo` corre el backend sobre la hoja simulada y las páginas reales con Playwright. Usan datos ficticios y no tocan el backend real. Uso en `tools/qa/README.md`.
- La auditoría E2E ahora carga axe-core desde `node_modules`. Antes faltaba `@axe-core/playwright` y el chequeo se saltaba sin avisar.
- Los hallazgos que ya están en el plan se marcan `CONOCIDO`: M8 (disposición a pagar sin `plan_id`) y M9 (largo de la encuesta de cierre).
- **Accesibilidad (frontend 2.8.2, sin cambio de versión):** el botón «Mostrar» del teléfono en la consola pasa de 16 a 24 px de alto (WCAG 2.2, área táctil). El título «Recorrido del grupo» pasa de h3 a h2, para que el orden de los títulos no salte.
- Resultado: backend 95/95 · recorrido 57/57 · consola 26/26 · ola A 21/21 · auditoría E2E 64 OK, 0 ALTA, 0 MEDIA y 2 conocidos · contraste sin fallas · axe sin hallazgos.

### 2026-11-22 · Ajustes visuales de la auditoría anti-slop (frontend 2.8.2)
Auditoría con las skills `no-ai-design-slop` y `audit-ai-design-slop` (catálogo completo). Se renderizó cada superficie en escritorio y en iPhone 13. Cada cambio pasa la prueba de quitar: se elimina lo que no tiene función y se corrige lo mínimo con el sistema DS 3.0, sin rediseñar.
- **La web dice lo mismo que el chat (P1):**
  - El plan cerrado muestra «Aprox. $114.000 por persona», el mismo precio único del chat. La función vive ahora en `S.precioUno` y la usan la consola y la web; se quitó el «Costo» por parada.
  - La encuesta de cierre deja de llamarse «Pulso» en su etiqueta y su encabezado, y ya no promete «4 minutos» (tiene 26 campos). Tampoco lo prometen el plan, el mensaje de la consola ni la instrucción a Gemini. El tiempo real se mide en el ensayo del 25/11.
- **Home (P1):** el texto aparece desde 0,35 s, no desde 1,2–1,8 s. La etiqueta pasa a #a83200 (contraste de 4,40 a 5,45).
- **Pitch (P1/P2):**
  - «Ruta · Hoy» lleva una captura real de la consola 2.8.1, en lugar del marcador de foto.
  - En «Prototipo», «Capturas del piloto · pendientes» se reemplazó por «2 pruebas con mago · n = 1 cada una».
  - En «Factibilidad», el subtítulo del paso 2 queda en una línea («Hoy: consola del mago · después: n8n»), el paso 1 dice «WhatsApp Business · número del equipo» y las notas ya no mencionan Evolution API.
- **Plantillas repetidas (P2):**
  - El bloque oscuro de bienvenida queda solo en inscripción y unirse (clase `.hero.portada`). Plan, encuesta y aviso abren con un título sobre papel.
  - Se quitó el texto de relleno «Ruta clara, ganas intactas».
- **Etiquetas duplicadas (P2):** la inscripción ya no repite el lema («Menos vueltas para salir») y la encuesta tiene una sola etiqueta.
- **Menores (P3):**
  - La versión ya no se ve en el pie de las páginas de participante; queda en `<html data-version>`.
  - El panel escribe «1 grupo · 2 planes», sin paréntesis.
  - Las insignias ya no fuerzan minúsculas.
  - Los pasos hechos ya no van tachados.
  - El correo del aviso tiene 24 px de área táctil.
  - La categoría de las guías sube a 5,38 de contraste.
  - La marca de la consola tiene foco visible.
- **No entra:** los extremos repetidos del SUS. Cambia el formato de un instrumento validado y necesita el visto bueno de Néstor.
- QA: recorrido completo 57 de 57, F0–F5 26 de 26, ola A 21 de 21, auditoría E2E 59 OK con 0 graves, contraste sin fallas en 6 páginas y axe sin hallazgos nuevos.

### 2026-11-22 · Decks al día con la 2.8.1
- **Onboarding del monitor** (`docs/deck-onboarding-monitor.html`):
  - El recorrido usa **capturas reales de la consola 2.8.1** (`docs/deck-onboarding-monitor/`, 8 imágenes con datos ficticios del simulador) en lugar de las pantallas dibujadas de la 2.3.
  - Siete etapas: entrar y esperar (recordar a quien organiza), grupo en 3 pasos, opciones y «¿Qué día?», votos y cierre, confirmar con plazo, día del plan, y encuestas y plan 2.
  - Diapositiva nueva: «Paso 0 · Quién manda qué».
  - El contexto, lo que pasa en el chat, la voz, las contingencias, las reglas y las preguntas frecuentes van según la guía v1.2.
- **Pitch final** (`docs/deck-pitch-final.html`): queda alineado con la decisión del 19/11.
  - Factibilidad: hoy opera una persona con la consola; n8n entra cuando las pruebas manuales dejen de fallar.
  - Ruta: hoy, pruebas con mago en grupos reales de Cali; después, el agente.
  - Validación y solución: tres opciones para fechas concretas, encuesta de WhatsApp con «Ninguna me sirve».
- **Business case** pasa a «Versiones anteriores»: es de octubre (E2 web, W1/W2), antes de D1.

### 2026-11-22 · Documentación al día con la 2.8.1
- **Guía del monitor v1.2** (`docs/guias/onboarding-monitor.md`): reescrita para la consola 2.8.1. Diapositivas nuevas: «Paso 0 · Quién manda qué» y «Lo que toca ahora, y el resto en cuatro pestañas». También se actualizaron el paso a paso de los planes (grupo en 3 pasos, fechas, «¿Qué día?», plazo, encuesta del mago), lo que se registra del chat, la voz, las contingencias y las preguntas frecuentes. Se quitaron las notas de actualización de la 2.7.1 y la 2.8.0. Falta regenerar el deck.
- **Control de guías:** revisión del 22/11 con frontend y backend 2.8.1; el guion de la prueba con Cali, vigente.
- **Prompt maestro v3.2** en el Proyecto (`claude/prompt-maestro-v3.2.md`), para pegarlo en las instrucciones. Incluye versiones, evidencia nueva, calendario real, decisiones del 19/11 y del 22/11, y datos sensibles.

### 2026-11-22 · Guion de la prueba con Cali (prompt 9)
- `docs/guias/prueba-cali.md`: decisiones previas, con modo piloto recomendado y «Empezar piloto real» el jueves; lista de verificación de 12 puntos; quién manda qué en el Paso 0; roles y plantilla de observación por momento con hora; Mago in / Mago off; qué se hace después; tabla de hallazgos para comparar con la prueba externa; criterios A1–A6 para retomar la automatización; riesgos en las 5 dimensiones.
- Entra en el control de guías y en el menú del home.

### 2026-11-22 · Correcciones de la auditoría E2E (frontend 2.8.1 · backend 2.8.1)
Plan en `docs/plan-correcciones-2.8.1.md`. Se corrigen los 4 graves y 5 de los medios y bajos.
- **Plazo para confirmar (G1):** depende de cuánto falta para el plan, medido desde el cierre.
  - Más de 24 h: la víspera a las 6:00 p. m.
  - De 4 a 24 h: 2 h antes del encuentro.
  - Menos de 4 h: sin hora, «marquen si van ahora».
  - Nunca queda en el pasado; sin plazo, la consola no bloquea /hoy ni /salida. También se quitó el doble punto «p. m..».
- **/confirmado y /evento repiten la opción votada (G2):** mismo título corto, la zona una vez y el mismo precio que /opcion_N (`dondeTxt`, `precioUno`). Backend: los títulos de Gemini se cortan en la última palabra completa que cabe en 30 caracteres.
- **Datos sensibles (G3), en dos capas:**
  - Inscripción y unirse: si el texto menciona salud, religión, política u orientación sexual, no se puede avanzar y la página explica cómo decirlo en general.
  - Backend: esa frase se guarda como «[dato sensible omitido]», aunque alguien se salte el formulario, y la consola marca la preferencia.
  - La lista es la misma en `sintonia.js` (`S.SENSIBLE`) y en el backend (`TERMINOS_SENSIBLES_`). Decisión del 22/11: el alcohol y la comida no están en ella, porque «no toma alcohol» es una restricción del plan.
- **Encuesta del mago (G4):** es un paso del recorrido después de la encuesta de cierre de cada plan, incluso si se cayó. El backend dice por plan si ya hay respuesta (`pulso_mago`), así que tampoco se pierde al cambiar de navegador.
- **Arreglos pequeños:**
  - La pestaña Plan muestra las fechas concretas.
  - La página de unirse trae la pista nueva sobre datos sensibles.
  - «Ya aceptó 1 de 3» va en singular.
  - /recordatorio no lleva «[n]» si no hay votos anotados.
- QA: backend 95 de 95, recorrido completo 57 de 57, F0–F5 26 de 26, ola A 21 de 21 (más la comparación con la versión anterior, que ya no aplica), auditoría E2E 59 OK con 0 graves. Quedan los 3 medios aplazados del plan: la disposición a pagar sin plan, el largo de la encuesta de cierre y «Aceptó alguien más» con el grupo abierto (así por diseño).

### 2026-11-22 · Auditoría E2E de la 2.8.0 y plan de correcciones
- `docs/plan-correcciones-2.8.1.md`: una prueba completa simulada en modo prueba (código real, hoja simulada, n = 0 personas reales) dio 48 revisiones bien y 14 hallazgos. Hay 4 graves: el plazo para confirmar puede quedar en el pasado, /confirmado contradice la opción votada, los datos de salud de terceros llegan a la hoja y la encuesta del mago se pierde. El plan trae la causa en el código, la solución, el criterio de aceptación y el calendario hasta la prueba con Cali.

### 2026-11-22 · Ola A de la prueba externa (frontend 2.8.0 · backend 2.8.0)
Prompts 1 a 5 de `docs/prompts-mejoras-prueba-externa.md`, para la prueba con el grupo de Cali. Evidencia: una sola prueba en modo prueba (n = 1, Emergente).
- **Invitar al parche (prompt 1).** La pantalla final de la inscripción ya no dice «¡Listo!»: dice «Falta un paso: invita a tu parche», explica que Sintonía no tiene los números y el botón principal es «Enviar la invitación por WhatsApp» (recibe el foco). En la consola, «Esperar que acepten» trae «Recordar a <quien organiza> que comparta la invitación», con el mensaje listo, y un reloj a las 2 h sin aceptaciones nuevas (fuera de modo prueba).
- **Crear el grupo de WhatsApp (prompt 2).** Tres pasos: guardar a quien organiza como contacto («Copiar nombre y número»), crear el grupo agregándola y mandar «Invitar a…» a los demás. «Invitar a <quien organiza>» vuelve como plan B. Corrige la 2.7.1, que lo había quitado. La guía del monitor se actualizó.
- **Fecha concreta (prompt 3).** La inscripción pide «¿Qué fechas les sirven?» (botones de las próximas 2 semanas en los días marcados, hasta 4) y las guarda como `fechas: AAAA/MM/DD` en la disponibilidad. /opciones dice la fecha («para el sábado 29 de noviembre en la tarde»). Con varias fechas, la cola de Proponer agrega la encuesta «¿Qué día?» antes de la del plan. El cierre precarga la fecha. Gemini recibe la fecha concreta. Los grupos inscritos antes ven las próximas 3 fechas que caen en sus días.
- **Mensajes cortos y en orden (prompt 4).**
  - Cada opción cabe en 4 líneas: título, qué van a hacer, dónde (la zona una sola vez) con un solo precio y el mapa.
  - El precio es el punto medio del rango, redondeado a miles («$80.000 – $148.000» → «aprox. $114.000 por persona»). Se eligió el punto medio para no prometer un plan más barato de lo que suele salir.
  - El enlace de Maps lleva al mismo lugar, pero es más corto: espacios como «+», comas sin codificar y sin el departamento. **Falta probarlo en un teléfono real.**
  - Mientras el grupo vota no se pueden copiar /confirmado, /evento, /hoy, /salida, /todos ni la encuesta de cierre. /recordatorio desaparece cuando ya votaron todos.
  - /confirmado y el evento dicen hasta cuándo marcar si van (la víspera a las 6:00 p. m., o 3 h antes si el plan es muy pronto). Antes de ese plazo, la consola no ofrece /hoy ni /salida, salvo en modo prueba.
- **Avisos y preferencias (prompt 5).**
  - Backend 2.8.0: un correo por cada aceptación nueva («Aceptó 1 persona más: 2 de 3»), sin nombres ni números. Se apaga con `AVISO_POR_ACEPTACION = no`. `backend/README.md` explica que `NOTIFICAR_A` acepta varios correos separados por coma y que el del monitor va en las propiedades del script.
  - En la consola, «Aceptó alguien más» queda en la fila del grupo hasta que lo abres.
  - El paso 2 de la inscripción pide describir al grupo en general. La pista sobre datos sensibles va arriba del campo, con un ejemplo: «hay una restricción de alcohol».
- QA: backend 90 de 90, recorrido completo 57 de 57, ola A 22 de 22 (inscripción en iPhone 13 con capturas antes y después), F0–F5 25 de 25, axe sin hallazgos nuevos.

### 2026-11-22 · Voz: «Tu +1 de confianza» (frontend 2.7.3 · backend 2.7.4)
- Sintonía se presenta como **«tu +1 de confianza»** cuando le habla a una persona y como **«su +1 de confianza»** cuando le habla al grupo. Reemplaza «el quinto amigo» y la fórmula «amigo n + 1» de la 2.7.2.
- Cambia en la bienvenida a quien organiza, el primer mensaje a cada persona y /ingreso (constantes `MARCA_TU` y `MARCA_SU`), en los prompts de Gemini (backend 2.7.4: proponer y redactar), en el texto de E1.5 (`n8n/PROMPT-n8n-builder.md`), en E3 y en la demo del DS. También en el README, la guía y el deck del monitor, el business case y los prompts de avatares.
- Los decks históricos (pivote, status y método P7, pitch técnico, inducción v1) conservan la frase de su momento.

### 2026-11-22 · Repo público con controles y «el amigo n + 1» (frontend 2.7.2)
- **Seguridad:** el repositorio sigue público, como excepción documentada en `docs/seguridad-repo.md`: en el plan Free, Pages no publica desde repos privados, y aun con Pro el sitio seguiría siendo público. Hay una revisión automática nueva de claves, correos y teléfonos (`tools/revisar-datos.py`, acción «Seguridad de datos») y un `SECURITY.md`; el WhatsApp personal de un integrante sale de la página archivada del P4 (sigue en el historial de git).
- **Voz:** «el quinto amigo» no tenía un sustento fijo. Ahora Sintonía es el amigo n + 1 del parche según cuántos son (3 → «el cuarto amigo»), y en pareja o sin saber el tamaño, «el amigo extra». Cambia en la bienvenida al grupo, en el primer mensaje a cada persona y en la invitación a inscribirse; el texto de E1.5 en `n8n/PROMPT-n8n-builder.md` también.

### 2026-11-22 · Aprendizajes de la prueba externa y prompts de mejora
- `docs/prompts-mejoras-prueba-externa.md`: hallazgos por momento de la prueba externa (n = 1, modo prueba, Emergente), decisiones de la reunión P8c del 19/11 y 9 prompts en 4 olas (antes de la prueba con Cali, sustentación, material POP y guion de la prueba).
- `ESTADO.md` §4 se reordena con esas prioridades; n8n y licencias quedan aplazados.

### 2026-11-17 · Portada del home en celular
- El glifo va arriba al centro; el texto sigue alineado a la izquierda, con 28 px de margen a los lados y más aire entre bloques; el wordmark baja al centro. Escritorio sin cambios. QA del código secreto: 20 de 20.

### 2026-11-17 · El home al día con el repo y el código secreto en celular
- **Home generado:** las tarjetas del menú «Detrás de escena» salen de `home.json` y del repo con `tools/home.py`. Hay una tarjeta nueva, «Estado del repo», con las versiones, el último cambio, la fecha de `ESTADO.md` y sus tres primeros pendientes. `--check` revisa enlaces rotos, decks sin listar y versiones que no estén en `ESTADO.md` o en este archivo. La acción `.github/workflows/home.yml` lo regenera y lo revisa en cada push a `main`. Protocolo: `docs/protocolo-home.md`; notas para trabajar el repo: `CLAUDE.md`.
- **Código secreto en celular:** ↑ ↑ ↓ ↓ ← → ← → con deslizamientos. La portada ya no se desplaza ni recarga al deslizar; se ignoran los bordes (gesto de «atrás») y la franja de abajo; hay 4,5 s entre deslizamientos (antes 2,5 s) y el teléfono vibra con cada acierto. Prueba: `tools/qa-home.js` (iPhone 13, Pixel 7 y escritorio, 20 de 20).
- La versión que aparece junto a «Versiones» ya se veía vacía (leía una variable que no existe); ahora la escribe el generador, con frontend y backend.
- Enlaces del menú: entran «Estado del proyecto» y «Stickers»; el protocolo M2 pasa al archivo (superado).

### 2026-11-15 · Stickers de Sintonía v1
- `docs/stickers/`: 14 stickers estáticos de marca (512 × 512 WebP de menos de 100 KB y PNG), ícono de paquete 96 × 96, emojis por sticker, hoja de contacto, guía de uso por momento del plan y el generador. Pedido de la prueba de Juan José.

### 2026-11-15 · Prueba de Juan José con la consola 2.7.0 (frontend 2.7.1 · backend 2.7.3)
- **Crear el grupo:** WhatsApp no deja crear un grupo vacío. La consola y la guía del monitor dicen ahora: crear el grupo agregando a quien organiza (con «Copiar su número») y mandar el enlace a los demás; «Invitar a…» ya no aparece para quien organiza.
- **Emojis como «?»:** los mensajes que se abren en WhatsApp (`wa.me`: «Abrir chat», «Enviar a…», invitaciones) van sin emojis; los que se copian los conservan. El saludo pasa a «Hola, Paula. Soy Sintonía…».
- **Ajustar con Gemini:** vuelve el nombre y abre un campo para escribir la indicación, con sugerencias (más corto, más cálido, tono entre amigas, más formal, sin jerga). El backend pone la indicación primero y pide español neutro, sin jerga caleña (2.7.3).
- **Llegadas:** «Llegó», «En casa» y «Llegaron todos» se ven al instante; la consola los sostiene 3 min aunque la hoja tarde en reflejarlos.
- **«Pulso» pasa a «Encuesta de cierre»** en la consola, y la encuesta por persona («Copiar mensaje» o «Enviar a…») está también en Mensajes · Cierre. Las páginas de participante no cambian.
- **Encuesta del mago:** la escala de Desempeño se muestra de «Fracaso» a «Perfecto» (como las demás, de menos a más); se guarda invertida para conservar la escala de NASA-TLX (0 = perfecto).
- QA: backend 85 de 85; recorrido completo 52 de 52; F0–F5 y 2.7.1 25 de 25; axe-core sin hallazgos.

### 2026-11-15 · «Empezar piloto real» conserva los minutos del mago (backend 2.7.2) · **desplegado el 15/11**
- `operacion` y `sesiones` pasan a la lista de hojas que no se borran: son el registro de horas del monitor. El panel solo cuenta los minutos de grupos en modo piloto, así que los de los ensayos no entran en las métricas.
- Las sesiones que se cerraron solas en planes que ya no existen dejan de pedir minutos en la consola.
- La pestaña «⟲ Empezar piloto real» lo explica (la lista de lo que se conserva la manda el backend).
- QA: backend 85 de 85.

### 2026-11-15 · El motor puede pedir más opciones (backend 2.7.1)
- `reabrir_opciones` entra en `MOTOR_ACCIONES`: E1.5 puede abrir una ronda 2 de opciones sin marcar el plan como caído, igual que el mago en E1 (implicación N7 de `ESTADO.md`). Solo en planes de E1.5 (`solo_e15` si el plan es de E1).
- QA: backend 84 de 84.

### 2026-11-15 · Plan de mejoras F0–F5 de la revisión visual (frontend 2.7.0 · backend 2.7.0)
Plan y estado: `claude/revision-visual-consola-2026-11-15.md` (Proyecto).
- **F0 · Riesgos ante el grupo:** ningún texto con [corchetes] se copia ni se abre en WhatsApp (queda marcado y la consola dice qué falta); /hoy ya no inventa el conteo si nadie se apuntó. «Revocar y purgar» pasa a un menú «⋯» por persona, con confirmación.
- **F1 · Una pantalla de trabajo:** cola de mensajes (solo el siguiente va abierto; lo copiado o enviado se pliega con su hora; el atajo C actúa sobre el abierto). La acción va arriba y la ayuda debajo; el aviso de «Mago in» es una línea con botón. El mapa del recorrido vive en la columna izquierda, vertical, en pantalla ancha, y arriba del paso en media pantalla. La barra de pestañas flota abajo hasta llegar a su lugar. «Mensajes del mago al grupo» salió de Llegadas (cada mensaje se marca en su plantilla; queda «Envié otro mensaje al grupo»).
- **F2 · Formularios de un toque:** votos con «− n +» y barra (la ganadora se resalta y se elige sola); día y hora en botones según la disponibilidad del grupo («Otro día u hora» abre los campos); llegadas con un botón por persona y estado, con conteo arriba.
- **F3 · Sistema visual:** mapa semántico de color (naranja = acción, noche = seleccionado, crema = solo modo prueba, mostaza = solo IA, vitral = información, rojo = destructivo). «Ajustar tono» pasa a botón secundario sin emoji; fuera «v1», el id corto y la condición repetida; estados con mayúscula inicial y «Cerrado» en vez de «Fijado». Títulos cortos (el plan va debajo), «Publicado hace 3 min», foco visible en la marca, avisos arriba al centro por 3 s (6,5 s los errores).
- **F4 · Coherencia y privacidad:** la inscripción ya no ofrece «Trabajo» (el piloto es para amigos, familia o pareja); el pulso muestra un aviso con «Volver a intentar» si tarda más de 15 s; los teléfonos se ven enmascarados (+57 300 ••• 0001) con «Mostrar».
- **F5 · Medir la consola:** con «Mago in», la consola mide segundos activos, toques y scroll por etapa del mapa y los envía al cerrar la sesión (hoja nueva `medicion_consola`). Después de cada plan, **pulso del mago**: SUS de la consola y NASA-TLX sin ponderar (hoja nueva `pulso_mago`). El panel muestra las dos por condición en «La consola del mago».
- **Backend 2.7.0:** acciones `pulso_mago` y `medicion_consola` (requieren la llave de administración); `probarMontaje()` crea las hojas nuevas. Sin el despliegue, la consola sigue funcionando y avisa al guardar el pulso del mago.
- QA: backend 82 de 82; recorrido completo 52 de 52; F0–F5 22 de 22; axe-core sin hallazgos; sin scroll horizontal a 390 px.

### 2026-11-15 · Mapa del recorrido y revisión visual (frontend 2.6.0)
Revisión visual completa y plan de mejoras: `claude/revision-visual-consola-2026-11-15.md` (Proyecto).
- **Mapa del recorrido** arriba de «Lo que toca ahora»: Plan 1 y Plan 2 en cinco etapas (Grupo, Proponer, Decidir, El día, Cierre) bajo los tres momentos (activación, interacción, continuidad). Cada etapa dice si está hecha, si toca ahora o si falta, con un resumen corto («3 de 3 aceptaron», «Ganó: …», «vie 20 · 19:00 · llegaron 3/3», «Pulso 1 de 3»). Tocar una etapa abre su pestaña y su formulario. Debajo, solo los pasos de la etapa actual; la lista completa queda plegada.
- **Relojes:** se apagan cuando lo que miden ya pasó (llegadas, «en casa», pulso), no solo cuando se marcó el mensaje. En modo prueba no se muestran, porque no hay espera.
- «Modo prueba» ya no se estira a todo el ancho con la sesión del mago abierta.
- QA: recorrido 52 de 52 (incluye el mapa); axe-core sin hallazgos.

### 2026-11-14 · QA visual de la consola (frontend 2.5.1)
- Los contenedores que pueden partirse en dos líneas (condición, modo prueba, sesión del mago) dejan de ser píldoras: radio de 16 px y la misma altura; los botones internos, 11 px. La sesión del mago queda en una sola línea en escritorio.
- Modo prueba sin texto repetido (el aviso de abajo ya lo dice); la barra noche flota separada del borde y el contenido ya no asoma por sus esquinas.
- Los mensajes de una pestaña oculta ya no aparecen recortados; etiquetas de etapas con separación; «Atajos» se oculta en celular.
- QA: recorrido 49 de 49; axe-core sin hallazgos.

### 2026-11-14 · Marca actual, enlaces de ubicación y accesibilidad (frontend 2.5.0 · backend 2.5.0)
QA de UX, UI y accesibilidad: `claude/qa-ux-ui-a11y-consola-2026-11-14.md` (Proyecto).
- **Enlaces de ubicación:** se busca por nombre y dirección (Google Maps abre la ficha del lugar); las coordenadas solo valen si caen en Cali y se corrigen si la hoja en español las leyó como miles (3.4516 → 34516); un dato vacío ya no reemplaza uno bueno; «Ver en el mapa» en cada mensaje con ubicación. `probarMontaje()` reporta la calidad de las ubicaciones.
- **Capa de marca 2026-11** (`piloto/assets/consola.css`) en la consola y el panel: reemplaza la firma «radio» del DS 3.0 (selector de banda, interruptor de palanca, luz piloto, mono) por el lenguaje de la portada y el pitch final. Barra noche fija con la sesión del mago; un solo sistema de botones; tarjetas de mensaje con una fila de acciones; recorrido segmentado; trazo de onda.
- **Media pantalla y celular:** la acción va primero por debajo de 1100 px.
- **Relojes** (recordatorio, salida, checkpoint, en casa, pulso) con «Toca ya» en la lista y en el título de la pestaña. **Atajos** C, N, M y ?.
- **Accesibilidad:** sin hallazgos de axe-core (WCAG 2.2 AA) en consola, panel y páginas de participantes; foco que vuelve a la acción del paso; cambio de paso anunciado; avisos que no tapan botones; «reducir movimiento».
- **Carga liviana:** `?view=mago&inv=0`; el inventario se pide una vez cada 10 min o con «Recargar».
- QA: backend 78 de 78; recorrido completo 49 de 49.

### 2026-11-15 · El mago como usuario (frontend 2.4.0 · backend 2.4.0)
Ajustes de la segunda prueba (14/11) y su grabación de pantalla. Plan: `claude/plan-ejecucion-ajustes-2026-11-15.md` (Proyecto).
- **Lo que toca ahora** es la pantalla de trabajo: cada paso trae sus mensajes adentro, con «Copiar y marcar enviado», y botones directos (cerrar reclutamiento, crear plan, «Llegaron todos», «Todos en casa», pulso por persona).
- **Lo escrito no se pierde** al cambiar de pestaña o al actualizarse la consola (V1). Día y hora del encuentro en dos campos; la hora en una lista de 15 en 15 min.
- **Se registra la decisión de cada ronda**, no el voto de cada persona: votos por opción copiados de la encuesta, votaron X de Y, ronda (hoja nueva `decisiones`). «Pedir más opciones» durante la votación sin marcar el plan como caído ni gastar el plan 2 (V3). La hoja `votos` queda por compatibilidad.
- **Encuestas y evento de WhatsApp listos para copiar** campo por campo, con la indicación de una o varias respuestas (V4, V7). El enlace largo de Google Calendar sale de `/confirmado`, que ahora son tres mensajes cortos.
- **Gemini propone siempre 3 opciones** (cumple todo, punto medio, algo diferente), recibe la disponibilidad del grupo y el chat pegado; si trae menos, pide otra vez una vez. Cada opción lleva lugar, zona y enlace de Google Maps. Aviso si se pide sin contexto (V2).
- **Pulso con enlace personal** por persona; el aviso al grupo ya no lleva un enlace genérico que solo abría en el celular del registro (V6). En modo prueba, llegadas y pulso sin esperar la hora del encuentro.
- **Textos**: `/ingreso` más corto; `/opciones` dice el día; `/hoy`, `/todos`, `/dia` nuevos; `/horario` con horas de encuentro de la franja (V5); fuera «No usamos su ubicación», «Gracias por sintonizar hoy» y «Si hubo sintonía, sigan».
- **Grupo**: nombre del grupo en el registro (`grupos.nombre`) y en la consola; mensaje de bienvenida con el enlace de inscripción; archivar grupos de prueba en la consola; aviso tras 10 min sin actividad para cerrar Mago off (V9); avisos de inscripción en la consola y, con `NOTIFICAR_A`, por correo.
- **Mensajes** en orden cronológico por etapa con etiquetas para saltar; «Indicación para Gemini» aparte del texto base.
- QA: backend 76 de 76; recorrido completo en el navegador 48 de 48 (guion de la grabación, modo prueba); QA visual sin desbordes.
- **Pendiente:** replicar en n8n (W1, W3, W4, W5) para que E1.5 tenga el mismo estímulo; paquete de stickers en la cuenta.

### 2026-11-14 · Marca en las páginas de participantes (frontend 2.3.2)
- Registro, unirse, plan, pulso y aviso usan el wordmark «sintonía» y un hero en noche con mostaza y vitral; el registro lleva el lema «Menos vueltas, más plan».
- La versión se ve en el encabezado de la consola y del panel (no tienen pie de página).
- QA visual en escritorio y celular (iPhone 13): sin desbordes horizontales; QA E2E 24 de 24.

### 2026-11-14 · QA de punta a punta de la consola (frontend 2.3.1)
- **QA E2E** del flujo E1 en la consola (grupo → /ingreso → opciones y encuesta → votos y empate → cierre con salida calculada → /confirmado → llegadas → pulso → Mago off), contra el backend 2.3.6 en una hoja simulada: 24 de 24.
- **Arreglo:** marcar «En casa» a alguien sin «Llegó» antes ahora registra las dos cosas. Antes, esa persona no contaba como llegada (ni en «Lo que toca ahora» ni en la métrica llegaron / invitadas).

### 2026-11-14 · Propuestas más rápidas y look & feel (frontend 2.3.0 · backend 2.3.6)
- **Backend 2.3.6:** antes de llamar a Gemini, el inventario activo se filtra con lo que pidió el grupo (zona, franja y presupuesto) y se envían como máximo 50 lugares, en vez de los 1000. Si el filtro deja menos de 15, se afloja solo. Las ids que devuelve Gemini se siguen validando contra todo el inventario activo. QA: 67 de 67.
- **Look & feel:** la consola, el panel y las páginas de participantes usan la marca actual (papel y noche, vitral como color principal, mostaza de acento, naranja en el detalle, títulos en Inter 800). Solo se sobrescriben tokens semánticos; la paleta del DS 3.0 no cambia.

### 2026-11-14 · Inventario verificado (backend 2.3.5)
- **Solo entra lo marcado «activo».** Antes, un `estado` vacío contaba como activo: con el inventario ampliado (1000 filas, todas con `estado` vacío) Gemini podía proponer lugares sin verificar, y cada propuesta le enviaba las 1000 filas.
- `probarMontaje` acepta el inventario de 33 columnas en otro orden: las 14 del código están, el código lee por nombre y nunca escribe en esa hoja.
- **Antes de desplegar:** marcar en la hoja los lugares verificados como `activo` y el resto como `por_confirmar`; si no, la consola no tendrá lugares para proponer.

### 2026-11-14 · Velocidad, marca y línea base (frontend 2.3.0 · backend 2.3.4)
- **Más rápido (backend 2.3.4):** la hoja, cada pestaña y sus filas se leen una sola vez por consulta; cualquier escritura descarta la copia de esa pestaña. Antes la vista del mago abría la hoja en cada lectura y leía «preferencias» una vez por grupo. QA: 67 de 67.
- **Marca:** el logo final (glifo con anillos) reemplaza el círculo genérico en las 8 páginas del piloto (`piloto/assets/glifo.svg`); la consola muestra el wordmark «sintonía» con la tilde.
- **Línea base:** «planes que sí hicieron» y «planes que se cayeron el último mes» pasan a una sola pregunta, comparable con la encuesta del pivote: «De los últimos 5 planes que propusieron en el chat del parche, ¿cuántos se hicieron?». Se guarda en las mismas columnas (caídos = 5 − hechos); el panel cambia sus etiquetas.

### 2026-11-14 · Ajustes del test drive (frontend 2.3.0 · backend 2.3.3)
Ensayo interno del 13/11 en modo prueba (Juan José como mago). Todavía no hay grupos reales: los cambios entran antes del primer plan del piloto, así que todos los grupos tendrán la misma versión.
- **Grupo:** «Crear el grupo de WhatsApp y enviar el enlace», «Enviar /ingreso» y «Crear el plan 1» son tres pasos. La tarjeta del grupo guarda el enlace de invitación y arma «Invitar a…» por persona (la privacidad de cada usuario puede impedir agregarlo directo).
- **Opciones:** `/opciones` pasa a ser una introducción, seguida de un mensaje por opción (`/opcion_1` a `/opcion_3`) y de `/encuesta` (pregunta y opciones para la encuesta de WhatsApp, de una sola respuesta, con «Cualquiera me sirve» y «Ninguna me sirve»). La votación se marca como enviada desde la encuesta. Nuevo `/empate`.
- **Recordatorio:** la versión de grupo usa conteo («Van 2 de 3 votos»), sin nombres. La personal queda para después de 24 h.
- **Cierre:** el encuentro se elige en pasos de 15 min y la salida sugerida se calcula sola (1 h antes, editable), con una vista previa «Salida → Encuentro».
- **Confirmación:** `/confirmado` sin la petición de asistencia y con enlace «Agéndenlo» (Google Calendar). Nuevas `/asistencia` («¿Van?»), `/reprogramar` (otro día u otra hora) y `/horario` (encuesta con horas concretas).
- **Día del plan:** `/checkpoint` y `/en_casa` como encuesta. `/salida` recuerda el pico y placa en días hábiles. Si el encuentro es después de las 8:00 p. m., el recorrido pide «en casa» y pulso al día siguiente a las 10:00.
- **Pulso:** en modo prueba abre antes de la hora del encuentro. SUS ítem 7: «aprenderían».
- **Consola:** una carga vieja ya no pisa una más nueva (los estados «retrocedían»). Votos con las mismas palabras de la encuesta.
- **Backend 2.3.3:** el prompt de Gemini pide títulos de 30 caracteres como máximo y una descripción de una o dos frases (`PROMPT_VERSION` p2-2026-11). QA: 67 de 67. La consola recorta los títulos largos aunque el backend no esté desplegado.
- **Pendiente:** replicar en las plantillas de n8n (W1, W3, W4 y W5) para que E1.5 envíe lo mismo que E1. 

### 2026-11-06 · Favicon
- **Nuevo** en la raíz: `favicon.svg` y `favicon.ico` (16, 32 y 48 px; disco mostaza con la «s» del logo final, sin anillos para que se lea en la pestaña), `apple-touch-icon.png` (180 px), `icon-192.png` e `icon-512.png` (glifo completo con anillos) y `site.webmanifest`.
- Etiquetas `<link rel="icon">`, `apple-touch-icon` y `manifest` en el `<head>` de las páginas del portal, el piloto, los decks y las guías. `archivo/` y `e3-app/` no se tocan: reciben `/favicon.ico` desde la raíz.

### 2026-11-06 (tarde) · Onboarding y plan de pruebas alineados
- **Deck de onboarding del monitor** (`docs/deck-onboarding-monitor.html`): la consola aparece como `sintonia.my`; el ejemplo de `/confirmado` incluye dirección y presupuesto; la etapa 7 menciona las preguntas de precio para quien organiza.
- **Orden de lectura:** el mapa de la consola se numera de arriba abajo y de izquierda a derecha, y en la etapa 4 el aviso de «faltan votos» pasa a ser el paso 2. En las etapas 1, 2 y 7, donde el orden de las acciones no sigue el de la pantalla, una ruta punteada une los marcadores 1 → 2 → 3. Capítulos en secuencia: Contexto · Operación · Walkthrough · En el chat · Reglas · Cierre.
- **One-pager** (`docs/plan-pruebas-usuario.html` + PDF): bloques en orden de lectura 1 → 8 sin saltos entre columnas; la tabla de métricas sigue el orden de las preguntas; «pulso» como en la consola; ensayo del monitor en el calendario.
- `docs/guias/onboarding-monitor.md` v1.1 con el mismo vocabulario. El portal enlaza al deck de onboarding.

### 2026-11-06 · Monitor, plan de pruebas y aviso v2
- **Aviso de privacidad v2 aprobado por Néstor.** Falta publicar el texto en `piloto/aviso.html` y subir `AVISO_VERSION` (frontend y Propiedades del script) antes del primer grupo real de E1.5.
- **Nuevo:** `docs/deck-induccion-monitor.html` (14 diapositivas) y `docs/guias/onboarding-monitor.md` (19 diapositivas en Markdown, fuente para el motor de presentaciones). El monitor opera E1 como mago con acceso a la consola; la clave se entrega en persona y se rota al terminar.
- **Nuevo:** `docs/plan-pruebas-usuario.html`, one-sheet imprimible (carta) con preguntas, pruebas, métricas, participantes, roles, calendario propuesto y lo que falta antes de arrancar.
- **n8n:** arreglos del 3/11 en la instancia (privacidad de E1.5-01, plantillas W0–W5, `pid` en `view=plan`, eventos). Siguen abiertos B1, B5 e I5. Nuevo `n8n/separar_respaldo.py` para pasar el respaldo de los flujos al repo. Detalle en `n8n/CHANGELOG.md`.
- Menú del portal: enlaces a la inducción y al plan de pruebas.
- Sin cambios en el frontend (2.2.2) ni en el backend (2.3.2).

### 2026-10-30 · E1.5 · Flujos en n8n revisados
- **En la instancia de n8n:** 9 flujos (E1.5-01, `SW · Avisar revisor`, `SW · Enviar mensaje` y W0–W5). Todos inactivos y sin ejecuciones de producción. Los W0–W5 aún no están exportados al repo.
- **Bloqueantes encontrados:** los sub-flujos envían por Evolution API sin aprobación humana (contradice la automatización asistida), `view=plan` sin `pid` en W2–W5, plantillas sin llenar en W1–W5, texto equivocado en W0, y W1 envía `/opciones` antes de `publicar_plan`.
- **Nuevo:** `n8n/GUIA-CONTINUACION.md` (arreglos y 12 pruebas), `n8n/PROMPT-n8n-builder.md` (recorrido del storyboard M2 para el constructor de IA de n8n) y `n8n/CHANGELOG.md`.
- **Actualizado:** `n8n/E15-01-voto-minimo.json` (lee los campos del formulario por etiqueta; cuerpo de `evento` por parámetros) y `n8n/README.md`.
- Sin cambios en el frontend (2.2.2) ni en el backend (2.3.2). Estado detallado en `.cowork/estado-e15-n8n.md` (local).

### 2026-10-24 · E1.5 · Canal y primer flujo en n8n
- **Canal de E1.5: automatización asistida.** n8n interpreta y redacta; una persona revisa y copia y pega en el grupo, desde el mismo número y los mismos grupos que E1. La API de grupos de Meta queda como fase posterior (exige cuenta oficial verificada y un número en Cloud API; no aplica al número de la app).
- **Nuevo:** `n8n/` con `E15-01-voto-minimo.json` (formulario → resolver → votar o evento; escala a una persona ante cualquier duda), `README.md` y `GUIA-IMPLEMENTACION.md`. Sin credenciales. Aún sin probar contra el backend desplegado.
- Sin cambios en el frontend (2.2.2) ni en el backend (2.3.2). Detalle en `.cowork/decisiones-p7.md` §9 (local).

### 2026-10-24 · Sync P7c · Semana de pruebas desde cero
- **Diseño nuevo:** dos condiciones en paralelo, las dos en WhatsApp: **E1 · WhatsApp + mago** y **E1.5 · WhatsApp automatizado** (n8n; valor interno `E2`). Reemplaza a E2 (web app). 2 grupos por condición más 1 de reserva, y 2 planes por grupo.
- **Métricas principales:** SEQ por momento y SUS, validadas con Néstor. De contexto: llegaron / invitadas, minutos humanos por plan (mago in / mago off) y Nivel 2.
- **Publicado:** frontend 2.2.2 en `main` (GitHub Pages) y backend 2.3.2 en Apps Script. QA del backend: 67 de 67 (`node backend/qa/qa_backend.js`).
- **DS 3.0 en el piloto:** tokens, Button, Luz piloto, Lista del plan, Selector de banda y Hoja con asa en la consola, el panel y las páginas de participantes (`piloto/assets/ds3.css`).
- La viabilidad técnica del motor queda **pendiente**: la revisión con Monk no ocurrió. Corrige D4 de las Decisiones P7.
- Fuera del piloto: botón de pánico (hoja de ruta).

### 2026-10-15 · Decisiones P7 · Canal único
- **Canal fijo: WhatsApp.** Se cierra la comparación con la web app (E2).
- **E3 (chat con IA y DS 3.0)** queda como frontera de solución standalone; mitiga la dependencia de un solo canal (Meta).
- Sin cambios de código en este registro. Detalle en `.cowork/decisiones-p7.md` (local).

### 2026-10-04 · Reestructura
- Estructura por componentes: `piloto/`, `backend/`, `datos/`, `docs/`, `archivo/`.
- El frontend en uso pasa de `/M2-Claude/` a la URL estable `/piloto/`. `404.html` redirige las URLs anteriores con sus parámetros.
- La raíz deja de ser la landing de H1 y pasa a ser el portal del proyecto.
- Todo lo de antes del pivote (H1–H4, panel de investigadores, decks de P4) pasa a `archivo/p4-pre-pivote/`.
- Las versiones M1-Claude, M1-gemini y M2-gemini pasan a `archivo/` y quedan sin conexión al backend del piloto.
- Las ramas `M1-Claude`, `M1-gemini` y `M2-gemini` se convierten en tags (`piloto/v1.0.0`, `archivo/gemini-m1`, `archivo/gemini-m2`). Desde ahora solo existe `main` más ramas cortas de trabajo.
- Historial del backend y del inventario reconstruido en commits propios, a partir de las copias de respaldo del equipo.

## Frontend del piloto (`piloto/`)

Desde la 2.3.0, el detalle de cada versión está en la sección «Repositorio» (arriba). Resumen por versión:

### [2.8.2] · 2026-11-22 · Ajustes visuales de la auditoría anti-slop · **en vivo**
Tag `piloto/v2.8.2` por crear (al congelar, el jueves 26). Solo frontend; el backend sigue en 2.8.1.
### [2.8.1] · 2026-11-22 · Correcciones de la auditoría E2E
Tag `piloto/v2.8.1` por crear (al congelar, el jueves 26).
### [2.8.0] · 2026-11-22 · Ola A de la prueba externa (invitar, crear el grupo, fechas, orden, avisos)
Tag `piloto/v2.8.0` por crear.
### [2.7.3] · 2026-11-22 · Voz «Tu +1 de confianza»
Tag `piloto/v2.7.3` por crear.
### [2.7.2] · 2026-11-22 · «El amigo n + 1» en los mensajes
Tag `piloto/v2.7.2` por crear.
### [2.7.1] · 2026-11-15 · Prueba de Juan José
Grupo con quien organiza, `wa.me` sin emojis, Gemini con indicación, llegadas al instante, «Encuesta de cierre», escala de Desempeño. Tag `piloto/v2.7.1` por crear.
### [2.7.0] · 2026-11-15 · Plan de mejoras F0–F5
Marcadores `[n]` bloqueados, menú «⋯» por persona, cola de mensajes, mapa en la columna izquierda, pestañas flotantes, votos «− n +», día y hora en botones, llegadas en un toque, color semántico, teléfonos enmascarados, sin «Trabajo» en la inscripción, pulso del mago y medición de la consola. Tag `piloto/v2.7.0` (creado el 15/11).
### [2.6.0] · 2026-11-15 · Mapa del recorrido (2 planes × 5 etapas) y relojes que se apagan
### [2.5.1] · 2026-11-14 · QA visual (radios y alturas, barra flotante, mensajes recortados)
### [2.5.0] · 2026-11-14 · Marca actual, enlaces de Google Maps, relojes, atajos y accesibilidad (axe 0)
### [2.4.0] · 2026-11-14 · El mago como usuario: decisión por ronda, encuesta nativa, textos nuevos, formularios que no se borran
### [2.3.2] · 2026-11-14 · Marca en las páginas de participantes
### [2.3.1] · 2026-11-14 · QA de punta a punta de la consola
### [2.3.0] · 2026-11-14 · Ajustes del test drive, velocidad y look & feel

### [2.2.2] · 2026-10-24 · Feedback del QA, radios y controles de la barra superior
- **Mago in / off rediseñado:** un estado (luz, «Fuera de línea» o «En línea · 57 min», quién y en qué plan) y un solo botón (Button primario «▶ Mago in» o «■ Mago off»). Se quitan la empuñadura y el punto decorativo de «Presione para hablar». Aviso a las 2 h; a las 4 h la sesión se cierra sola sin minutos y la consola pide registrarlos a mano.
- **Modo prueba:** título, estado escrito y un interruptor estándar; activo = mostaza con «SÍ» y aviso en la lista de grupos.
- **Radios consistentes:** contenedores 16 px, controles internos 12 px, botones y fichas en píldora.
- **Recorrido:** crear el grupo de WhatsApp, /ingreso y el plan 1 son un solo paso (con dos botones). /opciones y /confirmado se marcan como enviados en Mensajes y el recorrido avanza. Las secciones terminadas se pliegan. Aviso «Abre Mago in» si no hay sesión abierta.
- **Lista de grupos:** cada fila muestra su paso pendiente.
- **Pestaña Plan:** fichas «Plan 1 · Plan 2» en lugar del menú. La pestaña Llegadas pasa a «Llegadas y tiempo».
- **Participantes:** «Ahora: …» debajo de la Luz piloto en el plan fijado; en E1 el paso del día dice que se avisa en el grupo de WhatsApp. Fichas de días y franjas con ✓.
- Requiere el backend 2.3.2.

### [2.2.1] · 2026-10-24 · DS 3.0 en las páginas de participantes y mago in / off inequívoco
- **Participantes** (inscripción, aceptación, plan, pulso, aviso): tema DS 3.0 y **Button** del DS (anatomía de `.s-button` sobre `.btn`).
- **Plan:** **Luz piloto** con el estado (Esperando al parche, Buscando opciones, Votación abierta, Plan fijado, El plan no se dio) y **Lista del plan** «Así va tu plan» (5 pasos con el actual marcado). El pulso dice «unos 4 minutos».
- **Consola · Mago in / off:** caja gris punteada con «Fuera de línea» frente a caja cobalto profundo con «En línea» y el reloj; **tira fija arriba** mientras la sesión está abierta, con «■ Mago off» siempre a mano; el título de la pestaña muestra «● En línea». El estado cambia en el acto al abrir o cerrar la sesión, sin esperar la recarga.

### [2.2.0] · 2026-10-24 · Consola con componentes del DS 3.0
- **Tema DS 3.0 en la consola y el panel** (`assets/ds3.css`): tokens del DS 3.0 en modo Claro, puente de las variables del piloto y fuentes Archivo, Inter y JetBrains Mono. Inscripción, aceptación, plan y pulso siguen con el estilo actual.
- **Barra superior:** Selector de banda (E1 / E1.5), Interruptor de palanca para el modo prueba (apagado = piloto real) y **Mago in / mago off** con «Presione para hablar» y el Display de señal (minutos en línea).
- **Grupos como lista** (Fila de sintonía + Luz piloto: Reclutando, Votación, Fijado, Caído, Desestimado). Elegir un grupo reemplaza el menú «Grupo».
- **«Lo que toca ahora»** (Próxima sintonía): el siguiente paso del grupo con un botón que lleva a la pestaña y resalta el control. **Recorrido del grupo** (Lista del plan): 12 pasos del grupo, plan 1 y plan 2, con hecho / ahora / pendiente.
- **Pestañas:** Grupo · Plan · Mensajes · Llegadas; Inventario, Cambios entre planes y Empezar piloto real pasan al menú «Ajustes».
- **Confirmaciones en una Hoja con asa** (diálogo) en lugar de los dos toques en el botón.
- **Mensajes** con aspecto de burbuja de WhatsApp (Sync P7c).
- Sin cambios de backend (sigue la 2.3.0) ni de las páginas de participantes.

### [2.1.0] · 2026-10-24 · Semana de pruebas desde cero (Sync P7c)
- **E1.5 · WhatsApp automatizado reemplaza a la web app.** Usa el valor interno `E2`. Las dos condiciones corren en WhatsApp: se quitan la votación en página, el recordatorio al organizador de E2 y los textos de web app en consola, inscripción, aceptación, plan, pulso, panel y mapa.
- **Consola · Mago in / mago off:** barra superior con quién opera, sesión abierta y minutos. Al cerrar, los minutos se suman al plan. El formulario de minutos por bloque pasa a «Registro manual» plegado.
- **Consola:** dos planes por grupo («Plan 1», «Plan 2», «+ Crear plan 2»); guía «Cómo funciona» para E1 y E1.5; en E1.5 se pueden registrar votos y estados a mano si el motor falla; contingencias «Pasar al mago» (E1.5) y «Pasar a la web» (las dos). Cambios I4 «entre planes», opcionales.
- **Panel rediseñado:** arriba, E1 frente a E1.5 con las métricas validadas con Néstor (SEQ por momento y SUS, cada una con su n) y tres de contexto (llegaron / invitadas, minutos humanos por plan, Nivel 2). SEQ y SUS por plan en cada condición. El resto (embudo, capas, costo, línea base, disposición a pagar, cambios) queda plegado.
- **Inscripción:** se quita «¿Cuántas personas tiene tu parche?»; queda «¿Cuántas personas van a este plan, contándote?». Nueva pregunta de disponibilidad del organizador (días y franjas). Parámetro opcional `origen` en el enlace.
- **Mapa del piloto:** fases nuevas (preparación, ensayo 25/10, empezar desde cero, semana de pruebas con carriles E1 y E1.5, lectura y cierre).
- Requiere el backend 2.3.0. Con uno anterior, la consola avisa que mago in / mago off no está disponible y el panel avisa que no llegan SEQ ni SUS.

### [2.0.8] · 2026-10-14 · Usabilidad SEQ + SUS (sugerencia de Néstor, fuera de I4)
- Pulso (`retro.html`): bloque nuevo «¿Qué tan fácil fue usar Sintonía?» con una **SEQ 1–7 por momento** (activación, interacción y, desde la ronda 2, continuidad) y el **SUS de 10 ítems** (1–5, omitible completo). El pulso pasa a ~4 minutos.
- Pulso: si la persona ya respondió el pulso de ese plan (W1) y falta la usabilidad, el mismo enlace abre solo ese bloque («Nos falta una parte»). Con un backend anterior a la 2.2.6 el bloque no aparece y el pulso sigue como antes.
- Consola: en «Enlaces personales al pulso», estado «pulso ✓ / usabilidad ✓ / pendiente» y botón **«Enviar complemento»** con un texto único para E1 y E2. Pestaña de reinicio: etiqueta de la hoja `usabilidad`. `/retro` dice 4 minutos.
- Panel: tabla de usabilidad por condición, con SEQ por momento, SUS y días desde el encuentro, separada por ronda y por toma (con el pulso o diferida).
- `S.scale` acepta un máximo (1–7 para la SEQ); dos mensajes de error nuevos.
- Aviso de privacidad: aclaración del punto 2 (preguntas de facilidad de uso, escala 1–7). Misma versión `v1-2026-10`.
- **No es el cambio W1 → W2 (I4):** aplica igual a las dos condiciones y no sube la versión de los grupos.
- Requiere el backend 2.2.6.

### [2.0.7] · 2026-10-06 · Recomendaciones de la prueba de punta a punta (6/10)
- Consola, curaduría: al cerrar se confirma la **salida sugerida** (prellenada desde la opción ganadora) para que no contradiga la hora del encuentro (R2). En un plan cerrado, **«Corregir hora del encuentro»** cambia la hora y la salida sin tocar el cierre ni la opción elegida (R1, pendiente desde el 5/10).
- Consola, curaduría: «+ Crear plan» solo aparece si el grupo no tiene un plan en curso (R7).
- Consola, eventos y minutos: muestra los minutos y bloques registrados en el plan (R5, pendiente desde el 4/10). Los mensajes marcados como «✓ Hecho» salen de la hoja, así que José y Katherine ven lo mismo en cualquier computador (R6).
- Consola: las confirmaciones pasan a **dos toques dentro de la página** (cerrar reclutamiento, revocar, publicar, cambio de canal, caído, cambio W1 → W2). `confirm()` y `prompt()` se cerraban solos en navegadores integrados (R8, pendiente desde el 4/10). Revocar ya no pide escribir REVOCAR.
- Consola: pestañas en dos filas, operación (1–4) arriba y configuración abajo (R12).
- Plan: **«Retirarme del piloto»** en dos pasos al final de la página de cada persona (R3, Ley 1581 · I9). Con el plan cerrado, **«Agrégalo a tu calendario»** (Google y .ics, aviso 2 h antes) (R13).
- Inscripción: «Ya contamos contigo: faltan las otras N personas» y, en E1, «Ver quién ya aceptó» (R11). El botón de consentimiento pasa a «✓ Acepto las 4 autorizaciones», para no confundirlo con el «Sí a todo» de la votación (R10).
- Todos los códigos de error del backend tienen mensaje en lenguaje claro (R9).
- Requiere el backend 2.2.5 para R1, R5, R6 y R7; con la 2.2.4 la consola funciona y lo avisa donde falte.

### [2.0.6] · 2026-10-06 · Empezar el piloto real y mapa para investigadores
- Consola: pestaña nueva **«⟲ Empezar piloto real»**. Muestra cuántos registros hay en cada pestaña de la hoja, qué se borra y qué se conserva (tokens, inventario y bitácora; opcionalmente cambios W1 → W2). Pide escribir «EMPEZAR PILOTO», hace un respaldo sin contactos, borra los ensayos y deja la consola en modo Piloto. Lista los reinicios anteriores con su respaldo. Requiere el backend 2.2.4.
- Página nueva `piloto/investigadores.html` («Mapa del piloto»): todas las vistas front (participantes) y back (equipo, backend, hoja) en tarjetas, ordenadas por fase de ejecución (preparación → ensayo → empezar piloto → W1 con carriles E1/E2 → entre rondas → W2 → cierre). Filtros por tipo de vista y por experimento; marca la fase actual. Fuera de buscadores y sin enlace desde el portal.
- Consola: `mago.html#reinicio`, `#planes`, `#cambios`, etc. abren directamente esa pestaña. Botón «Mapa» en la consola y en el panel.
- Aviso de privacidad: queda el correo de consultas y reclamos (jbolanos.dmi@gmail.com).

### [2.0.5] · 2026-10-06 · Experimentos identificados de punta a punta
- Consola: arriba se elige **qué experimento se está operando** (E1 · WhatsApp + mago o E2 · Web app) y el modo (piloto o prueba). Grupos, planes, mensajes y eventos se filtran por esa elección, con color propio para cada experimento.
- Consola: guía plegable «Cómo funciona E1/E2» con qué se prueba, qué hace el grupo, qué hace el mago, qué se mide, los pasos en orden (con enlace a cada pestaña) y el enlace de inscripción del experimento.
- Consola: los planes se nombran por ronda y fin de semana (Ronda 1 · W1 · 10–11/10; Ronda 2 · W2 · 17–18/10).
- Consola, eventos: el estado de cada persona se cambia con un menú (E1); en E2 solo se ve, porque lo marca la página. Los mensajes del mago al grupo quedan como «✓ Hecho a las hh:mm» al marcarlos (la hora se guarda en el navegador; el evento, en la hoja).
- Consola, mensajes: en E2 se explica que el mago no escribe al grupo y solo queda el recordatorio al organizador. En E2 tampoco se ofrece enviar el pulso por WhatsApp.
- Consola, cambios W1 → W2: una tarjeta por experimento con su estado, un ejemplo y la explicación de la regla I4.
- Inscripción: la etiqueta dice el canal desde el primer momento («Piloto · Cali · por WhatsApp» o «· en la web»).
- Votación: «¿Cuál les suena?» y un botón destacado «Sí a todo» al inicio (me sirve cualquiera). Se guarda como opción -1: cuenta como voto y no elige opción; funciona con el backend 2.2.3 sin cambios. En E1, la consola registra «TODAS» como «Sí a todo» y los mensajes lo explican.
- Sin cambios de backend: sigue con la implementación 2.2.3.

### [2.0.4] · 2026-10-06 · QA de la sesión P6 b (5/10)
- Inscripción: las dos preguntas de personas se distinguen («¿Cuántas personas tiene tu parche?» y «¿Cuántas van a este plan, contándote?») y una frase confirma la diferencia antes de seguir.
- Consola, grupos: «Abrir chat con mensaje» deja escrito el primer mensaje de Sintonía según el estado del grupo y el rol de la persona (solo E1; en E2 el mago no escribe a los miembros y la pestaña de mensajes lo recuerda). En E1, con el grupo activo, una tarjeta explica que el grupo de WhatsApp se crea a mano y copia nombres y números.
- Consola: recarga automática cada 60 s en la pestaña de grupos (sin borrar lo que se esté escribiendo) y hora de la última actualización.
- Consola, planes: se muestran las preferencias que el parche escribió al inscribirse (Gemini ya las recibe) y el campo de Gemini pide solo lo de este plan. Al cerrar un plan, botón para crear la ronda siguiente en el mismo grupo de WhatsApp.
- Consola, mensajes: selector «Para» (todo el grupo o una persona) con «Abrir chat con …» para mensajes individuales; mensajes nuevos de checkpoint por persona (/no_llega), hora de salida, «ya llegaron todos» y «¿ya en casa?»; orden según el momento del plan.
- Consola, mensajes: «Ajustar con Gemini» dentro de cada mensaje, enviando su objetivo y su texto base. Corrige que el checkpoint devolviera el texto de activación. El texto generado queda en una caja editable que crece con el contenido (antes se salía de la caja).
- Consola, eventos: tabla por persona con el estado en color (sin respuesta, se apuntó, no puede, llegó, en casa); los mensajes del mago al grupo van en una tarjeta aparte; se aclara que los botones registran y no envían.
- Consola, minutos: etiquetas claras para el rol de quien trabajó y la causa.
- Sin cambios de backend: sigue con la implementación 2.2.3.

### [2.0.3] · 2026-10-05
- Validado en vivo en modo prueba (5/10): invitación del organizador, número repetido rechazado, «Ya aceptaste», grupo completo, etiqueta «Modo prueba», pulso bloqueado antes del encuentro y abierto después, «Volver a mi plan» y mensaje de revocado.
- El frontend apunta a la implementación del backend 2.2.3 (`…OSae_U9Mf/exec`). La 2.0.2 seguía llamando a la implementación anterior (`…iiszymTNC`, código 2.2.2), así que los bloqueos de duplicados y la invitación del organizador no estaban activos.

### [2.0.2] · 2026-10-05 · revisión de flujos de navegación
- Una persona = un consentimiento: si el celular ya aceptó la invitación, se muestra «Ya aceptaste» con su enlace; el backend rechaza un número repetido en el grupo (requiere backend 2.2.3).
- `unirse.html` consulta el estado de la invitación antes del formulario: grupo cerrado, completo o desestimado, y etiqueta «Modo prueba».
- El logo y «Inicio» llevan al plan de la persona (o al portal); ya no abren la inscripción sin condición. `index.html` sin `?exp=E1|E2` no inscribe a nadie.
- El aviso de privacidad ofrece «Volver» a la página anterior, sin perder el formulario ni la condición.
- El pulso se abre desde la hora de encuentro (antes se podía responder antes de salir).
- Mientras el grupo recluta, el organizador ve su enlace de invitación (copiar / WhatsApp) y cuántos aceptaron, en E1 y E2.
- Teléfono compartido: un `?pid=` distinto reemplaza toda la identidad guardada; el rol sale del backend.
- «Volver a mi plan» después del pulso; mensaje propio para quien se retiró; enlaces Consola ↔ Panel.
- Probado con el backend 2.2.3 simulado: 13 casos de navegación y regresión de inscripción E1.

### [2.0.1] · 2026-10-04
- Validado con una prueba de punta a punta en `modo=prueba` contra el backend real (4/10): inscripción, consentimiento, propuesta de Gemini, votación, cierre, llegada, retro, panel y revocación.
- El frontend apunta a la implementación nueva del backend 2.2.2 (`…iiszymTNC/exec`). La implementación anterior (`…CLY-7cf/exec`) seguía con el código 2.2.1.

### [2.0.0] · 2026-10-04 · «M2»
- Un solo frontend para E1 (WhatsApp + mago) y E2 (web app).
- Consola del mago: ronda de llamadas del inventario post-sismo con teléfonos, contingencia de cambio de canal (E1 → E2), aviso a las 2 h si faltan votos, mensajes con `/humano` y el nombre de quien atiende.
- E1 con cambio de canal puede votar en la web. Costo 0 se muestra como «gratis».
- Versión visible en el pie de página (`FRONTEND_VERSION`).
- Publicado primero como `/M2-Claude/`; desde la reestructura vive en `/piloto/`.

### [1.0.0] · 2026-10-04 · «M1»
- Primer frontend completo de Claude para E1 y E2 (7 páginas + assets compartidos), con backend 2.2.1.
- Archivado en `archivo/piloto-m1-claude/`. Tag `piloto/v1.0.0`.

## Backend (`backend/Codigo_Piloto.gs`)

Desde la 2.3.3, el detalle de cada versión está en la sección «Repositorio» (arriba). Resumen por versión:

### [2.11.0] · 2026-11-29 · Motor de E1.5: view=motor, crear_plan y miembros_relay
- `view=motor` (sin nombres ni números), `crear_plan` y `cerrar_reclutamiento` para el motor (solo E1.5; el motor nunca excluye), `view=miembros_relay` con `RELAY_KEY` y eventos `grupo_creado`, `invitacion_enviada` y `recordatorio_org`. QA 147 de 147.
- Construido el 28/11 en la rama `claude/backend-motor-2.11`; desplegado por José el 29/11 con `RELAY_KEY` y `probarMontaje()`; fusionado a `main` (tag `backend/v2.11.0`). Pendiente 37.

### [2.10.0] · 2026-11-24 · Disposición a pagar para todo el parche · aprobado por Néstor
`wtp` con `plan_id`, `rol`, `suscripcion`, `quien_paga` y `parches` (correr `probarMontaje`); una fila por persona y plan; sin precios si responde No; `retro.valor_final` queda vacío; panel con `wtp_parche` por rol. La cabecera del archivo se acortó: el historial vive aquí. QA: 131 de 131.
### [2.9.3] · 2026-11-24 · Reintentos sin duplicados (`req_id`) · desplegado el 24/11
QA: 114 de 114.
### [2.9.2] · 2026-11-23 · Términos sensibles afinados; `AVISO_VERSION` v2-2026-11
### [2.9.1] · 2026-11-23 · Disponibilidad de cada persona en `linea_base`; fechas en `?view=invitacion`
### [2.9.0] · 2026-11-22 · `?view=cupo` y lista de espera para la landing del QR
### [2.8.1] · 2026-11-22 · Datos sensibles fuera de la hoja, marca de la encuesta del mago, títulos en palabra completa · **desplegado el 22/11**
Tag `backend/v2.8.1` por crear. QA: 95 de 95.
### [2.8.0] · 2026-11-22 · Aviso por cada aceptación, hora de aceptación y fechas para Gemini · desplegado el 22/11
Tag `backend/v2.8.0` por crear. QA: 90 de 90.
### [2.7.4] · 2026-11-22 · Gemini se presenta como «el +1 de confianza» · desplegado el 22/11
Tag `backend/v2.7.4` por crear.
### [2.7.3] · 2026-11-15 · Gemini pone primero la indicación del mago y usa español neutro · desplegado el 15/11
Tag `backend/v2.7.3` por crear. QA: 85 de 85.
### [2.7.2] · 2026-11-15 · «Empezar piloto real» conserva `operacion` y `sesiones` · desplegado el 15/11
Tag `backend/v2.7.2` (creado el 15/11). QA: 85 de 85. Incluye 2.7.0 y 2.7.1.
### [2.7.1] · 2026-11-15 · `reabrir_opciones` en `MOTOR_ACCIONES` (solo planes de E1.5)
### [2.7.0] · 2026-11-15 · Hojas `pulso_mago` y `medicion_consola`; panel «La consola del mago»
### [2.5.0] · 2026-11-14 · Revisión de ubicaciones en `probarMontaje`; `?view=mago&inv=0`
### [2.4.0] · 2026-11-14 · Hoja `decisiones`, `reabrir_opciones`, Gemini con 3 opciones, eventos nuevos, correos al equipo, modo prueba sin reloj
### [2.3.6] · 2026-11-14 · Propuestas más rápidas
### [2.3.5] · 2026-11-14 · Inventario verificado
### [2.3.4] · 2026-11-14 · Velocidad y línea base
### [2.3.3] · 2026-11-14 · Ajustes del test drive

### [2.3.2] · 2026-10-24 · Feedback del QA
- Eventos nuevos `msg_ingreso`, `msg_opciones`, `msg_confirmado` y `msg_retro` (solo equipo): los mensajes marcados como enviados.
- Sesiones de mago abiertas más de 4 h: se cierran solas sin minutos (`cerrada_auto`) y `?view=mago` las lista en `sesiones_por_revisar`. Un registro manual con `sesion_id` las completa (`cerrada_a_mano`).
- QA: 67 de 67 (`node backend/qa/qa_backend.js`).

### [2.3.1] · 2026-10-24 · QA
- `rows_` ignora filas completamente vacías: después de «Empezar piloto real» la fila 2 vacía aparecía como un grupo y un plan fantasma en `?view=mago`.
- QA de punta a punta con una hoja simulada: 63 de 63 comprobaciones (E1 y E1.5, dos planes por grupo, mago in / off, MOTOR_KEY, resolver, SEQ/SUS, panel y limpieza).

### [2.3.0] · 2026-10-24 · Semana de pruebas desde cero (Sync P7c)
- Hoja nueva `sesiones` y acción `sesion_mago` (`in` / `off`, solo equipo): al cerrar, guarda minutos y suma una fila en `operacion` con causa `sesion`. Abrir una sesión cierra la anterior del mismo mago. `?view=mago` devuelve `sesiones_abiertas`.
- `MOTOR_KEY` (propiedad): el motor de E1.5 puede llamar `evento`, `operacion` (actor `motor`), `proponer_ia`, `publicar_plan`, `cerrar_plan` y `redactar_ia`. `?view=resolver` devuelve solo el `pid` y el `rol` de un número en un grupo activo. `probarMontaje` revisa que `MOTOR_KEY` exista y no sea igual a `ADMIN_KEY`.
- `linea_base_grupo` + `disponibilidad` y `origen` (columnas al final). `tamano_grupo` pasa a opcional (si falta, vale `n_invitados`).
- `marcar_failover` acepta `hacia = web | mago`. Actor nuevo `motor`; causa nueva `sesion`.
- `probarMontaje` acepta columnas extra al final de una hoja (p. ej. el inventario ampliado a 33 columnas): avisa con ℹ️ en lugar de ❌.
- Nota de versiones: 2.3.0 (y el frontend 2.1.0) eran los números del borrador «E2 autónoma» (`docs/guias/e2-autonoma-backend-y-firebase.md`), que nunca se publicó y queda superado porque la web app sale del experimento.

### [2.2.6] · 2026-10-14 · Usabilidad SEQ + SUS
- Hoja nueva `usabilidad` (`probarMontaje` la crea): `toma` (`con_pulso` | `diferida`), `dias_desde_encuentro`, `seq_activacion`, `seq_interaccion`, `seq_continuidad`, `sus_01`…`sus_10`, `sus_puntaje` (0–100) y `sus_omitido`.
- Acción `usabilidad`: plan cerrado, después del encuentro, una por persona y plan, independiente de la retro (permite el complemento diferido de W1). La continuidad solo se guarda desde la ronda 2.
- `?view=plan` devuelve `yo.usabilidad`; `?view=mago`, `retro_pids` y `usabilidad_pids` por plan; `?view=panel`, `usabilidad` por condición (total, por ronda y por toma).
- `revocar` también borra la usabilidad de la persona.

### [2.2.5] · 2026-10-06 · Recomendaciones de la prueba de punta a punta
- `cerrar_plan` rechaza planes ya cerrados o caídos (`plan_ya_cerrado`): antes pisaba `t_cerrado` (horas a cierre) y la opción elegida. Acepta `hora_salida` y la guarda en la opción ganadora.
- Acción nueva `corregir_plan` (equipo): hora del encuentro y salida de un plan cerrado; la hora anterior queda en `nota`.
- `evento`: los participantes solo registran `me_apunto`, `no_puedo`, `checkpoint_llegada`, `llego_casa` y `salir`; el resto exige la clave del equipo.
- `crear_plan`: un plan a la vez por grupo (`plan_en_curso`).
- `?view=mago`: cada plan trae `minutos`, `bloques` y `mensajes` (eventos del mago marcados).
- Probado con 28 casos de punta a punta (E1, E2, prueba, retiro y reinicio), los 24 del reinicio y los 58 del motor 2.3.0 (que ya incluye estos arreglos).

### [2.2.4] · 2026-10-06 · Empezar el piloto real
- Acción `limpiar_registros` (solo equipo, con la frase «EMPEZAR PILOTO»): borra los registros de los ensayos y conserva `tokens`, `inventario` y `bitacora` (opcional: `cambios`).
- Antes de borrar copia las pestañas con datos a una hoja de respaldo nueva en el Drive del dueño del script, sin `contactos` (minimización).
- Pestaña nueva `bitacora` (ts, accion, detalle, respaldo_url, registrado_por). Se crea sola.
- `?view=mago` devuelve los conteos por pestaña y los últimos cinco reinicios.
- Sin cambios en las demás acciones. Desplegar como Nueva versión (la URL /exec no cambia).

### [2.2.3] · 2026-10-05
- Desplegado el 5/10 como implementación nueva: `https://script.google.com/macros/s/AKfycbwbh_qzXHXpeY5Z3LiTsoH855lDFE3Ezd45PFQqyKRjEFQaRkydhHFto_-OSae_U9Mf/exec`. Las implementaciones `…iiszymTNC` (2.2.2) y `…CLY-7cf` (2.2.1) deben archivarse.
- `registrar`: un WhatsApp ya activo en el grupo no puede aceptar otra vez (`ya_registrado`). Cubre al organizador que abre su propia invitación.
- `?view=invitacion&inv=` (pública): estado, modo y si está completo; sin nombres, conteos ni condición E1/E2.
- `?view=plan`: al organizador que recluta le devuelve su código de invitación y cuántos aceptaron; incluye `modo`; error `revocado` para quien se retiró.
- `retro`: solo para planes cerrados y desde la hora de encuentro (`plan_no_cerrado`, `retro_antes_del_plan`).
- Probado en node con 17 casos (duplicados, invitación, vistas, pulso antes y después, revocación).

### [2.2.2] · 2026-10-04
- Desplegado el 4/10 como implementación nueva: `https://script.google.com/macros/s/AKfycbzC3UOOzBYgeAhOZRm1Gl1l2QYPnlvsV5HbbU-3P2h7LcW0GHmLW9LTfR2iiszymTNC/exec`. Desde aquí, cada versión se publica como «Nueva versión» de esta misma implementación.
- `inventario.telefono_para_llamar` (columna 14); la consola ve los lugares por confirmar.
- `marcar_failover`: un plan que cambia de canal queda marcado y el panel lo saca de la comparación E1/E2. Evento `cambio_canal`.

### [2.2.1] · 2026-10-04
- `participantes.consent_metodo` (`boton_todo` o `individual`).
- `?view=plan` sin `plan_id` devuelve el plan más reciente del grupo y el estado de la persona.
- `probarMontaje()` revisa y repara encabezados.

### [2.2.0] · 2026-10-04
- Métricas de los tableros 06 y 11.2: satisfacción 1–5 (least misery), hora de encuentro y llegadas a tiempo (`TOLERANCIA_MIN`), causa estructurada de un plan caído, «¿qué le agregarías?».
- Arreglos: «no puedo» descuenta un «me apunto»; si revoca el organizador se borra la línea base del grupo; preferencias sin correos ni números largos.
- No se guardó copia aparte de esta versión: sus cambios están incluidos en 2.2.1.

### [2.1.0] · 2026-10-03
- Ajustes I1–I9 del control de compromisos P6 (línea base por grupo, denominador n_invitados, minutos humanos, change log, WTP solo del organizador, IA solo desde el inventario, modo prueba excluido, sin flujo individual, grupo con consentimiento incompleto desestimado).

## Datos (`datos/Inventario_Planes_Cali.csv`)

### v3 · 2026-10-04
- Estados alineados con la hoja tras la ronda de llamadas post-sismo: 17 lugares activos (INV-02, 03, 05, 07, 08, 10, 11, 12, 16, 17, 19, 20, 23, 24, 25, 26, 27) y 10 por confirmar.
- La hoja `inventario` del piloto es la fuente de verdad: los nombres y horarios que se corrigieron allí no se copiaron a este archivo, que queda como referencia.

### v2 · 2026-10-04
- 27 lugares, columna `telefono_para_llamar`. Solo INV-11 (Ciclovida) está activo; el resto queda `por_confirmar` tras el sismo del 10/8.
- Los teléfonos marcados «(sin verificar · lista Gemini)» no coinciden con fuentes públicas: confirmar antes de llamar.

### v1 · 2026-10-03
- Primer inventario verificado (22 lugares).

## Archivo

- `p4/final` → último commit del Periodo 4 antes del pivote (H1–H4, panel de investigadores).
- `archivo/gemini-m1`, `archivo/gemini-m2` → versiones de Gemini, solo referencia.
