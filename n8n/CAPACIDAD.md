# Capacidad de E1.5: ¿cuántos parches a la vez? (diagnóstico, 8/12/2026)

> Frente: motor · capacidad. Diagnóstico, no construcción: no se tocó n8n ni el backend. Lo observado viene de la vuelta 72 (8/12, n = 1, verificación técnica: pistas, no resultados). Los límites externos se citan de la documentación oficial; lo que no está publicado va como [Dato pendiente]. Pendiente 75 (este documento) y pendiente 74 (candado del backend).

Leyenda: **V** = verificado (documentación oficial o medido en el repo o en n8n) · **I** = inferencia (lectura del código o cálculo con supuestos) · **[Dato pendiente]** = hay que medirlo o leerlo.

## 1. Límites por componente

| Componente | Límite conocido | Fuente | Qué pasa al llegar | Cómo se mide |
|---|---|---|---|---|
| **Backend** (Apps Script, `doPost`) | Un `POST` a la vez: todos toman el candado del script y lo esperan 10 s (`waitLock(10000)`) · V | `backend/Codigo_Piloto.gs`, `doPost` | Al pasar 10 s, `waitLock` lanza un error y la acción no se hace («tiempo de espera… del candado»; vuelta 72, retro, n = 1) · V | Registro «Ejecuciones» de Apps Script: duración de cada `doPost` por acción ([Dato pendiente: duración típica, `d`]) |
| | `proponer_ia` dentro del candado: 44,9 s (W1, vuelta 72, n = 1) · V | `n8n/PRUEBA-recorrido.md` §5.3 | Mientras corre, cualquier otro `POST` (retro, evento, `cerrar_plan`) se cae a los 10 s · I | Igual que arriba |
| | 30 ejecuciones simultáneas por usuario · V | Cuotas de Apps Script (oficial) | La app web corre como su dueño, así que todas las llamadas cuentan contra ese usuario; más de 30 en espera dan error · I | Ejecuciones con estado «En curso» |
| | 20.000 `UrlFetch` al día (cuenta personal) o 100.000 (Workspace) · V | Cuotas de Apps Script | Falla Gemini desde el backend y el aviso a n8n · I | Lejano: hoy son decenas al día · I |
| **n8n Cloud** | Plan Starter: 2.500 ejecuciones al mes y 5 simultáneas · V. Cupo usado: 338 de 2.500 al 8/12, 11:00 (José) · V | Precios de n8n; `estado/decisiones.md` 8/12; «x/5 active» en la lista | **Ejecuciones del mes:** al 100 %, n8n pausa los flujos activos hasta el reinicio del mes (foro de n8n, no documentación) · I. **Simultáneas:** lo que pasa de 5 entra a una cola FIFO y espera (se atrasa, no se pierde) · V | «Usage» del plan (contador del mes) y el «x/5 active» de Ejecuciones |
| | Las subejecuciones (Execute Workflow) y las manuales no cuentan para la concurrencia · I (foro de n8n) | Comunidad de n8n | — | Prueba C3 (§4) |
| **SW · Reloj** | Cada 5 min (dec. José 8/12, con guarda) = 288 ejecuciones al día · V | `n8n/flujos/sw-reloj.json`, `estado/decisiones.md` | Solo el reloj gasta las 2.500 del mes en unos 8 días · I (cálculo). Recorre W2–W5 para todos los planes, uno por uno: más planes, vuelta más larga; si pasa de 5 min, la guarda salta vueltas y las puertas se atrasan · I | Duración de cada vuelta: [Dato pendiente] (las exitosas no se guardan: `saveDataSuccessExecution = none`) |
| | «Esperar 1 min (recorrido)» deja la ejecución activa (espera menor de 65 s) · I | `sw-reloj.json` | Ocupa 1 de los 5 cupos simultáneos mientras espera · I | «x/5 active» durante un recorrido |
| **Conector y número** (Evolution 2.3.8, Baileys) | Un solo número; conector no oficial: Meta no publica límites para este uso · [Dato pendiente] | `ESTADO.md` §1 | Riesgo de bloqueo del número (todos los grupos caen a la vez) y de memoria en el VPS (KVM 1: 1 CPU, 4 GB; ya hubo un OOM el 28/11) · V | Estado de la instancia, memoria del VPS, errores de envío |
| **Relay** (salida v0.3.1, filtro v0.4) | Por grupo: 1 mensaje a la vez, 1,5 s entre dos y máximo 6 por minuto (`PAUSA_MS`, `POR_MINUTO`); los grupos van en carriles paralelos · V | `n8n/relay/salida/salida.mjs` | Lo que pasa del ritmo espera en la cola (máx. 24 h en disco) · V. Sin tope global: 50 grupos salen al mismo tiempo hacia un solo número · I | `/metricas` del relay (cola, `cuenta`) |
| | Solo grupos de su lista (`GRUPOS` + `GRUPOS_ARCHIVO`); el motor agrega los que crea y el filtro relee el archivo cada 5 s · V | `filtro.mjs`, `grupo.mjs` | Un grupo fuera de la lista no entra al motor ni recibe mensajes · V | `/salud`, prueba con el grupo nuevo (fila 73) |
| **Gemini** (Redactor, Revisor, Intérprete; `proponer_ia`) | Límites por proyecto y por modelo (RPM, TPM, RPD); RPD se reinicia a medianoche del Pacífico; nivel Tier 1 · V. `gemini-3.8-flash`: **1.000 RPM, 2 M TPM y 10.000 RPD**; uso máximo de los últimos 28 días: 141 RPM, 815,84 K TPM y 823 RPD (AI Studio, «Límite de frecuencia», leído el 8/12 a las 15:12 por Claude · V; proyecto que AI Studio abre por defecto: confirmar que es el de la clave del motor) | Documentación de límites de Gemini; 429 real del 28/11 (250 al día de `gemini-3.1-pro-preview`) | Error 429: el Redactor cae a plantilla y el Intérprete escala a una persona (degrada, no rompe) · V | AI Studio (límites y uso) y `e15_mensajes` (cuántos a plantilla) |
| | Unos 13 s por llamada con fallas intermitentes (P3, 3/12, n = 0); `/confirmado` p95 36,9 s (banco 2235, n = 0) · V | `estado/motor.md` | La ejecución que llama a Gemini ocupa su cupo de n8n todo ese tiempo · I | Igual |
| **Quien atiende** (HUMANO, sensible, error) | No es un límite de máquina, pero escala con los grupos y es la métrica del piloto (minutos humanos) · I | Prompt maestro §4 | Si dos grupos piden persona a la vez, uno espera · I | `e15_escalamientos` y el pulso |

## 2. Cuello de botella para 3, 10 y 50 grupos

**Supuestos** (del equipo para este cálculo, no medidos): por grupo y por ciclo de plan (unos 7 días) ≈ 20 mensajes del motor (la vuelta 72 mandó unos 20 de plan 2 a `/retro`) y ≈ 60 de entrada (votos y chat); cada mensaje de entrada y cada aviso de entrega es una ejecución de n8n, así que ≈ 100 ejecuciones por ciclo. **Hora pico** por grupo: 8 mensajes del motor, 20 de entrada, 4 llamadas a Gemini y la ráfaga de retro (3 `POST` por persona, 5 personas = 15 `POST` en 2 min).

**Candado (cálculo, I):** en una ráfaga de *k* `POST`, el que va en la posición *j* espera *j · d*. Con 10 s pasan `10/d + 1`; con 30 s, `30/d + 1`. Con *d* = 2 s: 6 frente a 16. Que la retro de 3 personas fallara sugiere que *d* es mayor de unos 5 s o que había una llamada larga adelante ([Dato pendiente: *d*]).

| Grupos a la vez | Primer cuello de botella | Segundo | Qué hay que cambiar |
|---|---|---|---|
| **1–3** (MVP) | **Candado del backend:** la retro de un solo grupo de 4–6 personas ya puede pasar de 10 s (pasó con 3, n = 1) | Cupo de n8n: reloj de 5 min + 3 ciclos ≈ 288/día + 300 → alcanza hasta el pitch, se acaba hacia mediados de diciembre · I | Backend 2.14.1 (pendiente 74): candado de 30 s y Gemini fuera del candado. Reloj a 30 min al cerrar la convocatoria (ya era la regla: «mientras dure la convocatoria») |
| **10** | **Cupo de n8n:** 10 ciclos ≈ 1.000 + reloj ≥ 1.440/mes (a 30 min) → no cabe en Starter | Candado: ráfagas de varios grupos y `proponer_ia` de varios planes se cruzan; reloj recorre 10 planes en serie | Plan Pro (10.000 ejecuciones, 20 simultáneas); todo Gemini fuera del candado; reintento con espera en `retro.html` (un solo `POST` por persona); vuelta del reloj medida |
| **50** | **Backend en Apps Script + hoja de cálculo:** un `POST` a la vez no sostiene 50 ráfagas (con *d* = 2 s, 30 por minuto como máximo) y hay un tope de 30 ejecuciones simultáneas | Número único no oficial (un bloqueo apaga los 50 grupos); reloj en serie de más de 5 min; Gemini (RPM por confirmar); minutos humanos | Base de datos con escrituras por grupo en vez de candado global; cola de trabajos (reloj por evento, no por barrido); API oficial de WhatsApp; n8n Pro de 50 o Enterprise con modo cola; nivel de Gemini más alto |

## 3. MVP antes del corte del 11/12

**Lectura:** el parche real más el grupo del equipo, o 2–3 parches, es de riesgo bajo **si** se despliega el backend 2.14.1. Sin 2.14.1, el riesgo no está en cuántos grupos corren, sino en la retro de un solo parche: es probable que se caiga con 4 o más personas respondiendo a la vez, y la retro es el dato que alimenta las metas del piloto. El cupo de n8n se agota antes de fin de mes con el reloj a 5 min y, si hay más testers de los previstos, el mismo día del pitch (proyección abajo).

**Proyección del cupo (8/12, 14:50, Claude; cálculo, I).** Base: 338 de 2.500 el 8/12 a las 11:00 (V, José). Supuestos: reloj a 5 min = 288 ejecuciones al día; unas 100 por parche y ciclo (§2); unas 30 al día de pruebas del equipo; con testers activos, `reloj_auto` no apaga el reloj (`recorrido_grupos` lleno), así que no ahorra hasta que la convocatoria cierre. Se corrige con el contador de «Usage» de n8n ([Dato pendiente: lectura del 9/12]).

| Escenario | Parches (MVP + testers) | Uso al corte (11/12, 3:00) | Se agota |
|---|---|---|---|
| A · reloj a 5 min sin cambio | 1 + 4 (rec.L6) | ≈ 1.690 | **≈ 13/12, tarde** |
| A2 · igual, con el doble de testers | 1 + 8 | ≈ 2.090 | **≈ 12/12, mañana (día del pitch)** |
| A3 · como A, sin pruebas del equipo | 1 + 4 | ≈ 1.610 | ≈ 14/12, madrugada |
| B · reloj a 30 min desde el corte | 1 + 4 | ≈ 1.690 | ≈ 21/12 (más tarde si `reloj_auto` lo apaga sin trabajo) |
| C · reloj a 30 min desde el 13/12 | 1 + 4 | ≈ 1.690 | ≈ 15/12 |
| D · plan Pro (10.000 al mes) | cualquiera | — | No se agota en diciembre |

Al 100 %, n8n pausa los flujos activos hasta el reinicio del mes (I, foro). Lectura: el MVP y el pitch caben solo si la convocatoria no pasa de unos 6 parches o si el reloj vuelve a 30 min en el corte. Decidido (José, 8/12): techo de 12 parches de testers con Starter; si hace falta más data, plan Pro. El reloj vuelve a evaluarse el 10/12 en la noche, al llevar `reloj-auto` v0.2 a n8n.

**Ajuste mínimo (backend 2.14.1, pendiente 74), para un frente de construcción de Claude:**

> Abre el frente «backend 2.14.1 · candado» (motor). Lee `ESTADO.md` §0, la fila 74 y `n8n/CAPACIDAD.md` §3. En `backend/Codigo_Piloto.gs`: (1) `waitLock(30000)` en `doPost`; (2) en `proponerIA_` y `redactarIA_`, leer lo necesario con el candado, soltarlo, llamar a `gemini_`, volver a tomarlo y escribir solo si el plan sigue en el mismo estado (si cambió, devolver `ok: false, error: 'plan_cambio'` sin escribir); (3) si el candado vence, devolver `{ ok: false, error: 'ocupado', reintentar: true }` en vez del texto de Apps Script. QA: `node backend/qa/qa_backend.js` con casos nuevos para los tres puntos. Sube «backend 2.14.1» (encabezado, CHANGELOG, `ESTADO.md` §1). No toques n8n ni la consola.

**Pasos para José, después:** pegar en Apps Script y «Nueva versión» (sin hojas nuevas, así que no hace falta `probarMontaje()`) · antes de lanzar el plan del parche real, mirar el contador de «Usage» en n8n · después del corte, decidir el reloj (30 min) o el plan Pro.

No hace falta prompt para Gemini: el MVP no pide cambios en n8n.

## 4. Prueba de carga sin personas (ficticia, n = 0)

| Banco | Qué hace | Qué mide | Costo | ¿Antes del corte? |
|---|---|---|---|---|
| **C1 · Backend** | Copia del proyecto de Apps Script con una hoja ficticia; un script de Node manda ráfagas de *k* = 3, 6, 12, 18 y 30 `POST` (`retro`, `evento`) con y sin un `proponer_ia` adelante, en 2.14.0 y en 2.14.1 | *d* por acción, % de candado vencido, p50 y p95 de espera | 0 USD y unas 5 llamadas a Gemini; unas 2 h (José despliega la copia en 30 min) | Solo si sirve como QA de 2.14.1; si no, después |
| **C2 · Relay** | Salida y filtro locales con Evolution simulado (como `prueba-b3-servidor.js`), 10 y 50 grupos × 20 mensajes | Tiempo hasta vaciar la cola, orden por grupo, picos hacia Evolution | 0 USD; 1 h de Claude; nada sale a WhatsApp | Sí, fuera del camino crítico; mejor después |
| **C3 · n8n** | Flujo de prueba aparte («Carga · espera 20 s», con webhook), 10 disparos a la vez | Cola FIFO, «x/5 active», si las subejecuciones cuentan | **10 ejecuciones del cupo**; 20 min | Sí |
| **Gemini** | Leído el 8/12 (§1): el pico de TPM ya llegó al 41 % del límite; RPM y RPD tienen margen | RPM, TPM y RPD de `gemini-3.8-flash` | 5 min | Hecho |

Lo que no se hace: ráfagas sobre los flujos reales del motor (gastan cupo y mandan a WhatsApp) ni pruebas de volumen con el número de Sintonía (riesgo de bloqueo).

## 5. Para el pitch: uso de la inversión

Fórmula: «automatizamos un servicio que primero corre a mano». El MVP enseñó dónde se rompe al pasar de uno a muchos grupos; la inversión paga esos cambios.

| Lo que enseñó el MVP | Uso de la inversión | Etapa | Costo |
|---|---|---|---|
| Un número no oficial es un punto único de falla | API oficial de WhatsApp: hasta 80 mensajes por segundo por número; Groups API con grupos de hasta 8 participantes (cabe un parche de 3 a 6), abierta a cuentas oficiales (OBA) e invitación por enlace, como el respaldo del relay. Entre los tipos de mensaje la documentación no lista encuestas: hay que rediseñar el voto · V (documentación de Meta) | 10 → 50 | [Dato pendiente: precio por mensaje en grupos] |
| El backend en hoja de cálculo atiende un `POST` a la vez | Base de datos y servidor propios (escrituras por grupo) | 10 → 50 | [Dato pendiente] |
| El reloj barre todos los planes cada pocos minutos | Colas y relojes por evento | 10 → 50 | [Dato pendiente] |
| 2.500 ejecuciones al mes no dan para 10 grupos | n8n Pro: 50 € al mes (pago anual), 10.000 ejecuciones y hasta 50 simultáneas · V; después Enterprise o autoalojado | 3 → 10 | 50 €/mes · V |
| Gemini degrada a plantilla cuando se satura | Nivel más alto de Gemini y presupuesto por grupo | 10 → 50 | [Dato pendiente: precio de `gemini-3.8-flash`] |
| Quien atiende escala con los grupos | Turnos de atención: la métrica es minutos humanos por plan | Todas | [Dato pendiente: minutos de E1.5] |

## 6. Implicaciones

- **JTBD:** el trabajo de quien organiza («que el plan se concrete sin perseguir a nadie») se rompe si el motor falla justo en la retro o el día del plan; la capacidad es parte de la promesa, no solo un costo.
- **Matriz de oportunidades:** lo institucional (Comunidades y marca blanca) pide 10–50 grupos a la vez; no se ofrece hasta tener API oficial y backend propio. La suscripción Personal cabe en la infraestructura actual (1–3 grupos).
- **Siguiente fase:** backend 2.14.1 antes del parche real; después del corte, reloj a 30 min o Pro, C1–C3 y las cifras pendientes (*d*, RPM de Gemini, precios) para que el «uso de la inversión» del pitch lleve números.

## Fuentes

- Google, *Quotas for Google Services* (Apps Script): https://developers.google.com/apps-script/guides/services/quotas
- Google, *Class Lock* (Apps Script): https://developers.google.com/apps-script/reference/lock/lock
- n8n, *Pricing*: https://n8n.io/pricing/ · *Cloud concurrency*: https://docs.n8n.io/manage-cloud/concurrency
- Google, *Gemini API rate limits*: https://ai.google.dev/gemini-api/docs/rate-limits
- Meta, *Throughput* (WhatsApp Cloud API): https://developers.facebook.com/documentation/business-messaging/whatsapp/throughput
- Meta, *Groups API*: https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/
- Comunidad de n8n (qué pasa al agotar las ejecuciones; no es documentación oficial): https://community.n8n.io/t/total-execution-limits/92273
