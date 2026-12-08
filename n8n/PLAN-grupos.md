# Motor E1.5 · crear los grupos de WhatsApp sin una persona (PLAN-grupos v0.2, 28/11/2026)

> **29/11, tarde:** construido en el repo, apagado (relay `salida/grupo.mjs`, filtro v0.4, `SW · Crear grupo`, E15-00 con `grupos_motor`). V1–V4 y las pruebas pasaron a [`PRUEBA-grupos.md`](PRUEBA-grupos.md).
> **Estado (28/11):** diseño con decisiones del equipo (José, 28/11): `grp.G1` = B, `grp.G2` = a, `grp.G3` = a, `grp.G4` = a (§6). n = 0, sin construir: se construye después de V1–V4 (§7) y con el backend nuevo (§5). No toca n8n, la consola ni el backend (congelados). Lo de Evolution que no se ha probado con el número de prueba está marcado **[Por verificar]**.
> Contexto: pendiente 48 y `PRUEBA-E2E.md` §5. Hoy, además de HUMANO, la única tarea de una persona en E1.5 es crear el grupo de WhatsApp: crearlo, agregar el número de Sintonía y pegar el código `g_…` en la descripción.

## 0. En corto

- **Decidido (equipo, José, 28/11): B.** El motor crea el grupo desde el número de Sintonía y **agrega directamente** a todas las personas que aceptaron, con el código `g_…` en la descripción. A quien no se pueda agregar (privacidad «Mis contactos» o número que falla) le llega por chat privado el texto de E1 con el enlace (`invitaTxt`, con su nombre de pila, `grp.G4`). El reclutamiento lo cierra el motor cuando aceptaron todos (`grp.G2`) y el relay lee los números con su propia llave (`grp.G3`).
- **Por qué B (equipo, José, 28/11):** cumple con «Menos vueltas, más plan». Nadie del parche tiene que tocar un enlace para entrar: queda adentro al aceptar.
- **Recomendación original (Claude): A «como E1»** (agregar a quien organiza y mandar el enlace al resto). Se conserva en §3–§4 como divergencia. La consecuencia de B que hay que llevar al análisis: **el momento de entrar al grupo no es comparable con E1** (en E1 cada persona toca el enlace; en B la agregan). Se reporta por grupo cuántas personas quedaron agregadas y cuántas por enlace, y la comparación de activación se lee con esa diferencia (§4.1).
- **Lo que cuesta:** cambios en el backend que entran en el paquete del pendiente 37 (después del congelamiento), una ruta nueva en el relay y el envío a una persona solo como respaldo. Hasta entonces, el grupo lo sigue creando una persona y sus minutos cuentan en «Mago in», igual que en E1.
- **Hallazgo de esta revisión:** hoy hay un segundo paso humano escondido. Cada grupo nuevo tiene que agregarse a mano a `grupos_permitidos` (Config de E15-00) y a `GRUPOS` (`.env` del relay). Con B, esa lista se llena sola y sigue cerrada: solo entran los grupos que creó el motor.
- **Riesgo que sube con B:** el bloqueo del número por reportes (WhatsApp muestra «número desconocido» con la opción de salir y reportar). `grp.V3` pasa a ser la verificación que decide si se sigue con B en el grupo real (§7).

## 1. Cómo se hace hoy

| Paso | E1 · mago (consola 2.16.0, `mago.html` #crearGrupoWA) | E1.5 hoy (`PRUEBA-E2E.md` §5) |
|---|---|---|
| 1. Cerrar el reclutamiento | El mago toca «Cerrar reclutamiento» cuando aceptaron todos. `cerrar_reclutamiento` exige `ADMIN_KEY`, y si faltan personas **excluye el grupo** (regla de consentimiento completo del backend) | Igual, una persona en la consola |
| 2. Crear el grupo | Guarda a quien organiza como contacto en el teléfono de Sintonía y crea el grupo agregándola, con el nombre del grupo de la consola (`grupos.nombre`, máx. 25). Ajustes: solo administradores agregan; mensajes temporales apagados | Una persona crea el grupo y agrega el número de Sintonía |
| 3. Invitar al resto | Pega el enlace del grupo en la consola (queda solo en el navegador, en `localStorage`) y manda «Invitar a…» por `wa.me` a cada persona: «Hola, {nombre}. Soy Sintonía. Este es el grupo del plan de tu parche: {enlace}. Si prefieres no seguir, responde SALIR.» Plan B: el mismo mensaje a quien organiza si no se pudo agregar | La persona agrega o invita a los demás |
| 4. Reconocer el grupo | — (el mago sabe cuál es) | La persona pega `g_…` en la descripción; E15-00 lo lee y llena `e15_grupos` (JID → `grupo_id`) |
| 5. Permitir el grupo | — | **Alguien agrega el JID a `grupos_permitidos` y a `GRUPOS`** (si no, `grupo_no_permitido`) |
| 6. Bienvenida | `/ingreso` cuando entra la primera persona | W0, cuando entra el número de Sintonía (`entrada.js` v0.4) |

**Qué sabe el backend congelado (2.10.0):** nada del grupo de WhatsApp. No guarda el JID ni el enlace. Los números están solo en `contactos`. Con `MOTOR_KEY`, el motor tiene `view=plan` y `view=resolver` (número + `grupo_id` → `pid`, nunca números) y las acciones de `MOTOR_ACCIONES`, sin `cerrar_reclutamiento`. Ninguna de las tres opciones se puede hacer del todo sin tocar el backend: §5.

## 2. Reglas que valen para las tres

1. **En el grupo solo están las personas que aceptaron** (regla de consentimiento completo del backend: todo el parche dio su consentimiento). Ese es el grupo dedicado de E1, no el grupo que el parche ya tenía.
2. **n8n nunca ve números** (`relay.D1` = C, `n8n.N22`). Lo que necesite números lo hace el relay.
3. **Textos de la consola 2.16.0** (`n8n.N17`) y voz de Sintonía: una idea por mensaje y máximo un emoji. En el grupo, conteos y nunca nombres.
4. **WhatsApp pide al menos un participante además de quien crea** el grupo (documentación de Evolution v2, `POST /group/create`). [Por verificar en Evolution 2.3.8]
5. **E1.5 no corre con personas** sin el aviso v3, el conector con s1-c aplicado y el número dedicado (pendientes 40, 51 y 53).

## 3. Las tres opciones

**(A) El motor crea el grupo y manda el enlace.** Variante recomendada, «como E1»: agrega a quien organiza al crear el grupo y manda el enlace por chat privado a los demás (y a quien organiza, si no se pudo agregar).
**(B) El motor crea el grupo y agrega a todas las personas directamente.** Nadie recibe enlace salvo a quien no se pudo agregar.
**(C) Quien organiza crea el grupo y agrega el número de Sintonía; el motor hace el resto.** Sin el paso de la descripción: el motor reconoce el grupo por quién agregó el número.

| Criterio | A · crea y manda el enlace | B · crea y agrega directo | C · quien organiza crea |
|---|---|---|---|
| **Datos y de dónde salen** | `grupo_id`, `grupos.nombre`, número y nombre de pila de cada persona (`contactos`) y que el grupo esté `activo`. Hoy nadie fuera de `ADMIN_KEY` los puede leer: hace falta una vista nueva **solo para el relay** (§5) | Los mismos que A | El número de quien agregó a Sintonía (lo trae el evento de Evolution, lo ve el relay) → `grupo_id`. Hace falta una vista nueva: número de quien organiza → su grupo E1.5 activo. Para revisar que no haya extraños, `view=resolver` (ya existe) con cada participante |
| **Quién toca los números** | El relay, que ya ve el número de cada mensaje que entra. n8n solo manda `grupo_id` | El relay | El relay |
| **Consentimiento** | Hay opt-in de WhatsApp (`optin_whatsapp`) de cada persona. Cada quien decide si entra con el enlace, igual que en E1 | El opt-in cubre los mensajes, pero meter a alguien en un grupo sin que lo elija le quita esa decisión. Quien tenga la privacidad en «Mis contactos» no queda agregado y recibe el enlace de todas formas [Por verificar] → en la práctica, A y B mezclados | Quien organiza decide a quién agrega: puede meter a gente que no se inscribió (el grupo de siempre). El motor tiene que revisar a cada participante y, si hay alguien sin consentimiento, no operar y avisar a una persona |
| **Aviso v3: qué agrega** | «Cuando todo tu parche acepta, el número de Sintonía crea el grupo del plan, agrega a quien organiza y le manda a cada persona, por chat privado, el enlace para entrar. Usa el número que diste al inscribirte.» | «…crea el grupo del plan y agrega a cada persona con el número que dio al inscribirse.» | «Quien organiza crea el grupo y agrega el número de Sintonía. Sintonía solo funciona si en el grupo están únicamente las personas inscritas.» |
| **Riesgo de bloqueo del número** (sin datos propios: Pendiente) | Medio-bajo. Por parche: 1 grupo creado y entre 2 y 5 mensajes privados con enlace a números que pueden no tener guardado a Sintonía. Es el mismo patrón que hace hoy el mago a mano en E1, desde el mismo número (después de migrar, `migracion.m1`). Lo distinto es que sale de un cliente no oficial (Baileys) | Medio-alto. Agregar a gente que no tiene guardado el número hace que WhatsApp le muestre el aviso de «número desconocido» con la opción de salir y reportar, y los reportes son lo que más pesa para bloquear un número [Por verificar el aviso en Android y iPhone] | Bajo. El número no crea grupos ni escribe por privado; solo responde en un grupo al que lo agregaron |
| **Volumen en el piloto** | ≥ 2 parches en E1.5 (dec. equipo 27/11): ≤ 2 grupos y ≤ 10 mensajes privados en total | ≤ 2 grupos y ≤ 10 personas agregadas | Ninguno de parte del número |
| **Bienvenida (W0) y `e15_grupos`** | El relay sabe el JID al crearlo: escribe el código en la descripción, así que la lectura de `g_…` de `entrada.js` no cambia. La fila de `e15_grupos` nace con `origen = motor`. Cambia el disparador: la bienvenida sale cuando entra **la primera persona** al grupo creado por el motor, como en E1 (hoy `entrada.js` v0.4 marca eso como `add_otro` y no saluda) | Igual que A, pero todos ya están adentro al crearlo: la bienvenida sale apenas se crea el grupo, con una pausa corta | Funciona como hoy (la bienvenida sale cuando entra el número), pero la fila de `e15_grupos` sale de la vista nueva y no de la descripción. Antes de saludar, revisar a los participantes |
| **Lista de grupos permitidos** | Sigue cerrada y se llena sola: solo entran los grupos que creó el motor | Igual que A | Tiene que abrirse: el filtro tiene que dejar pasar «agregaron a Sintonía» desde **cualquier** grupo. Quien conozca el número puede agregarlo a un grupo y pasar el filtro (más superficie para el riesgo de `SEGURIDAD-conector.md`) |
| **¿E1 y E1.5 siguen siendo comparables?** | **Sí.** Mismos pasos, mismo orden y mismo texto que el mago, solo que sin minutos humanos. Es justo lo que se mide: «lo mismo con menos minutos humanos por plan» | **En parte.** Cambia el momento de activación: en E1 cada persona toca el enlace y en B la meten. «Entrar al grupo» deja de ser comparable | **No.** El trabajo pasa del mago (que cuenta en «Mago in») a quien organiza (que no cuenta). E1.5 parecería más barato solo porque el costo cambió de bolsillo. Además, le suma una tarea a Mateo, justo lo contrario de «Menos vueltas, más plan». Habría que medir los minutos de quien organiza, y E1 no los mide (consola congelada) |
| **Qué pide al backend** | Vista para el relay con números (llave aparte, `grp.G3`) y, para cerrar solo, `cerrar_reclutamiento` en `MOTOR_ACCIONES` con una guarda (§5). Paquete del pendiente 37 | Lo mismo que A | Vista número de quien organiza → grupo. También en el paquete del pendiente 37 |
| **Lo que se puede hacer con el backend congelado** | Nada de la creación. Hoy se puede construir y probar el relay y W0 con el grupo y los teléfonos del equipo (números fijos en el `.env` del relay, nunca en n8n ni en el repo) | Igual que A | Nada sin la vista. Hoy sigue el paso de la descripción |

## 4. Recomendación original: A, «como E1» (el equipo eligió B, §4.1)

1. **Es la única opción que copia E1.** La regla del piloto es que E1.5 copie la lógica y los textos de E1. A automatiza los tres pasos del mago (crear con quien organiza, mandar el enlace y saludar cuando entra la primera persona) sin cambiar quién hace qué del lado del parche.
2. **El ahorro es real, no un cambio de bolsillo.** En E1 crear el grupo cuesta minutos del mago. En A cuesta cero, y eso es parte de lo que se compara. En C los minutos se pasan a quien organiza y no se miden.
3. **La lista de grupos sigue cerrada.** Solo entran los grupos que creó el motor, y el paso escondido de `grupos_permitidos` y `GRUPOS` desaparece.
4. **Los números no salen del relay.** n8n manda `grupo_id` y recibe el JID.
5. **El riesgo de bloqueo es el de E1.** El mismo número hace lo mismo, con el mismo volumen. Lo que sí hay que verificar es cómo se ve el mensaje privado que sale de Evolution (§7, V3).

**Por qué no B:** con la privacidad en «Mis contactos», una parte del parche igual recibiría el enlace, así que B termina siendo A con más riesgo de reportes y menos decisión de cada persona.
**Por qué no C:** rompe la comparación (minutos de quien organiza que no se miden), le pone una tarea a quien más interesa cuidar (quien organiza, el pagador hipotético) y abre el filtro. Queda como frontera para E3 o para después del piloto, cuando Sintonía entre al grupo que el parche ya tiene. Para eso habría que resolver el consentimiento de quienes no se inscribieron.

**Mientras no exista el backend nuevo:** si el primer grupo real de E1.5 corre antes, el grupo lo crea una persona, como hoy, y sus minutos se anotan en «Mago in». Así la comparación sigue siendo justa. Se reporta como «creación manual» en ese grupo.

### 4.1 Lo decidido: B, y cómo se lee

| Tema | Qué cambia con B | Qué se hace |
|---|---|---|
| Comparabilidad | Activación: en E1 cada persona entra con el enlace; en B queda adentro sin tocar nada | Se anota por grupo `n_agregados` y `n_por_enlace`. «Entrar al grupo» no se compara entre condiciones; las metas (60 % de llegadas, intención de repetir) y los minutos humanos sí, porque no dependen de cómo se entró. Se escribe antes de ver los datos |
| Consentimiento | Cada persona aceptó y dio opt-in de WhatsApp, pero no elige entrar | El aviso v3 lo dice antes de que acepten: «Cuando todo tu parche acepta, el número de Sintonía crea el grupo del plan y te agrega con el número que diste al inscribirte. Si no se puede, te manda el enlace por chat privado.» Quien no quiera seguir sale del grupo o escribe SALIR, como en E1 |
| Bloqueo del número | Más alto que A (agregar a quien no tiene guardado el número) | V3 antes del grupo real; bienvenida apenas se crea el grupo, para que el «número desconocido» tenga contexto; un grupo a la vez y volumen del piloto (≤ 2 grupos, ≤ 10 personas) |
| Respaldo | Quien no se pudo agregar | `invitaTxt` de E1 con su nombre (`grp.G4`) y el enlace de `/group/inviteCode`, por `sendText`. Esa persona sí entra «como E1» y se cuenta en `n_por_enlace` |
| Bienvenida | Todos están adentro al crearlo | La manda `SW · Crear grupo` después de crear el grupo (con una pausa corta) y marca `t_bienvenida` en `e15_grupos`. `entrada.js` no cambia: un grupo con `t_bienvenida` no vuelve a saludar |

## 5. Lo que B le pide al backend (igual que A) (paquete del pendiente 37, después del congelamiento)

| Cambio | Detalle | Por qué así |
|---|---|---|
| `view=miembros_relay` | Con una llave nueva, `RELAY_KEY` (`grp.G3`), que solo tiene el relay. Devuelve, para un `grupo_id` en estado `activo` y `experimento = E2`: `nombre` del grupo y, por persona, `pid`, `rol`, `whatsapp` y `nombre_pila` (este último solo si `grp.G4` = sí). Sin `pulso`, sin preferencias | Si fuera con `MOTOR_KEY`, n8n también podría leer números. El relay ya ve números, n8n no |
| `cerrar_reclutamiento` para el motor (si `grp.G2` = a) | Entra en `MOTOR_ACCIONES` con una guarda: **si viene del motor y faltan personas, responde error y no excluye**. Solo la persona puede excluir un grupo | Hoy cerrar antes de tiempo excluye el grupo (regla de consentimiento completo). Una falla del motor no puede costar un parche |
| `view=motor` (`n8n.N27`) | Ya está pedida: grupos en `reclutando` con `n_invitados` y `n_consentidos` (`agentes/aceptacion.md` §4) | Es la señal para saber cuándo crear el grupo |
| Eventos `grupo_creado` e `invitacion_enviada` | En `evento`, con `req_id`, sin números. Sirven para medir el tiempo del cierre del reclutamiento a la bienvenida en E1.5 | En E1 se puede ver con la hora de `/ingreso` [Por verificar qué guarda la consola 2.16.0] |

## 6. Decisiones del equipo (decididas, José, 28/11)

| Código | Pregunta | Recomendación (Claude) | **Decidido** |
|---|---|---|---|
| `grp.G1` | ¿Qué opción? | A, «como E1» | **B · agregar directo**, con respaldo por enlace (§4.1) |
| `grp.G2` | ¿Quién cierra el reclutamiento? | (a) El motor, cuando `n_consentidos = n_invitados`, con la guarda del §5 | **(a) El motor** |
| `grp.G3` | ¿Con qué llave lee números el relay? | (a) `RELAY_KEY` aparte | **(a) `RELAY_KEY`** |
| `grp.G4` | ¿La invitación privada lleva el nombre de pila? | (a) Sí, igual que `invitaTxt` de E1 | **(a) Sí** (solo en el respaldo por enlace) |
| `grp.G5` | ¿Qué dispara la creación del grupo? (8/12) | (a) El backend avisa a n8n cuando el parche queda completo · (b) `SW · Reloj` cada 30 min · (c) el formulario | **(a)** (José, 7/12; backend 2.14.0 y `SW · Crear grupo` v0.2). El formulario queda de respaldo; el reloj, apagado |

## 7. Qué hay que verificar con el número de prueba antes de construir (n = 0)

| Código | Qué | Cómo |
|---|---|---|
| `grp.V1` | `POST /group/create` en Evolution 2.3.8: respuesta, qué pasa con un número que no se pudo agregar y si llega `groups.upsert` al webhook con la descripción | Crear un grupo con un teléfono del equipo |
| `grp.V2` | Privacidad «Mis contactos»: ¿falla el agregado y cómo lo reporta Evolution? | Un teléfono del equipo con esa privacidad |
| `grp.V3` | **Decide si B sigue en el grupo real.** Cómo se ve en Android y iPhone que un número no guardado te agregue (aviso de número desconocido, opción de reportar) y el mensaje privado de respaldo | Agregar a un teléfono del equipo que no tenga guardado el número; respaldo con `sendText`, el texto de `invitaTxt` y el enlace de `/group/inviteCode` (no `/group/sendInvite`). Si el aviso invita a reportar sin contexto, se vuelve al equipo con A como alternativa |
| `grp.V4` | Ajustes: solo administradores agregan; mensajes temporales apagados | `/group/updateSetting` y `/group/toggleEphemeral`. Si Evolution no expone «solo administradores agregan», se anota como diferencia con E1 |

## 8. Cómo se construye B (después de V1–V4 y del backend nuevo)

1. **Relay** (`n8n/relay/`): `POST /grupo` firmado con `relay.D2` (HMAC sobre `grupo_id` y `req_id`). Lee `view=miembros_relay` con `RELAY_KEY`, crea el grupo con todas las personas (`subject = grupos.nombre`, descripción «Grupo del plan con Sintonía · g_…»), aplica los ajustes, guarda el JID en su lista de grupos permitidos (un archivo, no el `.env`) y, a quien no quedó agregado, le manda `invitaTxt` con el enlace, con pausa al azar entre mensajes (tope de `relay.D3`). Devuelve a n8n solo `{ grupo_id, jid, n_agregados, n_por_enlace, fallidos }`, sin números.
2. **Respuestas privadas del respaldo:** durante 72 h, el relay deja pasar a n8n lo que respondan por privado los números invitados por enlace, como `salir` o `no_entendido` con `pid`. Va a una persona, como el SALIR de E1.
3. **n8n:** flujo nuevo `SW · Crear grupo`, con dos entradas al mismo «Normalizar entrada» (regla de `PRUEBA-E2E.md` §5): el reloj que mira `view=motor` y cierra el reclutamiento con `cerrar_reclutamiento` cuando aceptaron todos, y un formulario temporal con `grupo_id` para las pruebas. Escribe `e15_grupos` (`origen = motor`, `t_creado`, `n_agregados`, `n_por_enlace`) y manda la bienvenida por `SW · Enviar`.
4. **`grupos_permitidos` sale de `e15_grupos`** y no del Config fijo.
5. **Pruebas** con el grupo y los teléfonos del equipo: V1–V4, bienvenida una sola vez, un grupo no creado por el motor queda ignorado, SALIR por privado, idempotencia (`req_id` dos veces → un solo grupo). Verificación técnica (n = 0), no resultado.

## 9. Riesgos

| Dimensión | Riesgo con B | Qué lo baja |
|---|---|---|
| Privacidad | Los números pasan por una vista nueva del backend | Llave solo del relay, vista sin datos de más, aviso v3 con el texto del §3 |
| Exclusión | Quien no se pudo agregar y no toca el enlace se queda fuera | Se cuenta en `n_por_enlace`, sin descartar nada durante el piloto |
| Seguridad | Una invitación al número equivocado expone el enlace del grupo | Los números salen solo de `contactos` del mismo `grupo_id`. Una persona puede reiniciar el enlace |
| Sesgo metodológico | La entrada al grupo no es comparable con E1; que el primer grupo corra antes del backend nuevo | `n_agregados` y `n_por_enlace` por grupo, escrito antes de los datos (§4.1); creación manual con minutos en «Mago in» si corre antes |
| Impacto emocional | Aparecer en un grupo creado por un número desconocido | Aviso v3 antes de aceptar y bienvenida inmediata que explica quién es «su +1 de confianza» |
| Conector no oficial | Crear grupos y agregar a gente desde Baileys suma señales de automatización y reportes | Volumen bajo, pausas al azar, número dedicado y con historial de E1 (`migracion.m1`) |
| Error visible del motor | Un grupo creado dos veces o una invitación repetida | `req_id` idempotente en el relay y en `e15_grupos`: un `grupo_id` → un JID |

## Implicaciones

- **JTBD** («quiero que conectar con los míos sea tan fácil como mandar un mensaje»): B le quita al parche el paso de armar el grupo en el momento de **activación (antes)**, sin pedirle nada nuevo a quien organiza. No cambia la **interacción (durante)** ni la **continuidad (después)**, salvo que la bienvenida llega a tiempo. A cambio, la activación de E1.5 deja de ser una copia de E1.
- **Matriz de oportunidades:** se automatiza la última tarea operativa del servicio (además de HUMANO). El ahorro de minutos es Pendiente: se mide en E1.5 contra los minutos de creación de grupo de E1 en Cali.
- **Siguiente fase:** con `grp.G1–G4` decididos, se corren V1–V4 (V3 decide si B sigue) con el número de prueba (sin personas) y los cambios del §5 entran en el backend nuevo del pendiente 37. Hasta entonces, crear el grupo sigue en una persona y se cuenta en «Mago in».
