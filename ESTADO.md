# Estado del proyecto · 9 dic 2026

Piloto en WhatsApp con parches que ya existen en Cali. **E1** (WhatsApp + mago): una persona opera todo desde la consola. **E1.5** (WhatsApp automatizado, valor interno `E2`): n8n interpreta, decide, redacta y envía; una persona entra solo con HUMANO o un error. E1.5 es el producto; el «aprueba y pega» del 24/10 era un Mago de Oz en la entrega, no la definición.

**Formato:** solo el presente, un hecho en un solo lugar y cada hecho con su fecha y su fuente. Lo hecho sale de aquí y queda en [`CHANGELOG.md`](CHANGELOG.md). Detalle en `estado/` (motor, decisiones y el resto). Versión anterior a este formato: `git show 5001e96:ESTADO.md`.

## 0. En corto · leer esto primero

> Tope: 250 palabras y 10 viñetas (`tools/revisar-estado.py`). El detalle vive en `estado/`: aquí solo el presente y un puntero.

- **Norte de la semana (dec. equipo, 30/11; José, 8/12):** E1.5 con un grupo real y registro de la mayor cantidad de parches el 8 y 9/12; datos procesados el 10/12 en la noche. Pitch 12/12.
- **Versiones:** frontend 2.18.6 (precio también en `opina.html`) · backend 2.14.1 desplegado (8/12, José); 2.14.4 en el repo, sin desplegar (precio en `feedback_abierto`; trae la 2.14.3 y la 2.14.2) · aviso v3-2026-12 publicado el 6/12 (OK de Néstor).
- **Dónde estamos:** sin resultados con personas reales. E1 cerrado el 5/12 sin la hoja de Cali (dec. José; metas de E1 sin leer). Número de Sintonía en el motor desde el 6/12. **PdC demostrada el 6/12** (dec. José; PdC-0 a PdC-3, n = 1, verificación técnica). → `estado/motor.md`
- **Incidente (8/12, 19:00):** WhatsApp bloqueó el número por «spam». Envíos congelados (relay y n8n). Falta la revisión y decidir el plan B. → `estado/decisiones.md`
- **Camino crítico:** revisión del número → MVP (73) → corte de la evidencia 11/12, 3:00 a. m. → §4 «Ahora»
- **Techo (José, 8/12):** 12 parches de testers con el plan actual de n8n; si hace falta más data, plan Pro. → `n8n/CAPACIDAD.md` §3
- **Reglas del equipo:** se pueden mover para iterar (José, 7/12), con registro de fecha, quién y qué lo motivó. Sin parada del 40 % en el MVP. → `estado/decisiones.md`, `docs/metricas-por-fase.md`
- **Riesgo de la semana:** se materializó el del conector no oficial: sin número no hay MVP ni grupos de testers.

## 1. Versiones

Qué trae cada versión (antes §2): `CHANGELOG.md`.

| Componente | Versión | Estado |
|---|---|---|
| Frontend (consola, panel, participantes) | **2.18.6** (9/12) | 2.18.6: `opina.html` suma el paso del precio de `retro.html` (mismos textos, orden y validaciones; necesita backend 2.14.4). 2.18.5: `retro.html` sin enlace personal muestra la encuesta completa y la guarda en `retro_publica` (necesita backend 2.14.3). 2.18.4: en E1.5 la 4.ª autorización dice «una IA escribe y otra revisa; con HUMANO, una persona», como el aviso v3 (E1 igual); un solo texto de invitación, sin «nuestro +1» (pendiente 76). 2.18.3: la encuesta de cierre del recorrido no pregunta por el plan vivido; espera con el High-5 al enviar y reintento de `ocupado`. 2.18.2: vistas previas cuadradas de 400 × 400 (miniatura baja con el texto al lado) en `mapa/` y la encuesta de cierre. 2.18.1: vista previa propia en la encuesta de cierre (antes salía el ícono pixelado). 2.18.0: aviso de privacidad v3-2026-12 (`piloto/aviso.html`; la v2 en `piloto/aviso-v2.html`), con el OK de Néstor. 2.17.0 (29/11, noche): solo visual sobre la 2.16.0 (24/11): capa de marca `piloto/assets/marca.css` en todas las páginas, titulares en Graphik Semibold, barra superior y textura. Rompe el congelamiento por decisión del equipo (José). Encuesta de cierre con precio para todo el parche (aprobada por Néstor) |
| Backend (Apps Script) | **2.14.1**, desplegado el 8/12 (José); **2.14.4** en el repo, sin desplegar | 2.14.4 (9/12): `feedback_abierto` guarda el precio de `opina.html` en 8 columnas nuevas al final (sin precios ni preventa con «No»); QA 170 ✓. 2.14.3 (9/12): acción `retro_publica` y hoja nueva del mismo nombre (encuesta de cierre pública con precio; `probarMontaje()` al desplegar); QA 166 ✓. 2.14.2 (8/12): la vista `invitacion` devuelve `experimento`, para que `unirse.html` muestre la 4.ª autorización de su condición; QA 163 ✓. 2.14.1 (8/12): el candado de `doPost` se espera 30 s (antes 10), Gemini corre sin el candado y, si vence, la respuesta es `ocupado` con `reintentar`; QA 163 ✓ (pendiente 74). 2.14.0: cuando un parche de E1.5 queda completo, `registrar_` avisa a n8n (`SW · Crear grupo`, webhook con `MOTOR_HOOK_URL` y `MOTOR_HOOK_KEY`; solo el código del parche) y el correo «ya aceptaron todos» dice si el motor recibió el aviso (grp.G5, dec. José 7/12); QA 159 ✓. Verificado el 8/12 con el parche de prueba «Esta vez si que si» (n = 1, verificación técnica). 2.13.0 (6/12): lista de espera con indicativo y `feedback_abierto`. Historia: `CHANGELOG.md` |
| Motor E1.5 (n8n Cloud) | Construido y verificado técnicamente (n = 0) | Versiones por archivo y por flujo: `estado/motor.md` §1 |
| Conector de WhatsApp (Evolution API) | 2.3.8, desde el 26/11 | Hostinger (Brasil), HTTPS. Webhook con los 5 eventos (incluye `MESSAGES_UPDATE`); descifra los votos de las encuestas que manda el motor (28/11). El número de prueba **no** es el de Sintonía: se cambia con `n8n/PROTOCOLO-migracion-numero.md` (pendiente 51). La llave está solo en las credenciales de n8n y en el gestor del equipo. Trae Baileys 7.0.0-rc.9, expuesto a CVE-2026-48063 (suplantación de mensajes; pendiente 53, `n8n/SEGURIDAD-conector.md`). Desde el 28/11 (23:11) corre la imagen parchada `sintonia/evolution-api:2.3.8-s1` (s1-c, parche y script en `n8n/conector/`), con las pruebas del README §3 pasadas (n = 1; el voto, con el flujo de prueba) |
| Servicio de eventos (Baileys) | v0.1 (28/11) | En el repo (`n8n/eventos/`), sin vincular a ningún número. Baileys 7.0.0-rc14. Solo crea eventos en grupos permitidos y cuenta respuestas con seudónimo |
| Home (sintonia.my) | Generado (`tools/home.py`) | Menú desde `home.json` y este archivo. `sintonia.my/decks` y `/equipo`; 5 toques en el glifo en celular. |
| Tablero de frentes | Generado (29/11) | `sintonia.my/tablero`, con `tools/tablero.py` y `tools/tablero-html.py` en cada cierre (paso 3.4b de «sintonia-wow»). Desde el 29/11 muestra el roadmap en 8 etapas y 19 épicas por frente, con lo ya hecho de cada una: un pendiente que sale de esta tabla pasa a «hechas» de su épica en `tools/tablero-curado.json`. Cada pendiente lleva épica y nivel de innovación |
| Repositorio | Público, excepción documentada | `docs/seguridad-repo.md`: escaneo de secretos, protección de push y `main` protegida, activos (API, 24/11). Licencia opción C (`aud.D1`). Falta conectarlo como carpeta del Proyecto (pendiente 16) |
| Tags | 69 anotados | Congelamiento: `piloto/v2.16.0` y `backend/v2.10.0` sobre `2a81fd3`; `backend/v2.11.0` (29/11) |
| Inventario | Hoja del piloto | `probarMontaje()` corrido el 27/11. Línea «Ubicaciones»: `[Dato pendiente: pegarla aquí]` |

**Último QA completo** (23/11, frontend 2.10.0 · backend 2.9.1, `tools/qa/correr.sh todo`): backend 105/105 · recorrido 57/57 · consola 26/26 · ola A 21/21 · E2E 67 OK, 0 graves, 2 conocidos · contraste y axe sin fallas. Los QA anteriores están en `CHANGELOG.md`.
## 3. Implicaciones para las otras etapas

§3.1 (motor): `estado/motor.md` §3.1. §3.2–3.5 (operación, métricas, privacidad y otras etapas): `estado/detalle.md`.

## 4. Pendientes, en orden

Tres tramos. **Ahora** es el camino crítico de la semana (máximo 10 filas; lo revisa `tools/revisar-estado.py`). El home muestra los tres primeros abiertos. Fechas, frentes y notas viven en `tools/tablero-curado.json`. Lo hecho sale de aquí y queda en `CHANGELOG.md`. Una fila nueva: qué falta y dónde está el detalle, en 40 palabras o menos.

### Ahora · correr E1.5 con un grupo real (semana del 7/12)

| # | Pendiente | Bloquea | Quién | Frente |
|---|---|---|---|---|
| 73 | Detenido por el bloqueo del número (8/12, 19:00): revisión pendiente; plan B por decidir (E1 a mano o ruta oficial). | E1.5 con personas | José y Kathe, con Claude | motor |
| 74 | Candado del backend (retros simultáneas, `n8n/PRUEBA-recorrido.md` §5.3): backend 2.14.1 desplegado el 8/12 (José) y frontend 2.18.3 reintenta `ocupado`. Falta: repetir una retro con 3 o más personas a la vez | MVP: retros simultáneas | Equipo | motor |
| 38 | Relay: salida v0.3 y filtro v0.4 en uso (B3, 6/12); `relay.D1` hecho el 7/12 (`GRUPOS` = solo el grupo del equipo con su `g_…`, `PAUSA=0`) y `SW · Enviar a una persona` encendido. Falta: B1, B2, B4, B5 (`relay.D3`, sin grp.V2) y T12. Detalle: `estado/motor.md` §4 | E1.5 con personas | Equipo, con Claude | motor |
| 71 | Vistas previas en WhatsApp. **8/12, segunda vuelta (n = 1):** en Android no se ven las de los planes 2 y 3 y la de 1200 × 630 alarga la conversación; cambian a 400 × 400 (frontend 2.18.2, dec. José). Falta verlas en Android y iPhone; si en Android siguen sin salir, es la miniatura del conector (después del MVP, salvo decisión) | Mensajes de opciones y `/confirmado` de E1.5 | José, con Claude | motor |
| 72 | Recorrido acelerado con testers (`n8n/PRUEBA-recorrido.md`, guía `docs/guia-testers.html`). Segunda vuelta hasta `/retro` el 8/12 (n = 1). Falta: abrir la convocatoria hoy (mensajes en `claude/tareas-jose-2026-12-08.md` §2, Proyecto) y los puntos 3, 5 y 6 de la lista de chequeo de `/retro`. Encuesta pública con precio en `piloto/retro.html` (backend 2.14.3) y precio en `piloto/opina.html` (backend 2.14.4) | SEQ y SUS en volumen antes del corte | Equipo (José: W1) | motor |
| 76 | Textos de participantes (`claude/qa-copy-touchpoints-2026-12-08.md`, Proyecto): desplegar el backend 2.14.4 con `probarMontaje()` (trae la 2.14.3 y la 2.14.2; hoja `retro_publica` y columnas de precio en `feedback_abierto`) antes del próximo parche real (sin él, unirse muestra el texto de E1). Seis ajustes de plantillas (ítems 2–7), al descongelar | Parche real de E1.5 | Equipo, Néstor | plataforma |

### Siguiente · antes del grupo real de E1.5 y del pitch

| # | Pendiente | Bloquea | Quién | Frente |
|---|---|---|---|---|
| 75 | Capacidad de E1.5 (`n8n/CAPACIDAD.md`). `reloj-auto` v0.2 en n8n y **encendido** el 8/12 (RA1, RA2 y RA4 pasaron, n = 1; RA3 por prueba sin red). Falta ver el aviso de RA4 y la prueba de carga (`n8n/IMPORTAR-reloj-auto.md`) | 10 grupos y el pitch | Equipo, con Claude | motor |
| 59 | Lo que aprobó Néstor (29/11) está construido. d3.3 = 10 en el repo y en n8n (3/12). Falta: `enviar_solo` del cruce de agendas (d4.5), `/asistencia` con aviso y si el pulso de E1.5 va a `pulso_mago`. Detalle: `estado/motor.md` §4 | E1.5 con personas | Equipo; Claude | motor |
| 65 | Contexto temporal (señales sin texto): decidido y construido el 29/11 en el repo, apagado (`n8n/agentes/contexto-temporal.md` v0.3, `senales.js` 68 ✓). Frase del aviso v3 aprobada (6/12). Falta: (importado y publicado con la tabla `e15_senales`, 30/11), encender `senales` en las pruebas del equipo y ampliar el Intérprete después de `prueba.P3` | E1.5 con personas | Equipo; Néstor (aviso v3) | motor |
| 44 | `prueba.P1` en el grupo del equipo (Kathe, `sintonia.my/docs/prueba-entrada.html`): «2» y HUMANO, pasos 13–18. Ya pasaron 1–12, 19 y 20; la bienvenida al entrar el número se ve con el primer grupo nuevo. Detalle: `estado/motor.md` §4 | E1.5 (`tramo.T1–T2`) | Kathe escribe; Claude lee la tabla | motor |
| 48 | Prueba de punta a punta, Ruta A (`n8n/PRUEBA-E2E.md`). Guion de W1, cierre automático de W3 y desempate con plazo: **cubiertos por la PdC-1 y la PdC-2** (6/12, dec. José). Falta: §3.2 de `n8n/IMPORTAR-ajustes-3-12.md` (los dos necesitan el relay, 38) y §3.4 (W0 con `crear_plan_motor = false` no llama a W1). Crear grupo espera `grp.V1–V4` | E1.5 con personas | Claude | motor |
| 56 | Reloj, registro y parada (pasos 0–3 ✓). Intérprete v0.3 en n8n (3/12, Claude). P3 corrido 3 veces (3/12, ficticio, n = 0): `listo = false`, 32–36 de 44 iguales; 5–11 fallas de la llamada a Gemini en cada corrida (unos 13 s por llamada). Falta ver el error real (`n8n/CHANGELOG.md`); `interprete` sigue apagado. Falta: CV1 con 2 o más votantes, RL3, el contador de uso y sacar de la pausa el grupo del equipo. Detalle: `estado/motor.md` §4 | E1.5 con personas | Claude por el navegador | motor |
| 53 | CVE-2026-48063 en Evolution 2.3.8 (Baileys rc.9). s1-c **aplicado** el 28/11 a las 23:11 con las pruebas de `n8n/conector/README.md` §3 (n = 1). Falta: ver una encuesta del motor dejar fila en `e15_encuestas`, fijar la retención (§3.6 de la migración) y pasar a s1-a cuando salga una estable con Baileys rc12 | E1.5 con personas | José, con Claude | motor |
| 39 | `n8n.I5`, sin historial en el conector y número dedicado (con el pendiente 51). Falta fijar qué es terminar el ciclo, el borrado y las variables (`n8n/PROTOCOLO-migracion-numero.md` §3.6). Detalle: `estado/motor.md` §4 | E1.5 | Equipo, con Claude | motor |
| 54 | `SW · Cruce de agendas` v0.2 (d7) conectado a W1 en n8n, inactivo. Falta probar la entrada «Desde el motor» (con `conteos`) en el grupo del equipo. Detalle: `estado/motor.md` §4 | E1.5 con personas | Equipo (umbrales); n8n, Claude o Gemini | motor |
| 49 | `crear_plan` por el motor: el plan 1 nace al crear el grupo con los inscritos (dec. 3/12). W0 llama a W1 después de `/ingreso`, en n8n y apagado (3/12, Gemini). Falta probar que W1 da lo mismo por las dos entradas y encender `crear_plan_motor` en W0 y W1 **8/12:** la entrada «Desde el motor» de W1 creó el plan 1 del parche de prueba y el 8/12 a mediodía el plan 2 (dos corridas manuales con `crear_plan_motor = true` solo en el borrador; n = 1) | E1.5 sin tareas del equipo | Claude; quién dispara, equipo | motor |
| 50 | Recordatorio de aceptación (`SW · Aceptación`, máximo 3, `enviar_solo = false`): construido para salir solo (ola.D8); publicado el 30/11 (pendiente 62). En la PdC-2 (6/12) no se corrió: `enviar_solo` necesita el relay de salida (38). Detalle: `estado/motor.md` §4 | E1.5 con personas | Equipo | motor |
| 66 | `paso_por_e1` (sí/no) en la hoja `grupos` para cada parche de E1.5 (`n8n.N24`, ola.D7) | Lectura de E1.5 | Equipo | investigacion |
| 47 | Cuando `prueba.P1` pase y José lo confirme: ajustar los avisos (diseño del home y del tablero; aviso v3 con «una IA escribe y otra revisa») | — | Claude | motor |
| 27 | Canvas de 9 bloques: aprobado con ajustes (José, 8/12; `claude/tareas-jose-2026-12-08.md` §7). Falta actualizar las 3 reglas viejas en `claude/canvas-9-bloques.md` y llevarlo al deck | Pitch | Katherine y José | investigacion |
| 29 | Diapositiva 5 (competir contra el plan que no pasa) y respuesta sobre Meta. Borrador en `claude/pitch-lecturas-29-30-32.md`; suma el argumento del grupo del plan de la reunión con Sebastián (`claude/reunion-sebastian-2026-12-01.md`, 1/12). Aprobado con ajustes (José, 8/12; `claude/tareas-jose-2026-12-08.md` §7). Falta llevarlo al deck | Pitch | José | pitch |
| 67 | Pedirle a Néstor que invite a Sebastián a la sustentación del 12/12. Borrador del correo en `claude/tareas-jose-2026-12-08.md` §5 (Proyecto); falta enviarlo desde el correo de José | Pitch | José | pitch |
| 30 | Cuadro estratégico y ERIC en lugar de la tabla de soluciones parciales. Aprobado con ajustes (José, 8/12; `claude/tareas-jose-2026-12-08.md` §7). Falta llevarlo al deck | Pitch | José y Katherine | pitch |
| 32 | «No hacer nada» en la matriz de oportunidades (hito del 4/12, no entrega). Aprobado: la fila sí, la columna después del pitch (José, 8/12). Falta llevarlo al deck | Pitch | Katherine y José | investigacion |
| 57 | Deck HTML para la sentada con Néstor (backlog, dec. equipo 28/11, noche; sigue aunque Néstor ya aprobó d3–d6, José, 29/11): hallazgos hasta el momento y las presentaciones (d3–d6 de `claude/nestor-d3-d6.md` y el aviso v3). Se construye antes de la reunión, en `decks/` con DS 3.0 y la capa de marca, sin datos de participantes | Reunión con Néstor | Claude, con el equipo | investigacion |

### Estacionado · no bloquea esta semana

| # | Pendiente | Bloquea | Quién | Frente |
|---|---|---|---|---|
| 10 | Ola 2 de la auditoría UI/UX (una guía en la consola, inscripción en 3 pasos)| Siguiente fase | José | plataforma |
| 36 | `n8n.N1–N27` en el orden del §9 de `n8n/GUIA-CONTINUACION.md`. Importado a n8n (bloque B apagado); falta probarlo en el grupo del equipo y pegar `n8n/snippets/` como plantilla de respaldo. Detalle: `estado/motor.md` §4 | E1.5 | Equipo, con Claude | motor |
| 52 | `prueba.E1`: enviar un evento real con `n8n/eventos/` desde un número de repuesto, en un grupo de prueba, y revisar fecha, hora, lugar y conteo de respuestas en Android y iPhone (`n8n/eventos/README.md`). Si pasa, decidir si entra a E1.5 como segundo conector (aviso v3 y riesgo de dos conectores en un número). El camino del motor está en n8n y apagado (Gemini, 3/12): `SW · Enviar evento` publicado con `activo = false` y `SW · Respuestas al evento` en borrador; falta la prueba HTTP del webhook con `WEBHOOK_CLAVE` (José) | E1.5 con personas | José; Claude lee los resultados | motor |
| 12 | Control de compromisos de los periodos 8 y 9: archivo interno al cierre | Maestría | José | investigacion |
| 16 | Feedback de `_archivo-2026-11-24/` ya en el Drive (27/11). Falta decidir qué se rescata (`INVENTARIO.md`) y conectar `Gemini dump/sintonia-piloto` como carpeta del Proyecto (pasos en `claude/casa-8-9-16.md`); `~/Desktop/sintonia-tags` y `~/sintonia-piloto` se pueden archivar | Orden del Mac | José | casa |
| 18 | Después del análisis: permisos mínimos en `home.yml`, acciones por SHA, lockfile de `tools/qa`, Dependabot, CodeQL, OpenSSF Scorecard, CHANGELOG por componente (`aud.D3`), reglamento de PI de Icesi (`aud.D1`) y buzón de rol (`aud.D2`). Opcional: `https://` y «su +1» en la descripción del repo | Calidad | José; auditoría, equipo con Claude | plataforma |

## 5. Lo que aún no hay

**No hay resultados del piloto.** Las metas son metas del equipo. Desde el 4/12 (José, después de ver datos de E1) los grupos en modo prueba cuentan en el panel y en el análisis, y se marcan; el feedback abierto (`piloto/opina.html`) es una fuente aparte.
