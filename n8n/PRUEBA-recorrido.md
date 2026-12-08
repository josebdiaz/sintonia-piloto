# Recorrido acelerado con testers · E1.5 (diseño, 6/12/2026)

Etapa que sigue al ensayo de crear grupo (pendiente 63, `n8n/PRUEBA-grupos.md`). Parches reales que se ofrecen como testers (early adopters) viven con el motor la parte real del plan, **hasta ponerse de acuerdo**; ahí el motor anuncia que adelanta el reloj al día del plan y recorre el resto del journey en minutos, hasta la encuesta de cierre. Sirve para juntar SEQ y SUS en volumen antes del corte de la evidencia (11/12, 3:00 a. m.).

Documento dueño del ámbito `rec`: decisiones (D) y lecturas (L). Fuera de aquí se escriben `rec.D1`, `rec.L2`. Guía para los testers: [`docs/guia-testers.html`](../docs/guia-testers.html). Las reglas de la §4 se fijan **hoy, antes de los datos**, y no se mueven después.

## 1. Qué es y qué no es

| | MVP (parche de la lista de espera) | Recorrido acelerado (testers) |
|---|---|---|
| Plan | Real de punta a punta: se ven, llegan y vuelven a casa | Real hasta `/confirmado`; después, simulado en unos 15 minutos |
| Para qué | Aprender si el producto funciona con un parche y cuántos minutos humanos cuesta | Usabilidad en volumen: SEQ por momento y SUS |
| Quién | Un parche que no sabe que es una prueba de usabilidad | Parches que aceptan ser testers y lo saben |
| Modo en el backend | Piloto | Prueba (cuenta y se marca: dec. José, 4/12) |
| Lo que no permite decir | Que E1.5 logra lo mismo que E1 | Nada de llegadas ni intención de repetir como resultado. La disposición a pagar orienta el precio como fuente propia (rec.L4, ajustada el 6/12), no valida |

Las dos cosas corren en paralelo del 8 al 10/12 y **no se suman**: el recorrido no reemplaza al MVP ni cuenta como su segundo parche.

## 2. Puerta

El recorrido arranca solo si el ensayo de crear grupo pasa: grp.V1–grp.V4 y, sobre todo, grp.V3 (las capturas no muestran una invitación a reportar sin contexto). Si grp.V3 falla, el recorrido usa el mismo respaldo que el MVP (enlace por el relay) o espera la decisión del equipo; no se corre con un grupo creado de otra forma sin decirlo.

## 3. Cómo corre

| Tramo | Qué pasa | Relojes | Qué se mide de verdad |
|---|---|---|---|
| Activación (real) | Quien organiza inscribe el parche (`index.html?exp=E2&modo=prueba`); cada persona acepta; el número de Sintonía crea el grupo y manda la bienvenida | Normales | Aceptación, grupo creado, minutos humanos |
| Decisión (real) | Disponibilidad, opciones, votos, desempate o ronda 2 si toca, cierre de W3 y `/confirmado` | Normales | Rondas de votación, HUMANO, errores, mensajes sin intervención |
| **Salto** | Si el grupo está en `recorrido_grupos`, apenas sale `/confirmado` el motor manda una sola vez el mensaje del salto (§5) | — | — |
| Día del plan (simulado) | «¿Ya llegaron?» → `/todos` o aviso a una persona → «¿Ya en casa?» | Cortos, desde el salto | Si cada mensaje sale una vez y se entiende (usabilidad, no llegada real) |
| Cierre | `/retro` con el enlace personal de cada persona (por `SW · Enviar a una persona`) y la encuesta de cierre (`piloto/retro.html`) | Cortos | **SEQ activación, SEQ interacción y SUS** |

Los testers no van al lugar ni pagan nada. Responden las encuestas del día «como si» estuvieran allá. La guía se los dice en una línea, y el mensaje del salto también.

## 4. Reglas de lectura (6/12; se pueden mover con registro en `estado/decisiones.md`, dec. José, 7/12)

| # | Regla |
|---|---|
| rec.L1 | Condición propia: **«E1.5 · recorrido acelerado»**. Se reporta aparte del MVP, de E1 y del feedback abierto (`opina.html`), con su n de personas y de parches. Nunca se mezcla sin decirlo |
| rec.L2 | **SEQ activación** («unirte y elegir el plan») viene de una experiencia vivida: se lee como usabilidad de la fase de decisión de E1.5, Emergente con su n |
| rec.L3 | **SEQ interacción** («coordinar el día del encuentro») y **SUS** salen de un recorrido con una mitad simulada: se leen como usabilidad de la interfaz del flujo, no de la experiencia del encuentro |
| rec.L4 | Llegadas, intención de repetir, A3 y satisfacción del plan: se guardan, pero **no** alimentan (desde frontend 2.18.3, dec. José 8/12: la encuesta del recorrido ya no pregunta satisfacción, desgaste, carga ni sentimiento, que llegan vacíos) las metas del 27/11. **Disposición a pagar (ajustada por José el 6/12, 23:56, antes de los datos):** el recorrido sí la mide y se reporta como fuente propia que orienta el precio (los cuatro precios, «¿la pagarías?», `quien_paga` y preventa), por rol, con su n y el sesgo de rec.L5. No se mezcla con el MVP ni con E1 sin decirlo y no decide la señal del pagador único, que sigue la regla del 28/11 (E1 y E1.5) |
| rec.L5 | Sesgo declarado: los testers saben que es una prueba y se ofrecieron (early adopters), así que la SUS puede salir más alta que con usuarios que no se ofrecieron. Se dice cada vez que se cite el número |
| rec.L6 | Volumen: meta del equipo, no resultado. Al menos **4 parches de testers y 12 encuestas con SUS completa** antes del corte. La literatura sugiere que la SUS se estabiliza alrededor de 12 a 14 respuestas (Tullis y Stetson, 2004); su aplicación a parches de WhatsApp es Pendiente. Si no se llega, se reporta lo que haya con su n |
| rec.L7 | Una persona cuenta una vez. Si alguien de un parche de testers ya estuvo en E1 o en el MVP, `paso_por_e1` se marca (pendiente 66) y su encuesta se lee aparte |
| rec.L8 | Los errores del motor en el tramo simulado se describen con las definiciones de d3 (sin parada, como el MVP) y se separan de los del tramo real |

## 5. Lo que el motor necesita (pendiente 72; construido el 6/12 y publicado apagado, ver §5.1)

Hoy los relojes cortos (`n8n.N23`) se deciden al crear el plan en W1 y acortan también los plazos de la votación. Para los testers la decisión tiene que correr a tiempo real y solo el día del plan se acelera. Se propone:

1. **Config de W3 y de `SW · Reloj`:** `recorrido_grupos` (lista de `g_…`, vacía por defecto) y `recorrido_min = 3` (minutos entre el salto y el encuentro simulado). Solo vale si el backend dice `modo = prueba` (como `relojes`).
2. **Salto en W3, después de `/confirmado`:** si el grupo está en la lista, el motor
   - guarda en `e15_planes` la hora acordada en `hora_encuentro_real` y escribe en `hora_encuentro` la hora del salto + `recorrido_min`;
   - marca `relojes = cortos` y `recorrido = si` en esa fila;
   - manda una sola vez, con evento `msg_salto` y por la plantilla (sin texto libre de Gemini):

   > ⏩ Como esto es una prueba, adelantamos el reloj: hoy es el día del plan.

   Es un texto que E1 no tiene: diferencia de operación declarada, solo para el recorrido.
3. **W5 con `recorrido = si`:** `/en_casa` sale 6 minutos después del encuentro simulado y no se pasa al día siguiente aunque sean más de las 8:00 p. m. (`noche_desde` no aplica). `/hoy` se omite, como ya pasa cuando faltan menos de 2 h.
4. **`/retro` con `retro_al_grupo = true`** solo para estos grupos (`SW · Enviar a una persona` encendido): cada persona recibe su enlace por privado sin que una persona lo pegue. Si el relay no puede, el aviso va a quien atiende y sus minutos cuentan en «Mago in».
5. **El backend no cambia.** El plan del backend guarda la hora real; la simulada vive solo en `e15_planes`. `retro.html` no se toca (consola congelada): la etiqueta «recorrido» se lee del `plan_id` cruzado con `e15_planes`.
6. **Pruebas sin red** en `prueba-continuidad.js` y `prueba-cierre.js` (salto una sola vez, sin salto fuera de la lista o en modo piloto, `/en_casa` de noche) y una vuelta con el grupo del equipo antes del primer parche de testers (verificación técnica, n = 1).

### 5.1 Cómo quedó construido (6/12, noche, Claude; n = 0, verificación técnica sin red)

| Pieza | Qué hace |
|---|---|
| `cierre.js` v0.5 · `CIERRE.salto` | Después de «Guardar confirmación» en W3: con el grupo en `recorrido_grupos` (lista vacía = nada cambia) y `modo = prueba` en `view=motor`, guarda las marcas en `e15_planes` **antes** de enviar (si fallan, no sale nada y el plan sigue normal) y manda el mensaje del salto una sola vez (`paso = /salto`). En modo piloto no salta y avisa a quien atiende |
| W3 sin `/salida` | Con salto, W3 termina ahí y no espera la hora real para mandar `/salida`: en el día simulado no se sugiere hora de salida. Diferencia de operación declarada, solo para el recorrido |
| `msg_salto` | Queda en n8n (`e15_planes.evento_salto` y `salto_enviado`), no en el backend: su lista `TIPOS_EVENTO` no lo conoce y el backend no se toca. Si se quiere en el backend, se agrega en una 2.13.x |
| `continuidad.js` v0.4 | W4 lee la hora simulada de `e15_planes` (`/hoy` se omite porque faltan menos de 2 h). W5 con `recorrido = si`: `/en_casa` 6 min después del encuentro simulado, sin `noche_desde`, y `/retro` con los enlaces personales **solo para ese plan** (`retro_personal`; el `retro_al_grupo` de Config sigue igual para los demás) |
| `SW · Reloj` | Con `recorrido_grupos` lleno, al final de cada vuelta da vueltas de 1 min (W4 → W5) mientras haya planes con `recorrido = si` sin terminar W5; tope `recorrido_min` + 12 vueltas (máx. 25). Sigue siendo una ejecución en el cupo de n8n. Hoy el reloj está apagado |
| Columnas nuevas de `e15_planes` | `hora_encuentro_real`, `recorrido`, `evento_salto` (texto) y `salto_enviado` (fecha), creadas el 6/12 |
| Para correrlo | El mismo `g_…` en `recorrido_grupos` de W3 y de `SW · Reloj`, el grupo en modo prueba en el backend y **no** en `relojes_cortos_grupos` de W1 (la decisión corre a tiempo real). `SW · Enviar a una persona` encendido para los enlaces de `/retro` |

Pruebas sin red: `prueba-cierre.js` (REC.1–REC.4: salto una vez, nada fuera de la lista, modo piloto) y `prueba-continuidad.js` (REC.1–REC.4: W4 con la hora simulada, `/en_casa` de noche, `/retro` por plan). Falta la vuelta con el grupo del equipo (§6, después del ensayo 63).

### 5.2 Vuelta con el grupo del equipo (8/12, 10:30–11:05; verificación técnica, n = 1)

Parche de prueba «Esta vez si que si» (3 personas del equipo, modo prueba, grupo creado por el motor el 8/12). La SEQ y la SUS de esta vuelta no cuentan como testers.

| Tramo | Qué pasó | Lectura |
|---|---|---|
| Plan 1 | Nació por la entrada «Desde el motor» de W1 (`crear_plan_motor = true` solo en el borrador, ejecución manual de Claude): `crear_plan` → opciones → encuesta, una vez | La entrada del motor funciona (pendiente 49, una corrida) |
| Votación | 3 de 3 por la encuesta. W3 corrido a mano dos veces por Claude, para no esperar al reloj de 30 min (intervención declarada) | Cada puerta espera al reloj: con 30 min, hasta 30 min por puerta |
| `/horario` | Las franjas no coincidían: el motor preguntó la hora (2 mensajes) y cerró con 3 de 3 | Puerta que la PdC no había recorrido |
| `/confirmado` y salto | 3 mensajes y el salto, una vez | — |
| Día simulado | `/en_casa` (11:02) → `/checkpoint` (11:04) → `/retro` 6 s después. El reloj llegó 10 min tarde porque el salto salió del W3 manual | En desorden: W5 no esperaba a W4 y W4 gastaba una vuelta en `/hoy` |
| Cierre | Enlace personal por privado (`SW · Enviar a una persona`) ✓ | — |
| Vistas previas | Plan 2 y «Hay plan» no cargan bien; la de `/retro`, pixelada | `retro.html` no tenía `og:image` (WhatsApp tomaba el ícono de 180 px) y el conector manda una miniatura de 192 px con 3 s para traer la imagen |
| Texto | En `/confirmado`: «5:00 p. m.» y «Salida sugerida: 16:00» | Dos formatos de hora en el mismo mensaje: pendiente |

**Arreglos (dec. José, 8/12, antes de datos de testers; `estado/decisiones.md`):** `continuidad.js` v0.5 (sin `/hoy` en el recorrido, el aviso del salto va como texto de `/checkpoint`, `/en_casa` espera a `/checkpoint` + 3 min, `/retro` 4 min después de `/en_casa`; 49 casos sin red, REC.5–REC.8 nuevos), W3 sin «Enviar salto» (el nodo queda sin entrada), `SW · Reloj` cada 5 min con `intervalo_min = 5` (la ejecución termina 1,5 min antes de la siguiente vuelta) y vistas previas de 1200 × 630 (`mapa/*-og.jpg`, `piloto/assets/retro-og.jpg`, frontend 2.18.1).

### 5.3 Segunda vuelta con el grupo del equipo (8/12, 12:08–12:43; verificación técnica, n = 1)

Mismo parche de prueba, plan 2 (`pl_609c95662e`). Sin intervención después de lanzar el plan: ni W3 ni W4/W5 a mano. Horas de `e15_enviados` (Cali). La SEQ y la SUS de esta vuelta no cuentan como testers.

| Verificación | Qué pasó | Lectura |
|---|---|---|
| 1 · Plan 2 por «Desde el motor» de W1 | 12:08, Execute → «From Desde el motor (automático)» (`crear_plan_motor = true` solo en el borrador): `crear_plan` → `proponer_ia` (44,9 s) → opciones → encuesta, 5 mensajes, una vez | Segunda corrida de la entrada del motor (pendiente 49) ✓ |
| 2 · El reloj cierra solo | Votos 12:15–12:16 → 12:18 `/empate` (2 mensajes) → 12:23 `/horario` (2) → 12:28 `/confirmado` (3) | Cada puerta en la vuelta siguiente del reloj (≤ 5 min) ✓ |
| 3 · Sin salto suelto | Después de `/confirmado` no hubo `/salto`. 12:32:55 y 12:32:58: dos envíos de `/checkpoint` (aviso «⏩ …» y «¿Ya llegaron?») | ✓ según la tabla; el orden en pantalla lo confirma el equipo |
| 4 · Orden del día simulado | `/checkpoint` 12:32:55 → `/todos` 12:37:58 → `/en_casa` 12:38:03 (+5 min) → `/retro` 12:42:56 (+4 min 53 s), una vez cada uno | ✓. Ejecuciones exitosas del reloj no se guardan (solo canceladas o con error), así que `pasado_min` no se pudo leer; nunca hubo dos ejecuciones del reloj a la vez en la lista |
| 5 · Enlace personal de `/retro` | `SW · Enviar a una persona` encendido | [Dato pendiente: confirmación del equipo] |
| 6 · Vistas previas (1200 × 630) | En Android no se ven las de los planes 2 y 3; la imagen grande va arriba del texto y alarga la conversación | El servidor sirve las tres igual (200, unos 50 KB, 0,26 s): la diferencia está en el envío (hipótesis: el conector no alcanza a meter la miniatura en 3 s). Arreglo abajo |
| Retro | Al enviar: «El tiempo de espera de la solicitud para obtener el candado ha expirado» | El backend espera el candado 10 s (`doPost`) y `retro.html` manda 3 `POST` seguidos; con varias personas a la vez, o con el motor en una llamada larga (`proponer_ia` tiene Gemini dentro del candado), se pasa. Reintentar en la misma página no duplica. Riesgo para el MVP: pendiente nuevo |
| «¿Ya en casa?» | Quien marcó «No voy a poder» sintió que la encuesta lo esperaba | El motor no lo espera (`/retro` no depende de la encuesta y el piso cuenta solo a quienes llegaron), pero la pregunta va a todo el grupo |

**Arreglos (dec. José, 8/12, antes de datos de testers; `estado/decisiones.md`):** vistas previas cuadradas de 400 × 400 (recorte del centro de las de 1200 × 630) para la miniatura baja con el texto al lado, con `?v=2.18.2` en la URL (frontend 2.18.2); `continuidad.js` v0.6: la encuesta de `/en_casa` pregunta «Para quienes fueron: ¿ya en casa?» (mismas opciones; diferencia declarada con la consola 2.16.0). En n8n quedan por pegar (Gemini, `Claude outputs/pegar-vuelta72b/`). `SW · Reloj` se queda publicado cada 5 min, con `recorrido_grupos` vacío.

## 6. Calendario

| Cuándo | Qué |
|---|---|
| Lun 7/12 | Ensayo de crear grupo (63). Si pasa, se abre la convocatoria de testers con la guía |
| Mar 8/12, mañana | Construir el salto (§5), pruebas sin red y una vuelta con el grupo del equipo |
| Mar 8 a jue 10/12 | Parches de testers. Cada uno, idealmente en una sola tarde: inscripción, votación y salto el mismo día |
| Jue 10/12, 11:00 p. m. | Último salto que alcanza a cerrar la encuesta antes del corte |
| Vie 11/12, 3:00 a. m. | Corte de la evidencia. Lo de después va como anexo |

## 7. Decisiones para el equipo (decididas por José el 6/12, 21:40, antes de los datos: D1 = A, D2 = A, D3 como se propone y D4 ajustada, abajo)

| # | Tema | Propuesta |
|---|---|---|
| rec.D1 | ¿Quiénes son los testers? | **A (recomendada):** parches reales de 3 a 6 personas, amigos que ya hacen planes juntos, mayores de 18 y en Cali, como pide el foco. B: grupos armados por el equipo con conocidos que no son un parche. B da volumen más rápido, pero mide un grupo que Sintonía no atiende y se tendría que reportar aparte |
| rec.D2 | ¿Qué partes de la encuesta se muestran? | **A (recomendada):** la encuesta completa, sin cambios (consola congelada), y lo que no se lee se separa con rec.L4. B: pedir que se salten las preguntas del plan. B confunde a los testers y cambia el instrumento |
| rec.D3 | ¿Quién convoca y cuántos parches? | Meta de la rec.L6. La convocatoria la hace el equipo por sus redes, con la guía; cada parche entra por su propio quien organiza |
| rec.D4 | ¿Se cuenta como aprendizaje del MVP? | **Decidido (ajustada):** la SEQ y la SUS del recorrido son el KPI de facilidad de Sintonía (el diseño como facilitador, «Menos vueltas, más plan») y se reportan como aprendizaje de usabilidad del MVP, con su n y el sesgo de rec.L5 (sin etiqueta aparte: dec. José, 7/12); no como validación de E1.5 frente a E1. «Menos vueltas» se lee junto con lo medido en el tramo real: rondas de votación, veces HUMANO y mensajes sin intervención |

## 8. Implicaciones

- **Activación → interacción → continuidad:** el recorrido mide bien la activación (vivida) y la usabilidad de la interacción (simulada). No dice nada de la continuidad real: eso sigue en el MVP y en el plan 2.
- **JTBD:** da la primera señal en volumen de si «coordinar sin desgaste» se siente fácil en la fase de decisión, que es donde los parches de Mateo se traban. Emergente, con su n.
- **Matriz de oportunidades:** una SUS alta con testers es condición necesaria, no suficiente, para la ventaja frente a las soluciones parciales: el white space sigue siendo que el plan pase, y eso no se mide aquí.
- **Siguiente fase:** con SEQ y SUS del recorrido y el MVP real, la siguiente iteración sabe qué arreglar en la fase de decisión y qué falta probar en vivo (llegada y continuidad).

## Referencias

- Brooke, J. (1996). SUS: A «quick and dirty» usability scale. En P. W. Jordan, B. Thomas, B. A. Weerdmeester y I. L. McClelland (Eds.), *Usability evaluation in industry* (pp. 189–194). Taylor & Francis.
- Sauro, J., y Dumas, J. S. (2009). Comparison of three one-question, post-task usability questionnaires. En *Proceedings of the SIGCHI Conference on Human Factors in Computing Systems* (pp. 1599–1608). ACM. https://doi.org/10.1145/1518701.1518946
- Tullis, T. S., y Stetson, J. N. (2004). *A comparison of questionnaires for assessing website usability*. Usability Professionals Association Conference, Minneapolis. [Referencia por verificar: actas sin DOI]
