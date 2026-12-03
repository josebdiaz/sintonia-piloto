# Prueba de punta a punta del motor E1.5 · guía (27/11/2026)

> Recorrido completo de un plan en el grupo del equipo: ingreso → opciones → voto → confirmado → salida → día del plan → en casa → encuesta de cierre. Capas P4 y P5 de [`PLAN-pruebas.md`](PLAN-pruebas.md). Verificación técnica (n = 0), nunca con personas reales.

## 0. En corto: hoy no se puede correr

Hoy solo funciona la **entrada**: `E15-00` registra lo que llega, pero no le contesta al grupo ni le escribe al backend. Para correr el recorrido completo faltan piezas en tres niveles:

| Nivel | Qué cubre | Qué falta | Cuándo |
|---|---|---|---|
| **Ruta A · con plantillas** | Pasos 1–6 con los textos de E1, sin agentes. Prueba el cableado: disparadores, backend, envío, relojes, duplicados | §1, salvo los agentes | Se puede preparar ya |
| **Ruta B · con agentes** | Lo mismo, con `SW · Redactar` delante del envío | Ruta A + `prueba.P2` (credenciales de los modelos) | Con el pendiente 45, después de que E1 esté en ejecución |
| **Continuidad** | Pasos 7–8 (día del plan, en casa, encuesta de cierre) | `view=motor` en el backend (`n8n.N27`) | Después del congelamiento |

**Recomendación:** primero `prueba.P1` (entrada, [`PRUEBA-P1.md`](PRUEBA-P1.md)), luego la Ruta A y la Ruta B cuando el pendiente 45 se retome. Así, si algo falla en B, ya se sabe que el cableado funciona y el problema está en los agentes.

## 0.1 Ensayo de voz (28/11, sin backend)

Mientras la Ruta A no está, el flujo «Ensayo · voz E1.5» (en n8n, manual, inactivo) recorre un plan ficticio en el grupo del equipo: aviso de inicio, `/ingreso` de E1.5, `/opciones`, las tres opciones, `/recordatorio`, `/confirmado`, `/hoy`, `/salida`, `/todos`, `/retro` y un aviso de cierre con cuántos mensajes escribió el Redactor. Cada mensaje pasa por `SW · Redactar` y `SW · Enviar`, con unos 20 s de espera. Guion: `qa/ensayo-voz.json`, generado con `node n8n/motor/ensayo-voz.js` desde las plantillas de la consola 2.16.0. No toca el backend ni lee lo que escribe el grupo. Sirve para ver la voz del motor en WhatsApp; no prueba el cableado. Autorizado por José el 28/11, solo en el grupo del equipo. n = 0.

**Primera corrida (28/11, 9:20 a. m., n = 0):** 13 de 13 mensajes enviados, sin duplicados ni escalamientos. 6 de 11 los escribió el Redactor (`/recordatorio`, `/confirmado` en un mensaje, `/hoy`, `/salida`, `/todos`, `/retro`); 5 salieron con la plantilla: `/ingreso` por tiempo (32 s) y `/opciones` y las tres opciones porque el Revisor marcó `dato_inventado` (lectura: el «por qué» de cada opción y «se los mando uno por uno» están en la plantilla de E1 pero no en el bloque, y el Revisor no ve la plantilla; contrato §7). Latencia de 10 a 32 s por mensaje. El Redactor casi copia la plantilla; en `/salida` agregó «Parche, nos vemos pronto:» con mayúscula después de los dos puntos y el Revisor lo aprobó.

## 0.2 Disparadores (28/11, n = 0)

| Prueba | Cómo | Resultado |
|---|---|---|
| Flujo de errores (pendiente 39) | «SW · Errores del motor» (Error Trigger → resumen sin datos → `SW · Avisar revisor`). Se probó con «Prueba · flujo de errores», un webhook que falla a propósito (apagado después) | ✓ El aviso llegó al grupo del equipo con flujo, nodo y error. En esta versión de n8n el flujo de errores tiene que estar **publicado** para dispararse. Conectado como `errorWorkflow` en `SW · Redactar`, `SW · Enviar` y W1–W5; faltan E15-00 y W0 |
| Reloj de W2 con datos fijados | «Prueba · reloj W2»: copia de W2 cada minuto sobre la tabla `e15_planes_prueba`, con la respuesta del backend fijada para tres planes ficticios (A: faltan votos · B: votaron todos · C: caído). Apagada después | ✓ Dispara cada minuto; A → un solo `/recordatorio` y no se repite; B → se marca sin enviar (`n8n.N15`); C → `caido`. Antes de la corrección el envío fallaba y se reintentaba cada minuto |
| Corrección encontrada | `SW · Enviar` y `SW · Avisar revisor` caían a `INSTANCIA` y a un host de ejemplo cuando el flujo que llama no pasa la conexión de Evolution (W1–W5 y los avisos de `SW · Enviar` no la pasan) | Corregido y publicado el 28/11: el valor por defecto es la instancia de prueba. Antes del piloto real cambia con el número dedicado (pendiente 39) |
| Efecto lateral | Al enviar, `SW · Enviar` registró el evento `recordatorio` del plan ficticio `PRUEBA-W2-A` en el backend (lo aceptó) | Hay una fila de prueba en los eventos del backend: marcarla o filtrarla (no hay plan con ese id). La próxima prueba de relojes va sin `evento_msg` |
| Entrada en el grupo del equipo | Desde anoche no entró ninguna fila. Evolution conectado y con el webhook bien puesto; E15-00 activo. Causas: lo que se manda desde el teléfono donde está el número de prueba llega como enviado por ese número y E15-00 lo ignora (correcto), y editar la descripción del grupo no manda evento | Se creó un grupo nuevo con `g_0a1b2c3d4e` en la descripción y se habilitó en E15-00 (decisión de José, 28/11); los avisos de prueba y el ensayo de voz van a ese grupo. E15-00 ya tiene el flujo de errores. Las pruebas de entrada las escribe Kathe desde su teléfono (`docs/prueba-entrada.html`) |
| Bienvenida al sacar a alguien | Se sacó a una persona del grupo del equipo y salió la bienvenida. Causa: E15-00 trataba cualquier evento de participantes (sacar, promover, agregar a otra persona) como «el número entró»; el grupo no tenía fila en `e15_grupos`, así que pasó el filtro de una sola vez | Corregido en el repo (`entrada.js` v0.4, 49 casos ✓, con la forma real de Evolution 2.3.8: el número viene en `participantsData`): solo dispara si `action` es `add` y entre quienes entran está el número de la instancia (`sender`); lo demás se registra en `e15_entrada` sin eco. Publicado en n8n el 28/11 (versión `6a724551`; el código coincide con el repo por sha-256). Verificado con WhatsApp real a las 10:30: sacar y volver a agregar a la misma persona quedó como `remove` y `add_otro`, sin bienvenida ni eco (verificación técnica, n = 1). Falta ver que la bienvenida sí sale cuando entra el número de Sintonía (primer grupo nuevo). El grupo ya quedó con fila en `e15_grupos`: no habrá otra bienvenida ahí salvo que se borre |
| Encuesta nativa del motor (aprobada por Néstor, 28/11) | «Prueba · encuesta nativa» (manual) → `SW · Enviar` con `encuesta` = 3 opciones, varias respuestas, al grupo del equipo. Kathe votó A, luego A y B, luego B y luego quitó todo | ✓ La encuesta salió y quedó en `e15_encuestas` con sus 3 huellas. 4 filas `voto_encuesta` en `e15_entrada`, en orden y descifradas (Evolution 2.3.8 ya descifra: webhook con `MESSAGES_UPDATE` y el mensaje original guardado). Con `entrada.js` v0.5 cada fila trae la selección de quien vota, su seudónimo y el conteo total (n = 1) |
| Encuesta creada por alguien del grupo (paso 14 de `prueba.P1`) | Kathe creó una encuesta y votó | ✗ Ninguna fila (ni la encuesta ni los votos). No afecta las encuestas del motor; por revisar si Evolution no reenvía `pollCreationMessage` de otros. v0.5 ya la registraría sin escalar. **Lectura del código de Evolution 2.3.8 (28/11, n = 0):** una encuesta de otra persona sí pasa por `messages.upsert` → base de datos → webhook, y `entrada.js` la reconoce (`pollCreationMessageV3`). Que no llegue nada, ni la encuesta ni los votos, apunta a que Evolution la descartó antes del webhook: (1) un mensaje que no pudo descifrar (`messageStubParameters`, se registra como «Message ignored») o (2) un error dentro del ciclo, que corta el webhook de ese lote. Los votos dependen de la encuesta guardada, así que caen con ella. **Para cerrarlo:** en los registros del contenedor en Hostinger, buscar «Message ignored» o un error a la hora del paso 14; o pedir a Evolution `chat/findMessages` del grupo con `messageType` `pollCreationMessageV3`. No bloquea al motor: sus encuestas y votos sí llegan. **Explicado (José, 28/11, noche):** Kathe dejó la encuesta sin votos al final, así que no hubo voto que anotar; no se revisan los registros. La creación de una encuesta ajena se registra desde `entrada.js` v0.5 y se verá en la próxima prueba |
| Bienvenida al entrar Kathe (10:14 a. m.) | Fila `grupo / participantes / add` en `e15_entrada` y `t_bienvenida` en `e15_grupos` | Fue antes de publicar `entrada.js` v0.4; después, toda entrada de otra persona queda como `add_otro`. Una bienvenida por grupo (`e15_grupos`) |
| Texto de W2 | Sigue el de antes de la consola 2.16.0 («⏳ Para cerrar los detalles con tiempo nos faltan N votos…») | Pendiente `n8n.N17` |

## 1. Lo que hay que tener antes (Ruta A)

| # | Qué | Quién | Estado (27/11) |
|---|---|---|---|
| 1.1 | `prueba.P1` pasó | José y Claude | Lista para correr |
| 1.2 | `E15-00` conectado al backend: un evento llama `evento`, con `req_id` (`n8n.N20`). Los votos **no** van a `votar`: como en E1, el backend recibe solo la decisión de la ronda en `cerrar_plan` (W3, con los conteos de `e15_entrada`); `votar` además pide el `pid` y no está en `MOTOR_ACCIONES` (revisión del 28/11) | Claude | Construido el 28/11 (E15-00 v0.6, `motor/evento-backend.js`, 15 casos ✓, n = 0), apagado con `backend_eventos = false`. Va sin `pid` (`relay.D1`). Por correr: §6 |
| 1.3 | W0, W1 y W3 con los textos de la consola 2.16.0 (`n8n.N2`, `n8n.N17`, `n8n.N14`), sin corchetes (`n8n.N3`) y con `req_id` (`n8n.N20`) | Claude | W1 v2 en el repo (28/11, `motor/opciones.js`, 39 casos ✓, revisor sin bloqueos): secuencia de la consola con encuesta nativa y `/dia`, `publicar_plan` antes de enviar (`n8n.B5`) y Redactor opcional; guardado en n8n, inactivo. **Falta** W3 y probar W1 en el grupo del equipo (necesita un plan de prueba en la consola, 1.8) |
| 1.4 | `SW · Enviar` v2 con la credencial de Evolution enlazada, reintentos y freno de corchetes | Claude; José enlaza la credencial | **Falta** |
| 1.5 | W2 con relojes cortos para el grupo en modo prueba (`n8n.N23`): 2 min en vez de 2 h | Claude | **Falta** |
| 1.6 | La bienvenida de E1.5 elegida (pendiente 46) | Equipo | **Falta** |
| 1.7 | Verificador independiente sobre W0, W1, W3 y `SW · Enviar` sin bloqueos (§7.3 de `PLAN-construccion.md`) | Otra sesión de Claude | Hecho el 3/12: sin bloqueos, 4 importantes y 7 menores (`qa/verificador-2026-12-03.md`); 2 arreglados, 2 en el pendiente 69 |
| 1.8 | Grupo del equipo creado en la consola con `index.html?exp=E2&modo=prueba`, y los miembros (solo el equipo) inscritos y con el aviso aceptado | Equipo | Por hacer |
| 1.9 | Grupo de WhatsApp del equipo con el número de Sintonía, creado por una persona, como en E1 (`n8n.N16`) | José | ✓ (es el de `prueba.P1`) |

Para la Ruta B se suman: credenciales de Anthropic y OpenAI, `SW · Redactar` construido y `prueba.P2` aprobada.

## 2. El recorrido, paso a paso

Hay dos tipos de disparador: un **formulario de n8n** que llena una persona del equipo (la operación, igual que el mago en E1) y un **reloj** que corre solo cada 15 minutos (2 en modo prueba). Lo que escribe el grupo entra siempre por `E15-00`.

| Paso | Quién lo dispara | Cómo | Qué debe pasar en el grupo | Qué revisa Claude |
|---|---|---|---|---|
| **1 · Ingreso** | Evolution, cuando el número entra al grupo | Evento de participantes de Evolution → E15-00 lee el código del grupo en la descripción y llama a W0. Hoy, mientras se construye: formulario «Grupo creado» | La bienvenida de E1.5, una vez | Que salió una sola vez y con el enlace del aviso |
| **2 · Opciones** | El motor, después de la bienvenida | W1 crea el plan, elige las fechas (`SINTONIA.fechasPlan`) y llama `proponer_ia`. **Necesita backend** (§5); mientras tanto: el plan se crea en la consola y el formulario «Plan creado» trae las fechas | `/opciones`, las 3 opciones y la encuesta, en ese orden. El plan pasa a `votando` | Mismo texto que daría la consola 2.16.0; `publicar_plan` antes de que alguien vote (`n8n.B5`); nada con corchetes |
| **3 · Votos** | El grupo | Votar en la encuesta, o escribir «1», «2», «3», «TODAS», «NINGUNA» | Nada (el motor no contesta votos) | Una fila por voto en `e15_entrada` y el voto en la consola. Un voto repetido no duplica |
| **4 · Recordatorio** | Reloj (W2) | Esperar 2 minutos sin que voten todos | `/recordatorio` con «Van X de Y votos» | Que no sale si ya votaron todos (`n8n.N15`) ni dos veces |
| **5 · Confirmado** | El motor, cuando votaron todos o se vence el plazo | W3 cuenta los votos que registra E15-00, decide (empate → `/empate`; ninguna → ronda 2) y llama `cerrar_plan` con la opción, la fecha votada y la hora de la opción | Los tres mensajes de `/confirmado` y el evento del grupo | Plan `cerrado` en la consola con hora y `decision` (`n8n.N1`, `n8n.N21`); mismo título y precio que en las opciones |
| **6 · Salida** | Reloj (W3) | Poner el encuentro a 2 h + 5 min; en modo prueba, la espera se acorta | `/salida` con la hora sugerida | Que no sale antes del plazo para confirmar (`n8n.N13`) |
| **7 · Día del plan** | Reloj (W4) | — | `/hoy`, `/checkpoint` y «Ya estamos todos» | **Bloqueado** por `n8n.N27`: el motor no puede saber quién llegó |
| **8 · En casa y cierre** | Reloj (W5) | — | `/en_casa` y `/retro` con enlace personal | **Bloqueado** por `n8n.N27` |
| **En cualquier paso** | El grupo | Escribir «HUMANO» | Nada del motor; aviso a la persona del equipo | Que el motor no responde ahí y que el aviso llega |

## 3. Cómo se corre (Ruta A)

1. Dile a Claude: «empiezo E2E a las HH:MM». Solo una sesión ejecuta en n8n y manda al grupo.
2. Haz los pasos 1 a 6 en orden. Después de cada uno, espera a que Claude diga «paso N ✓» antes de seguir.
3. En la mitad del paso 3, escribe «HUMANO» una vez.
4. Al terminar, Claude revisa `e15_entrada`, la consola y las ejecuciones de n8n, y deja el resultado en `CHANGELOG.md` con «n = 0».

**Listo cuando** (`prueba.P4`): cada mensaje sale en el momento en que lo daría la consola 2.16.0, con datos idénticos al backend, sin corchetes y sin duplicados, y HUMANO escala sin respuesta del motor. Con la Ruta B, además, cada mensaje tiene su fila en `e15_mensajes`.

## 5. Sin formularios: lo que reemplaza las tareas del equipo (decisión de José, 27/11)

Lo automatizado reemplaza las tareas que hoy hace una persona del equipo en E1.5. Solo quedan en manos de una persona **crear el grupo de WhatsApp** (WhatsApp no deja agregar a quien no es contacto, `n8n.N16`) y **HUMANO y lo sensible**.

| Tarea | Disparador automático | Qué hace falta | ¿Toca el backend? |
|---|---|---|---|
| Bienvenida | Evolution avisa que el número entró a un grupo | Activar el evento de participantes en Evolution; quien crea el grupo pone el código del grupo de la consola en la **descripción** del grupo de WhatsApp (decisión de José, 27/11; es parte de crearlo); tabla `e15_grupos` (JID → `grupo_id`) | No |
| Votos y eventos al backend | Cada mensaje (E15-00) | `e15_grupos` para saber el `grupo_id`; `view=resolver` (número → `pid`, ya permitido al motor) y `votar` / `evento` con `req_id` | No |
| Crear el plan | Después de la bienvenida | `crear_plan` en la lista de acciones del motor (`MOTOR_ACCIONES`, una línea) | **Sí** |
| Fechas con más coincidencias | Al crear el plan | Disponibilidad por persona: `view=motor` (`n8n.N27`) | **Sí** |
| Cerrar la votación | Votaron todos o se venció el plazo (reloj) | Conteos desde E15-00; `cerrar_plan` ya está permitido | No |
| Recordatorio, `/salida`, `/hoy`, llegadas, `/en_casa`, `/retro` | Relojes de E1 (`n8n.N5`) | `view=motor` para llegadas y enlaces personales | Sí, solo `view=motor` |

**Formularios temporales (decisión de José, 27/11: Ruta A solo si se integran al backend después del congelamiento).** Se cumple con una regla de construcción: cada flujo tiene **dos entradas que llegan al mismo nodo «Normalizar entrada»**, el formulario temporal y el disparador automático, y todo lo que sigue es igual. Al abrir el backend se apaga el formulario y no se reescribe nada.

| Flujo | Formulario temporal | Lo reemplaza | Cuándo |
|---|---|---|---|
| W0 | «Grupo creado» | Eventos de grupo de Evolution + código en la descripción + `e15_grupos` | **Hecho el 27/11** (E15-00 v0.3, publicado). Prueba: poner un código `g_` en la descripción del grupo del equipo |
| W1 | «Plan creado» (`plan_id`, `fechas`) | `crear_plan` por el motor + `view=motor` | Después del congelamiento (pendiente 37) |
| W3 | «Cerrar plan» | Cierre por votos o plazo | Ya (no toca el backend) |

**Orden:** primero lo que no toca el backend (bienvenida automática, votos al backend, cierre automático). Los dos cambios de backend (`crear_plan` para el motor y `view=motor`) van juntos en un backend nuevo después del congelamiento; mientras tanto, crear el plan sigue en la consola y es la única tarea que no se automatiza todavía.

## 6. Guion · W1 v2 y eventos al backend en el grupo del equipo (corrido el 29/11, paso 3 de `PARADA-y-RELOJ.md` §5.1; verificación técnica, n = 1)

> Pendiente 48. Grupo del equipo en modo prueba, solo el equipo, con el número de prueba. Antes: s1-c aplicado (`n8n/conector/README.md`) o, si se corre antes, dejarlo anotado como prueba con el conector sin parche. Resultado esperado = lo que haría la consola 2.16.0. Es verificación técnica (n = 1), no resultado del piloto.

**Preparar (José o Kathe, 15 min)**

1. Consola `index.html?exp=E2&modo=prueba`: un plan de prueba para el grupo del equipo (1.8). Anotar `plan_id`, `pid_organizador` y, si hay, las fechas (`AAAA-MM-DD, …`). Solo se usa la consola; no se cambia.
2. n8n, E15-00: antes de importar, **copiar** de Config el JID del grupo y la sal (`sal_votante`). Importar `n8n/E15-00-entrada.json` sobre el mismo flujo (no uno nuevo), volver a pegar JID y sal, enlazar la credencial «Sintonia MOTOR_KEY (body)» en `evento (backend)` y poner `backend_eventos = true`. Publicar.

**Correr**

| # | Paso | Se espera | ✓ / ✗ |
|---|---|---|---|
| W1.1 | Abrir el formulario «Plan creado» de W1 (URL de prueba) con `plan_id`, `pid_organizador`, `grupo_wa` y `fechas` | En el grupo, en orden: `/opciones`, `/opcion_1–3`, `/dia` (solo con 2 o más fechas) y la encuesta nativa. Sin corchetes | ✓ 29/11 (2.º intento): 6 mensajes en orden, ≈ 6 s entre uno y otro (`e15_acciones` 6–11). El 1.º falló en «Armar mensajes» (`URL is not defined`) sin enviar nada |
| W1.2 | Consola, vista del mago | El plan pasa a `votando` con las mismas opciones, títulos y precio que salieron en el grupo | [Por confirmar: José, vista del mago] |
| W1.3 | Tablas de n8n | `e15_planes`: el plan en `votando` con `t_publicado`; `e15_mensajes`: una fila por mensaje; `e15_encuestas`: la encuesta | ✓ con cambio: plan en `votando` con `t_publicado`, 2 encuestas (`/dia` y opciones); las filas por mensaje quedan en `e15_acciones`, no en `e15_mensajes` (ya no se escribe) |
| W1.4 | Enviar el formulario otra vez con el mismo `plan_id` | No sale nada al grupo (`n8n.T6`, deduplicación) | ✓ 29/11: 0 filas nuevas |
| W1.5 | Dos personas votan en la encuesta; una cambia su voto | En `e15_entrada`, filas `voto_encuesta` con seudónimo; el cambio reemplaza al anterior. Nada va a `votar` del backend (§1.2) | ✓ parcial (solo Kathe, `n_votantes` = 1): cada cambio es una fila nueva (no reemplaza; el último voto se toma al contar); nada a `votar` |
| EV.1 | Kathe escribe «me apunto» | Hoja `eventos` del backend: fila con el `plan_id`, `tipo = me_apunto`, `pid` vacío y `nota = e15 · seud:…`. Ningún número ni nombre | ✓ 29/11 (hoja `eventos`, José) |
| EV.2 | Kathe escribe «no puedo»; otra persona «llegué» | Dos filas más (`no_puedo`, `checkpoint_llegada`) | ✓ 29/11 (una sola persona) |
| EV.3 | En n8n, volver a ejecutar EV.1 desde su ejecución | No aparece una segunda fila (`req_id` fijo, `n8n.N20`) | No corrido: E15-00 no guarda ejecuciones (`saveDataSuccessExecution = none`, para no guardar textos). Cubierto por el QA del backend (`req_id`) |
| EV.4 | «salir» | No va al backend: avisa a una persona, como hoy | ✓ aviso `salir` (`e15_escalamientos` 82), nada al backend |
| EV.5 | `backend_eventos = false` y «me apunto» | Queda en `e15_entrada` y no llega al backend | ✓ fila 92 en `e15_entrada` y nada en la hoja `eventos` (José) |

**Lo que esta prueba no cubre:** `n_apuntados` del plan **no** cambia con EV.1–EV.2, porque el evento va sin `pid` (`recontar_` solo cuenta eventos con `pid`). Que cuente depende de `relay.D1` / `n8n.N22` (quién resuelve el `pid`): decidirlo antes del grupo real de E1.5, porque el 60 % de llegadas se calcula sobre quienes se apuntaron.

**Al terminar:** dejar `backend_eventos` como lo decida el equipo, anotar ✓/✗ en esta tabla y en `n8n/CHANGELOG.md`, y borrar en la consola el plan de prueba si sobra (es modo prueba: no cuenta).

## 4. Si algo falla

- No repitas el paso enseguida: un reintento a mano puede duplicar mensajes en el grupo.
- Claude dice qué nodo falló y por qué, lo corrige en el repo, pasa las pruebas sin red (`prueba.P0`) y vuelve a importar. Se repite solo ese paso, con un plan nuevo si el anterior quedó a medias.
- Si algo raro sale al grupo, se apaga el flujo que lo mandó y se avisa en el grupo con un mensaje escrito a mano por una persona.
