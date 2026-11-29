# Estado del proyecto · 28 nov 2026

Piloto en WhatsApp con parches que ya existen en Cali. **E1** (WhatsApp + mago): una persona opera todo desde la consola. **E1.5** (WhatsApp automatizado, valor interno `E2`): n8n interpreta, decide, redacta y envía; una persona entra solo con HUMANO o un error. E1.5 es el producto; el «aprueba y pega» del 24/10 era un Mago de Oz en la entrega, no la definición.

**Formato:** solo el presente, un hecho en un solo lugar y cada hecho con su fecha y su fuente. Lo hecho sale de aquí y queda en [`CHANGELOG.md`](CHANGELOG.md). Versión extensa hasta el 27/11: `git show 1c1426e:ESTADO.md`.

## 0. En corto · leer esto primero

- **Versiones:** frontend **2.16.0** y backend **2.10.0** (24/11, congelados en `piloto/v2.16.0` y `backend/v2.10.0`). Aviso de privacidad **v2-2026-11** publicado.
- **Dónde estamos:** Cali confirmó el grupo para E1 (28/11); la fecha del encuentro se confirma el 29/11. Ensayos con WhatsApp real en curso. **No hay resultados con personas reales.**
- **Calendario:** ensayo 28–29/11 · Cali, encuentro a más tardar el 30/11 · «cerrar E1» se define el 3/12 · pitch el 12/12. El 4/12 no es entrega (dec. equipo 27/11).
- **Reglas fijas (antes de los datos):**
  - Consola congelada desde el 26/11 hasta cerrar el análisis.
  - E1 primero. El motor se construye ya, pero E1.5 corre después de cerrar E1, con un grupo real y el aviso v3 publicado (dec. equipo 26–27/11).
  - Metas: 60 % de llegadas sobre quienes se apuntaron y la mitad de los parches con intención de repetir (mayoría de «Sí» en la encuesta de cierre; «Tal vez» no cuenta). Más de 2 preguntas de vuelta después del cierre = el cierre falló (A3). Se leen con al menos 2 parches por condición y la comparación es descriptiva (dec. equipo 27/11).
  - Descarte (dec. equipo 28/11, iguales en E1 y E1.5): un parche donde paga quien organiza **se incluye y se marca**. El equipo no interviene fuera de la consola (19/11); operar por la consola es la condición E1, y un contacto por fuera se marca. Un parche excluido **se reporta aparte**, no se borra ni cuenta como falla.
  - Métricas por fase (dec. equipo 28/11): diagnóstico sin umbral, salvo las metas y la parada. Convocatoria = se apuntaron / invitadas; acompañamiento con piso de seguridad (no se descarta nada en el piloto); el pagador único cae solo si la señal aparece en E1 y en E1.5. → `docs/metricas-por-fase.md`
  - E1.5 se para si el error supera el 40 % frente a lo ejecutado. Qué es error y sobre qué base: d3, valida Néstor.
- **E1.5 · automatización:** los mensajes salen sin aprobación previa y una persona entra con HUMANO o un error (dec. 26/11, noche). Desde el 27/11 va por tipo de mensaje: falta la tabla de qué sale solo (d4). Néstor dio luz verde el 27/11 (confirmada, José). A1–A6 quedan como diagnóstico del flujo manual, no como requisito. Detalle: §3.1 y pendientes 36–40, 44 y 45.
- **E1.5 · motor (28/11, n = 0):** `E15-00` v0.6 publicado el 28/11 (eventos al backend apagados, `backend_eventos = false`). Evolution 2.3.8 con un número personal del equipo como número de prueba (se cambia por uno dedicado antes del piloto; lo que sale de ese teléfono el motor lo ignora). `E15-00` activo con el grupo nuevo del equipo (`g_0a1b2c3d4e` en la descripción); `SW · Enviar`, `SW · Avisar revisor`, W0 y «SW · Errores del motor» publicados; W1–W5 inactivos. Probado hoy: flujo de errores, reloj de W2 con datos fijados, ensayo de voz y que sacar o agregar a otra persona ya no dispara la bienvenida (`entrada.js` v0.4, WhatsApp real, n = 1; falta verla salir cuando entra el número). **Encuesta nativa (28/11, n = 1, grupo del equipo, aprobada por Néstor):** `SW · Enviar` la manda por `sendPoll` y la guarda en `e15_encuestas`; `entrada.js` v0.5 lee cada voto ya descifrado (la selección de quien vota con su seudónimo y el conteo total): 4 de 4 cambios de voto de Kathe llegaron en orden. Falta usarla en W2–W3 (`n8n.N1`, `n8n.N15`). La encuesta que creó Kathe (paso 14) no dejó fila: según el código de Evolution, se descartó antes del webhook; se confirma en los registros del contenedor (pendiente 44). **W1 v2 (28/11, n = 0):** opciones con los textos y la secuencia de la consola 2.16.0, encuesta nativa y `publicar_plan` antes de enviar; guardado en n8n, inactivo y sin probar en el grupo (`n8n/motor/opciones.js`, 39 casos ✓). **E15-00 → backend (28/11, n = 0, publicado en n8n con `backend_eventos = false`):** «me apunto», «no puedo», «llegué» y «ya en casa» van a `evento` con `req_id`, apagado con `backend_eventos`; van sin `pid`, así que no suman a `n_apuntados` hasta decidir `relay.D1` (`n8n.N22`). Guion de W1 y eventos: `n8n/PRUEBA-E2E.md` §6 (pendiente 48). **Evento del grupo (28/11, n = 0):** Evolution no envía eventos; `n8n/eventos/` v0.1 los crea con Baileys como dispositivo aparte (17 de 17 ✓ sin WhatsApp, falta el envío real, pendiente 52). → `n8n/PRUEBA-E2E.md` §0.1–0.2 y §1
- **E1.5 · cierre de W3 y cruce de agendas (28/11, n = 0):** `n8n/motor/cierre.js` (W3 con los conteos completos, de Gemini, 14 de 14 ✓) y `n8n/motor/agenda.js` v0.1 (siete puertas, código fijo sin Gemini, ✓) en el repo y, desde el 28/11, en n8n e **inactivos** (Gemini por MCP, traspaso `2026-11-28-motor-importar-w3-agenda`): W3 actualizado en su lugar y `SW · Cruce de agendas` nuevo, con el sha de los 10 nodos Code igual al repo y la credencial del backend enlazada en W3. Sin probar en n8n; el cruce estuvo activo unos instantes al publicarlo (n8n 2.x activa al publicar) y se apagó; falta revisar en el editor las tablas `e15_encuestas` y `e15_entrada` de W3 y apagar «Available in MCP» si no debe quedar expuesto. → `docs/protocolo-cruce-agendas.md`, pendientes 48 y 54
- **E1.5 · agentes (28/11, n = 0):** `SW · Redactar` v0.2 en n8n, inactivo (Redactor `gemini-3.8-flash` → guardas → Revisor `gemini-3.1-pro-preview` → texto o plantilla de E1; `max_ms` 30 s en n8n, 10 s en el repo). Banco de 260 (28/11): 10 tipos válidos, ninguno ≤ 10 s (mediana 10,9–39,9 s), respaldo de 0 de 20 (`/opciones`) a 20 de 20 (`/ingreso`); 2 datos inventados frenados por el Revisor; un `\n` literal se escapó. Faltan el Revisor directo, `/en_casa`, `/retro` y parte de `/todos`: la clave devolvió «quota exceeded»; José confirma que hay cuota en AI Studio, así que la causa (límite por minuto o por día del modelo) está por confirmar. Por decidir `ag.F1-a–c` (`n8n/agentes/contrato.md` §7.1). → `n8n/CHANGELOG.md`, `n8n/PLAN-pruebas.md` §3.2
- **E1.5 · recordatorio de aceptación (28/11, n = 0):** textos aprobados por el equipo (`acep.M1–M4`: dos a quien organiza y dos que ella reenvía). En E1.5 lo hace una persona desde la consola hasta tener `view=motor` (`n8n.N27`) y el envío a una persona (`n8n.N18`). Pendiente 50 → `n8n/agentes/aceptacion.md`
- **Investigación y pitch (27/11):** borradores con opciones en el Proyecto para los pendientes 24–32 (reglas, canvas, pitch); falta que el equipo elija. JTBD: «quiero que conectar con los míos sea tan fácil como mandar un mensaje». Modelo de negocio en construcción; la disposición a pagar sale de las encuestas de cierre de E1 y E1.5.
- **Instrucciones del Proyecto v3.7 (28/11):** pegadas con la base de conocimiento §4, con las reglas del 27 y el 28/11. La v3.5 está en `claude/archivo.md`.
- **Casa:** convenciones de códigos en `docs/convenciones.md` (26/11). Repo público con licencia opción C y `main` protegida (24/11). Home y tablero (`sintonia.my/tablero`) se generan en cada cierre y son vistas: si no coinciden, manda este archivo. Vigilancia de sintonia.my cada 6 h (tarea programada de Claude). Gemini en tareas laterales (28/11): reglas en `GEMINI.md`, contexto privado en `.gemini/contexto/` (fuera del repo) y su trabajo entra solo por «Integra el traspaso de Gemini» → `docs/protocolo-gemini.md`. Desde el 28/11 (v1.1), Gemini puede tener acceso completo a n8n por MCP, con bloqueo `.gemini/n8n-en-uso.md` (`docs/protocolo-gemini.md` §3.1); la conexión funciona desde el 28/11: Gemini lista flujos y ya escribió en n8n (W3 y cruce de agendas, inactivos). Por MCP, publicar activa el flujo y no permite nombrar la versión: se publica desde el editor o se deja como borrador guardado.
- **Decisiones abiertas:** d2–d6 en `tools/tablero-curado.json` (d1 se cerró el 28/11: Cali confirmó). d3 y d4 van a Néstor la semana del 30/11. Migración del número (pendiente 51): `migracion.m1–m4` en `n8n/PROTOCOLO-migracion-numero.md` §1; `migracion.m1` (cuándo migrar) choca con §1 de este archivo, que pide un número dedicado antes del grupo real de E1.5.
- **E1.5 · conector (28/11, n = 0):** CVE-2026-48063 en Baileys rc.9; recomendación s1-c. Imagen `sintonia/evolution-api:2.3.8-s1` construida en el VPS (con 4 GB de swap; sin swap, compilar reinició Evolution ≈ 15:57–16:04), **sin aplicar**: faltan los pasos 2–5 y las pruebas con WhatsApp real. Filtro de entrada (relay R2) desplegado: solo pasa a n8n lo del grupo del equipo (antes ≈ 1.370 avisos al día de un número personal frente a 2.500 ejecuciones al mes del plan). Sin una opción aplicada, E1.5 no corre con personas reales. → `n8n/conector/README.md`, `n8n/relay/filtro/README.md`
- **Bloqueos:** ninguno externo al 28/11. Los assets del POP (plantilla del tótem y logo vectorial de Icesi) ya los tiene el equipo y se cargan al abrir ese frente.
- **Frente siguiente:** Cali en E1 (pendientes 1 y 3). Después, E1.5 con un grupo real. Hasta entonces se presenta como «construido y verificado técnicamente» (n = 0).
- **Dónde está cada cosa:** código y guías en el repo · notas internas y borradores en el Proyecto · estado para liderazgo en el reporte ejecutivo semanal · forma de trabajo en `claude/wow-sintonia.md`.

## 1. Versiones

Qué trae cada versión (antes §2): `CHANGELOG.md`.

| Componente | Versión | Estado |
|---|---|---|
| Frontend (consola, panel, participantes) | **2.16.0** | En https://sintonia.my desde el 24/11. Encuesta de cierre con precio para todo el parche (aprobada por Néstor) |
| Backend (Apps Script) | **2.10.0**, desplegado el 24/11 | Disposición a pagar por persona y plan (`wtp`). `AVISO_VERSION` = `v2-2026-11`. `CUPO_ABIERTO` no existe: el backend asume «no» (lista de espera) |
| Motor E1.5 (n8n Cloud) | `entrada.js` v0.5 · `encuesta-enviar.js` v0.1 · `redactar.js` v0.2 (en n8n desde el 28/11, inactivo; `max_ms` 30 s) · `opciones.js` v0.1 (W1 v2) · `evento-backend.js` v0.1 (E15-00 v0.6 publicado el 28/11, con `backend_eventos = false`) (28/11) | 20 flujos, 6 activos (inventario de Gemini por MCP, 28/11, más `SW · Cruce de agendas` inactivo): `E15-00` (grupo nuevo del equipo), W0, `SW · Enviar` (con encuesta nativa), `SW · Avisar revisor`, «SW · Errores del motor» y «E1.5 · Prueba Evolution (ping)» (por apagar o justificar, José). Inactivos: W1–W5 (**sin probar contra el backend**; W3 con el cierre automático desde el 28/11), `SW · Cruce de agendas` v0.1, `SW · Redactar`, el banco de `prueba.P2`, «Ensayo · voz E1.5» y «Prueba · encuesta nativa». Tablas: `e15_entrada` (con `encuesta_id`, `votante`, `opciones`, `conteos` y `n_votantes`), `e15_grupos`, `e15_planes`, `e15_encuestas`, `e15_mensajes` y `e15_planes_prueba` (ficticia). Ver §3.1 |
| Conector de WhatsApp (Evolution API) | 2.3.8, desde el 26/11 | Hostinger (Brasil), HTTPS. Webhook con los 5 eventos (incluye `MESSAGES_UPDATE`); descifra los votos de las encuestas que manda el motor (28/11). El número de prueba **no** es el de Sintonía: se cambia con `n8n/PROTOCOLO-migracion-numero.md` (pendiente 51). La llave está solo en las credenciales de n8n y en el gestor del equipo. Trae Baileys 7.0.0-rc.9, expuesto a CVE-2026-48063 (suplantación de mensajes; pendiente 53, `n8n/SEGURIDAD-conector.md`). Imagen parchada `sintonia/evolution-api:2.3.8-s1`: parche y script en `n8n/conector/` (28/11), construida en el VPS el 28/11 (después de agregar 4 GB de swap: el primer intento se quedó sin memoria y reinició Evolution, Postgres y Traefik ≈ 15:57–16:04). Sin aplicar: el contenedor sigue en la imagen oficial |
| Servicio de eventos (Baileys) | v0.1 (28/11) | En el repo (`n8n/eventos/`), sin vincular a ningún número. Baileys 7.0.0-rc14. Solo crea eventos en grupos permitidos y cuenta respuestas con seudónimo |
| Home (sintonia.my) | Generado (`tools/home.py`) | Menú desde `home.json` y este archivo. `sintonia.my/decks` y `/equipo`; 5 toques en el glifo en celular. Falta probarlo en un teléfono real (pendiente 1) |
| Tablero de frentes | Generado (27/11) | `sintonia.my/tablero`, con `tools/tablero.py` y `tools/tablero-html.py` en cada cierre (paso 3.4b de «sintonia-wow»). Desde el 27/11, cada pendiente lleva su nivel de innovación (cimientos, núcleo, adyacente, transformacional) en `tools/tablero-curado.json` |
| Repositorio | Público, excepción documentada | `docs/seguridad-repo.md`: escaneo de secretos, protección de push y `main` protegida, activos (API, 24/11). Licencia opción C (`aud.D1`). Falta conectarlo como carpeta del Proyecto (pendiente 16) |
| Tags | 68 anotados | Congelamiento: `piloto/v2.16.0` y `backend/v2.10.0` sobre `2a81fd3` |
| Inventario | Hoja del piloto | `probarMontaje()` corrido el 27/11. Línea «Ubicaciones»: `[Dato pendiente: pegarla aquí]` |

**Último QA completo** (23/11, frontend 2.10.0 · backend 2.9.1, `tools/qa/correr.sh todo`): backend 105/105 · recorrido 57/57 · consola 26/26 · ola A 21/21 · E2E 67 OK, 0 graves, 2 conocidos · contraste y axe sin fallas. Los QA anteriores están en `CHANGELOG.md`.

## 3. Implicaciones para las otras etapas

Severidad: **Bloquea** (no se corre sin resolverlo) · **Validez** (se corre, pero E1 y E1.5 dejan de ser comparables) · **Ajuste**.

### 3.1 Motor E1.5 en n8n

E1.5 tiene que copiar la mecánica de E1 para que la comparación sea justa. Dueño de los códigos: `n8n/GUIA-CONTINUACION.md` (§7: `n8n.N1–N11`, 15/11; §8: `n8n.N12–N27`, 26/11).

- **Bloquean:** `n8n.N2` (textos de la consola: plantilla de respaldo y referencia del Redactor) · `n8n.N3` (ningún `[corchete]` al grupo; el revisor del 27/11 los halló en W0, W1 y W3) · `n8n.N16` (antes del grupo) · `n8n.N17` (textos de la consola 2.16.0) · `/ingreso` propio de E1.5 (la bienvenida de la consola dice que una persona revisa todo) · `n8n.N27` (sin `view=motor` el motor no lee disponibilidad, `pid` ni llegadas).
- **Validez:** `n8n.N1` (encuesta nativa y `decision` en `cerrar_plan`; el envío y la lectura de votos funcionan desde el 28/11 y W1 v2 ya manda la encuesta; falta que W3 cierre con los conteos completos) · `n8n.N5` (relojes de E1) · `n8n.N7` (backend listo en 2.7.1; falta deduplicar W1 por `plan_id` + ronda) · `n8n.N10` (por redefinir con d6: en E1.5 se mide a quien atiende escalamientos).
- **Ajuste:** `n8n.N4`, `n8n.N8`, `n8n.N9`. **Decisión abierta:** `n8n.N11` y `n8n.N19` (con d6: en E1.5 nadie revisa cada mensaje, así que se mide a quien atiende los escalamientos).
- **Guía del 30/10:** hechos `n8n.B2` (salvo `n8n.I5`), `n8n.B3–B4` (hay que recopiar los textos, `n8n.N2`), `n8n.I1` e `n8n.I2–I3`. `n8n.B5` (orden de W1) resuelto en W1 v2 (28/11). Abierto `n8n.I5`. Cancelados con el pivote del 27/11: `n8n.B1`, `n8n.I4`, `n8n.N6`, `n8n.N25` y `n8n.M3` (§9 de la guía).

### 3.2 Operación del piloto

| # | Implicación | Acción | Sev. |
|---|---|---|---|
| O1 | Guía y deck del monitor describen la consola 2.2.2 | Actualizar `docs/guias/onboarding-monitor.md` y `docs/deck-onboarding-monitor.html` antes del primer grupo real | **Bloquea** |
| O2 | `docs/protocolo-m2.md` describe E2 como web app | Marcarlo como superado | Ajuste |
| O3 | Cambiar la consola a mitad del piloto mezcla interfaces en los minutos humanos | Consola congelada en la 2.16.0; cada fila de medición guarda `consola_version` | **Validez** |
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
- **Aviso v3** (borrador en `claude/aviso-privacidad-v3-borrador.md`): nombra a n8n como encargado y a Google (Gemini) como proveedor del modelo, y dice que los mensajes salen sin revisión humana previa. Se publica **antes** del grupo real de E1.5.

### 3.5 Otras etapas

- **E3:** sin impacto. El mapa por etapas y la cola de mensajes se pueden reutilizar.
- **Pitch y KTH:** la medición de la consola es evidencia de Technology y del costo operativo. Ninguna cifra es resultado mientras el piloto no la tenga.

## 4. Pendientes, en orden

El home muestra los tres primeros abiertos. Fechas, frentes y notas viven en `tools/tablero-curado.json`. Lo hecho sale de esta tabla y queda en `CHANGELOG.md`.

| # | Pendiente | Bloquea | Quién | Frente |
|---|---|---|---|---|
| 1 | Ensayo con WhatsApp real, 28–29/11 (guion en el Proyecto). Antes, en iPhone y Android: Maps, «Falta un paso», 5 toques en el glifo, `/decks` y `/equipo` (si algo falla, anotar modelo y navegador). Después: «Empezar piloto real» | Cali (a más tardar 30/11) | Juan José; «Empezar piloto real», José | operacion |
| 3 | Grupo de Cali confirmado (28/11). Falta la fecha del encuentro (a más tardar el 30/11; se confirma el 29/11) y quién activa el modo piloto. Encuesta actual | Cali | Katherine | operacion |
| 25 | Regla de seguir o parar. Definiciones decididas (§0); falta la regla de salida (opciones en `claude/reglas-antes-de-los-datos.md`) | Pitch | Equipo | investigacion |
| 26 | Qué es error en E1.5 y sobre qué base (d3), y tabla por tipo de mensaje con dueño de cada carril (d4). Con agentes, las propuestas están en `n8n/PLAN-agentico.md` §3 (carriles datos, social, seguridad y entrada) y §5.2 (error = dato distinto al backend, salida con falla del Revisor o corrección de una persona; el respaldo a plantilla se cuenta aparte). Falta llevárselas a Néstor antes del grupo de E1.5 (`ag.F6`) | Pitch | Katherine y José | investigacion |
| 27 | Canvas de 9 bloques con estatus, n y regla. Borrador en `claude/canvas-9-bloques.md` (4 variantes de pagadores); falta la revisión del equipo y ajustarlo después de Cali | Pitch | Katherine y José | investigacion |
| 28 | Aplicar las reglas a los resultados (30/11) | Pitch | Katherine y José | investigacion |
| 29 | Diapositiva 5 (competir contra el plan que no pasa) y respuesta sobre Meta. Borrador en `claude/pitch-lecturas-29-30-32.md`; falta que José lo apruebe | Pitch | José | pitch |
| 30 | Cuadro estratégico y ERIC en lugar de la tabla de soluciones parciales. Borrador en `claude/pitch-lecturas-29-30-32.md`; falta aprobarlo | Pitch | José y Katherine | pitch |
| 31 | Qué cuenta como «cerrar E1» (d2), a más tardar el 3/12. Opciones en `claude/reglas-antes-de-los-datos.md` | Pitch | Katherine y José | investigacion |
| 32 | «No hacer nada» en la matriz de oportunidades (hito del 4/12, no entrega). Borrador en `claude/pitch-lecturas-29-30-32.md`; falta aprobarlo | Pitch | Katherine y José | investigacion |
| 4 | Imprimir la oleada 1 del POP (pines, stickers, tarjetas, volante). El equipo ya tiene la plantilla del tótem y el logo vectorial de Icesi (28/11); se cargan al abrir el frente | POP | Equipo | pop |
| 10 | Ola 2 de la auditoría UI/UX (una guía en la consola, inscripción en 3 pasos): después de Cali | Siguiente fase | José | plataforma |
| 36 | Después de Cali: `n8n.N1–N27` según el orden del §9 de `n8n/GUIA-CONTINUACION.md` (sin `n8n.B1`, `n8n.I4`, `n8n.N6`, `n8n.N25` ni `n8n.M3`, cancelados el 27/11; `n8n.N10`, `n8n.N11` y `n8n.N19` esperan d6) y pegar `n8n/snippets/` como plantilla de respaldo y referencia del Redactor | E1.5 | Equipo, con Claude | motor |
| 37 | Después del congelamiento, un backend nuevo para el motor: `view=motor` (`n8n.N27`) y `crear_plan` en `MOTOR_ACCIONES`, para que el motor cree el plan y elija las fechas sin tareas del equipo (`n8n/PRUEBA-E2E.md` §5) | E1.5 | Equipo, con Claude | motor |
| 38 | Filtro de grupos (R2) adelantado el 28/11 por el cupo de n8n: `n8n/relay/filtro/`, desplegado; falta ver pasar un mensaje real. Después de Cali: el resto del relay según `n8n/relay/SPEC.md` (`relay.D1–D2` al asegurar los flujos, `relay.D3` con los logs del mago). Sin aprobación humana antes de cada mensaje, el relay es el freno de salida: cubre la autenticación del webhook, el filtro de grupos, los reintentos y el apagado (`relay.R1–R8`) | E1.5 | Equipo, con Claude | motor |
| 39 | Después de Cali: `n8n.I5`, sin historial en el conector y número dedicado (hoy es un número personal; se hace con el protocolo del pendiente 51). El flujo de errores ya está en los flujos del motor salvo W0; la autenticación del webhook, los reintentos y el filtro de grupos van con el relay (pendiente 38) | E1.5 | Equipo, con Claude | motor |
| 40 | Después de Cali: publicar el aviso v3 (§3.4) | E1.5 | Equipo, con Claude | motor |
| 44 | `prueba.P1` en el grupo nuevo del equipo, escrita por Kathe desde su teléfono (`sintonia.my/docs/prueba-entrada.html`): «2» y HUMANO para comprobar el grupo y pasos 13–18. Los pasos 1–12 y 19 pasaron el 27/11; el 20 (sacar y volver a agregar no trae bienvenida) pasó el 28/11. La bienvenida al entrar el número se prueba con el primer grupo nuevo. Paso 14 (encuesta creada por Kathe, sin fila): buscar «Message ignored» o un error en los registros del contenedor a esa hora (`n8n/PRUEBA-E2E.md` §0.2, José); no bloquea, las encuestas del motor y sus votos sí llegan | E1.5 (`tramo.T1–T2`) | Kathe escribe; Claude lee la tabla | motor |
| 45 | `ag.F1`: decidir `ag.F1-a–c` (opciones en `n8n/agentes/contrato.md` §7.1); `SW · Redactar` v0.2 y el banco de 260 casos ya están en n8n (28/11); corrió el 28/11 (n = 0): 10 tipos válidos, ninguno ≤ 10 s, respaldo de 0 a 20 de 20 por tipo; la clave de Gemini se quedó sin cuota y faltan el Revisor directo, `/en_casa`, `/retro` y parte de `/todos` (`n8n/CHANGELOG.md`, `n8n/PLAN-pruebas.md` §3.2). Falta de `ag.F0`: en Cali, anotar los textos del mago frente a la plantilla | E1.5 (`ag.F1–F2`) | Claude; nota de Cali, el mago; credenciales, José | motor |
| 46 | Bienvenida de E1.5: para las pruebas, la de E1 sin «una persona del equipo revisa todo»; la transparencia sobre la IA va en el aviso v3, no en el grupo (José, 27/11). Falta confirmarla con el aviso v3 para personas reales (`n8n/agentes/bienvenida.md`) | E1.5 con personas | Equipo y Néstor | motor |
| 47 | Cuando `prueba.P1` pase y José lo confirme: ajustar los avisos (diseño del home y del tablero; aviso v3 con «una IA escribe y otra revisa») | — | Claude | motor |
| 48 | Prueba de punta a punta, Ruta A (con plantillas, sin agentes; `n8n/PRUEBA-E2E.md`). Hecho el 27/11: bienvenida de E1.5 en W0, credencial y freno de corchetes en `SW · Enviar`, respuesta y aviso desde E15-00, y **bienvenida automática** (eventos de grupo en Evolution, código del grupo en la descripción, tabla `e15_grupos`; W0 y `SW · Enviar` publicados). Decisión de José (27/11): lo automatizado reemplaza las tareas del equipo; formularios temporales solo como segunda entrada del mismo flujo, para quitarlos sin reescribir (`n8n/PRUEBA-E2E.md` §5); quedan en una persona solo crear el grupo de WhatsApp y HUMANO. W1 v2 listo el 28/11 (inactivo). Falta, sin tocar el backend: correr el guion de W1 y eventos (`n8n/PRUEBA-E2E.md` §6; E15-00 v0.6 con `evento` al backend, en el repo), decidir `relay.D1` (`pid` de los eventos, `n8n.N22`), cierre automático de W3 con los conteos completos en `decision` (`n8n/motor/cierre.js` y `n8n/flujos/w3-cierre-y-salida.json` en el repo, 14 de 14 ✓; en n8n inactivo desde el 28/11, sin probar) (los votos no van a `votar`, como en E1: `n8n/PRUEBA-E2E.md` §1.2), en la ronda 2 juntar lo que dijo el grupo como `restricciones` de `proponer_ia` (en E1 lo pega el mago), relojes cortos y verificador. Crear el plan y las fechas esperan el pendiente 37. Los pasos 7–8 esperan `view=motor` | E1.5 con personas | Claude | motor |
| 49 | Al abrir el backend (pendiente 37): apagar el formulario «Plan creado» de W1 y dejar solo la entrada automática (`crear_plan` por el motor y fechas con `view=motor`). Probar que W1 da lo mismo por las dos entradas antes de apagarlo | E1.5 sin tareas del equipo | Claude | motor |
| 50 | Recordatorio de aceptación (`acep.M1–M4`, aprobados el 28/11): decidir `d-acep.1–5` (tope, horario, nombre, uso en Cali y «nuestro +1 de confianza» de la invitación). En Cali, el mago anota cuántos recordatorios de aceptación manda y cuándo: la consola 2.16.0 no los registra en el backend. En E1.5 entra después del congelamiento, con `n8n.N27` y `n8n.N18` (`n8n/agentes/aceptacion.md`) | E1.5 con personas | Equipo | motor |
| 51 | Migración al número de Sintonía (el de E1) con `n8n/PROTOCOLO-migracion-numero.md`: decidir `migracion.m1–m4` (cuándo, grupos de E1, quién opera el teléfono, aviso v3) y ejecutarlo al cerrar E1. Hasta entonces se diseña y se prueba con el número de José (José, 28/11) | E1.5 con personas | Equipo; ejecución, José con Claude | motor |
| 52 | `prueba.E1`: enviar un evento real con `n8n/eventos/` desde un número de repuesto, en un grupo de prueba, y revisar fecha, hora, lugar y conteo de respuestas en Android y iPhone (`n8n/eventos/README.md`). Si pasa, decidir si entra a E1.5 como segundo conector (aviso v3 y riesgo de dos conectores en un número) | E1.5 con personas | José; Claude lee los resultados | motor |
| 53 | CVE-2026-48063 en Evolution 2.3.8 (Baileys rc.9). Antes del grupo real de E1.5: decidir `s1-a–c`; para s1-c, la imagen ya está construida en el VPS (28/11); falta cambiarla (pasos 2–5) y correr las pruebas de `n8n/conector/README.md` §3 | E1.5 con personas | José, con Claude | motor |
| 54 | `SW · Cruce de agendas` v0.1 (`docs/protocolo-cruce-agendas.md`, `n8n/motor/agenda.js`): importado inactivo en n8n el 28/11 (Gemini); falta conectarlo a W1 después de fijar los umbrales; antes de los datos, escribir los umbrales [Por decidir] (anticipación, piso del nivel 1, plazo del nivel 2) en `claude/reglas-antes-de-los-datos.md` y decidir si el mago lo aplica en Cali. Revisar la unidad de la «Pausa corta» de W1 | E1.5 con personas | Equipo (umbrales); n8n, Claude o Gemini | motor |
| 12 | Control de compromisos de los periodos 8 y 9: archivo interno al cierre | Maestría | José | investigacion |
| 16 | Feedback de `_archivo-2026-11-24/` ya en el Drive (27/11). Falta decidir qué se rescata (`INVENTARIO.md`) y conectar `Gemini dump/sintonia-piloto` como carpeta del Proyecto (pasos en `claude/casa-8-9-16.md`); `~/Desktop/sintonia-tags` y `~/sintonia-piloto` se pueden archivar | Orden del Mac | José | casa |
| 18 | Después del análisis: permisos mínimos en `home.yml`, acciones por SHA, lockfile de `tools/qa`, Dependabot, CodeQL, OpenSSF Scorecard, CHANGELOG por componente (`aud.D3`), reglamento de PI de Icesi (`aud.D1`) y buzón de rol (`aud.D2`). Opcional: `https://` y «su +1» en la descripción del repo | Calidad | José; auditoría, equipo con Claude | plataforma |

## 4.1 Prueba de Juan José (15/11, consola 2.7.0, n = 1, modo prueba)

Hallazgos resueltos en las consolas 2.7.1 y 2.7.3 (`CHANGELOG.md`, 15/11). Quedan abiertos:
- «Llegó» y «En casa» se ven al instante desde la 2.7.1. La causa exacta en la hoja está **por confirmar** si se repite.
- Desempeño del mago: la respuesta de Juan José se hizo con la escala anterior (confirmado el 27/11). Si se corrigió `tlx_desempeno` y `tlx_raw`: `[Dato pendiente]`.

## 4.2 Prueba externa (semana del 15/11, n = 1, modo prueba)

Hallazgos y prompts en `docs/prompts-mejoras-prueba-externa.md`; la ola A quedó en la consola 2.8.0 (22/11). Decisiones del 19/11 (P8c) vigentes: la próxima prueba es con Cali y el equipo observa sin intervenir; la disposición a pagar entra en las respuestas de los usuarios.

## 5. Lo que aún no hay

**No hay resultados del piloto.** Las metas son metas del equipo. Los grupos en modo prueba no cuentan en el panel ni en el análisis.
