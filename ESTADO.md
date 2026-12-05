# Estado del proyecto · 4 dic 2026

Piloto en WhatsApp con parches que ya existen en Cali. **E1** (WhatsApp + mago): una persona opera todo desde la consola. **E1.5** (WhatsApp automatizado, valor interno `E2`): n8n interpreta, decide, redacta y envía; una persona entra solo con HUMANO o un error. E1.5 es el producto; el «aprueba y pega» del 24/10 era un Mago de Oz en la entrega, no la definición.

**Formato:** solo el presente, un hecho en un solo lugar y cada hecho con su fecha y su fuente. Lo hecho sale de aquí y queda en [`CHANGELOG.md`](CHANGELOG.md). Detalle en `estado/` (motor, decisiones y el resto). Versión anterior a este formato: `git show 5001e96:ESTADO.md`.

## 0. En corto · leer esto primero

> Tope: 250 palabras y 10 viñetas (`tools/revisar-estado.py`). El detalle vive en `estado/`: aquí solo el presente y un puntero.

- **Norte de la semana (dec. equipo, 30/11):** cerrar E1 con los hallazgos de Cali antes del 2/12 y correr E1.5 con un grupo real esta misma semana. Pitch el 12/12.
- **Versiones:** frontend 2.17.0 (solo visual; las mediciones se separan por `consola_version`) · backend 2.12.0 desplegado (1/12); 2.13.0 sin desplegar (70) · aviso v2-2026-11 publicado; v3 aprobado por Néstor (29/11), sin publicar.
- **Dónde estamos:** no hay resultados con personas reales. Cali confirmó el grupo de E1 (28/11); fecha del encuentro `[Dato pendiente]`. Motor de E1.5 en n8n e igual al repo con los ajustes del 3/12, interruptores apagados (Gemini; verificación técnica, n = 0). → `estado/motor.md`
- **Camino crítico:** Cali (3) → cerrar E1 (31, 28) → pruebas del equipo (62) → ensayo de crear grupo (63) → migración del número (51) → aviso v3 (40) → grupo real de E1.5. → §4 «Ahora»
- **Decidir esta semana:** frase del contexto temporal en el aviso v3 (65, Néstor) · regla de seguir o parar (25). Decididos el 3/12: d3.3 (mínimo de 10), desempate de 2 h y plan 1 al crear el grupo (49).
- **Reglas fijas:** metas, descarte, métricas por fase y parada de E1.5 (40 %), escritas antes de los datos. Desde el 4/12 (José, post-datos) el modo prueba cuenta. → `estado/decisiones.md`, `docs/metricas-por-fase.md`
- **Riesgo de la semana:** poco margen antes del pitch; la pausa y la parada son la red. Un error visible del motor cuesta más confianza.

## 1. Versiones

Qué trae cada versión (antes §2): `CHANGELOG.md`.

| Componente | Versión | Estado |
|---|---|---|
| Frontend (consola, panel, participantes) | **2.17.0** (29/11, noche) | Solo visual sobre la 2.16.0 (24/11): capa de marca `piloto/assets/marca.css` en todas las páginas, titulares en Graphik Semibold, barra superior y textura. Rompe el congelamiento por decisión del equipo (José). Encuesta de cierre con precio para todo el parche (aprobada por Néstor) |
| Backend (Apps Script) | **2.12.0**, desplegado el 1/12 (José) · **2.13.0** en el repo (4/12), sin desplegar | 2.13.0: lista de espera con indicativo de país (4/12; el registro y la landing usan `piloto/assets/indicativo.js`, Colombia por defecto) · acción pública `feedback_abierto` con su hoja (para `piloto/opina.html`) y el panel con los grupos en modo prueba dentro (dec. José, 4/12); con SEQ y SUS iguales a la encuesta de cierre; QA 152 ✓. Desplegar: pegar, `probarMontaje()` (hoja nueva) y «Nueva versión». 2.12.0: sobre la 2.11.0 (29/11, tag `backend/v2.11.0`): `view=miembros_relay` en `reclutando` solo da a quien organiza (ola.D8; QA 148 ✓). Motor de E1.5: `view=motor`, `crear_plan` y `cerrar_reclutamiento` del motor. Disposición a pagar por persona y plan (`wtp`). `AVISO_VERSION` = `v2-2026-11`. `CUPO_ABIERTO` no existe: el backend asume «no» (lista de espera) |
| Motor E1.5 (n8n Cloud) | Construido y verificado técnicamente (n = 0) | Versiones por archivo y por flujo: `estado/motor.md` §1 |
| Conector de WhatsApp (Evolution API) | 2.3.8, desde el 26/11 | Hostinger (Brasil), HTTPS. Webhook con los 5 eventos (incluye `MESSAGES_UPDATE`); descifra los votos de las encuestas que manda el motor (28/11). El número de prueba **no** es el de Sintonía: se cambia con `n8n/PROTOCOLO-migracion-numero.md` (pendiente 51). La llave está solo en las credenciales de n8n y en el gestor del equipo. Trae Baileys 7.0.0-rc.9, expuesto a CVE-2026-48063 (suplantación de mensajes; pendiente 53, `n8n/SEGURIDAD-conector.md`). Desde el 28/11 (23:11) corre la imagen parchada `sintonia/evolution-api:2.3.8-s1` (s1-c, parche y script en `n8n/conector/`), con las pruebas del README §3 pasadas (n = 1; el voto, con el flujo de prueba) |
| Servicio de eventos (Baileys) | v0.1 (28/11) | En el repo (`n8n/eventos/`), sin vincular a ningún número. Baileys 7.0.0-rc14. Solo crea eventos en grupos permitidos y cuenta respuestas con seudónimo |
| Home (sintonia.my) | Generado (`tools/home.py`) | Menú desde `home.json` y este archivo. `sintonia.my/decks` y `/equipo`; 5 toques en el glifo en celular. Falta probarlo en un teléfono real (pendiente 1) |
| Tablero de frentes | Generado (29/11) | `sintonia.my/tablero`, con `tools/tablero.py` y `tools/tablero-html.py` en cada cierre (paso 3.4b de «sintonia-wow»). Desde el 29/11 muestra el roadmap en 8 etapas y 19 épicas por frente, con lo ya hecho de cada una: un pendiente que sale de esta tabla pasa a «hechas» de su épica en `tools/tablero-curado.json`. Cada pendiente lleva épica y nivel de innovación |
| Repositorio | Público, excepción documentada | `docs/seguridad-repo.md`: escaneo de secretos, protección de push y `main` protegida, activos (API, 24/11). Licencia opción C (`aud.D1`). Falta conectarlo como carpeta del Proyecto (pendiente 16) |
| Tags | 69 anotados | Congelamiento: `piloto/v2.16.0` y `backend/v2.10.0` sobre `2a81fd3`; `backend/v2.11.0` (29/11) |
| Inventario | Hoja del piloto | `probarMontaje()` corrido el 27/11. Línea «Ubicaciones»: `[Dato pendiente: pegarla aquí]` |

**Último QA completo** (23/11, frontend 2.10.0 · backend 2.9.1, `tools/qa/correr.sh todo`): backend 105/105 · recorrido 57/57 · consola 26/26 · ola A 21/21 · E2E 67 OK, 0 graves, 2 conocidos · contraste y axe sin fallas. Los QA anteriores están en `CHANGELOG.md`.
## 3. Implicaciones para las otras etapas

§3.1 (motor): `estado/motor.md` §3.1. §3.2–3.5 (operación, métricas, privacidad y otras etapas): `estado/detalle.md`.

## 4. Pendientes, en orden

Tres tramos. **Ahora** es el camino crítico de la semana (máximo 10 filas; lo revisa `tools/revisar-estado.py`). El home muestra los tres primeros abiertos. Fechas, frentes y notas viven en `tools/tablero-curado.json`. Lo hecho sale de aquí y queda en `CHANGELOG.md`. Una fila nueva: qué falta y dónde está el detalle, en 40 palabras o menos.

### Ahora · cerrar E1 y correr E1.5 con un grupo real (semana del 30/11)

| # | Pendiente | Bloquea | Quién | Frente |
|---|---|---|---|---|
| 1 | Ensayo con WhatsApp real, 28–29/11 (guion en el Proyecto). Antes, en iPhone y Android: Maps, «Falta un paso», 5 toques en el glifo, `/decks` y `/equipo` (si algo falla, anotar modelo y navegador). Después: «Empezar piloto real» | Cali (a más tardar 30/11) | Juan José; «Empezar piloto real», José | operacion |
| 3 | Grupo de Cali confirmado (28/11). Falta la fecha del encuentro (a más tardar el 30/11; se confirma el 29/11) y quién activa el modo piloto. Encuesta actual | Cali | Katherine | operacion |
| 31 | **Cerrado el 5/12 (dec. José):** E1 se cierra sin la hoja de hallazgos de Cali; los hallazgos dejan de bloquear y el feedback se recoge en E1.5. Las metas de E1 no se leen. Abre la migración (51) | E1.5 y pitch | Katherine y José | investigacion |
| 28 | Aplicar las reglas a los resultados (30/11). Hoja para llenar en `claude/hallazgos-e1-cali.md` (Proyecto, 28/11, noche): fases, metas, descarte y lo que va a Néstor | Pitch | Katherine y José | investigacion |
| 62 | Ola del 29/11, tarde: publicada en n8n (30/11) e igual al repo en los nodos Code (n = 0); `SW · Reloj` sin publicar. Grupo del equipo fuera de la pausa (1/12, 22:01). Ajustes de nodo devueltos (68, cerrado el 2/12: Gemini y Claude; huella con ajustes, 354 de 354 en los 22 flujos que los tienen, n = 0). Falta: bloques 2 y 4. Recorrido: `claude/prueba-e15-recorrido.md` | E1.5 con personas | José; pruebas, Claude por el navegador | motor |
| 63 | Ensayo de crear grupo con el equipo: `n8n/PRUEBA-grupos.md` (grp.V1–grp.V4 y grp.T1–T8); guía para el teléfono con quién hace qué en `docs/prueba-grupos.html` (29/11, noche). grp.V3 decide si B sigue con gente real; con grp.V1–grp.V2 se fija `relay.D3` | E1.5 con personas | José y Kathe (Néstor y Juan José si faltan teléfonos) | motor |
| 51 | Migración al número de Sintonía con `n8n/PROTOCOLO-migracion-numero.md`. **5/12:** E1 cerrado, 2 grupos de E1 con despedida, 4.1–4.3 hechos (instancia `sintonia` creada sin historial, webhook 5/5); el QR falló: WhatsApp no deja vincular dispositivos al número. Se reintenta antes del MVP (G4, a más tardar el 8/12); la PdC corre en el número de prueba (dec. José). Al migrar: 4.4 en adelante y §5 completo. m4 espera el aviso v3 | E1.5 con personas | Equipo; ejecución, José con Claude | motor |
| 40 | Después de cerrar E1: publicar el aviso v3 (§3.4). Néstor lo aprobó el 29/11 (d5); con la opción A de ética (29/11); listo en la rama `aviso-v3` (frontend 2.18.0, 3/12). Antes de fusionar: OK de Néstor a los 3 bloques nuevos, lo `[Por validar]` y cómo acepta la v3 quien aceptó la v2 | E1.5 | Equipo, con Claude | motor |
| 70 | Feedback abierto: desplegar el backend 2.13.0 (`probarMontaje()` crea `feedback_abierto`) y después publicar `piloto/opina.html` (push a `main`). Enlace: `sintonia.my/piloto/opina.html` (`?o=` marca el origen) | Feedback abierto | José | plataforma |

### Siguiente · antes del grupo real de E1.5 y del pitch

| # | Pendiente | Bloquea | Quién | Frente |
|---|---|---|---|---|
| 59 | Lo que aprobó Néstor (29/11) está construido. d3.3 = 10 en el repo y en n8n (3/12). Falta: `enviar_solo` del cruce de agendas (d4.5), `/asistencia` con aviso y si el pulso de E1.5 va a `pulso_mago`. Detalle: `estado/motor.md` §4 | E1.5 con personas | Equipo; Claude | motor |
| 65 | Contexto temporal (señales sin texto): decidido y construido el 29/11 en el repo, apagado (`n8n/agentes/contexto-temporal.md` v0.3, `senales.js` 68 ✓). Falta: la frase del aviso v3 (vuelve a Néstor), (importado y publicado con la tabla `e15_senales`, 30/11), encender `senales` en las pruebas del equipo y ampliar el Intérprete después de `prueba.P3` | E1.5 con personas | Equipo; Néstor (aviso v3) | motor |
| 44 | `prueba.P1` en el grupo del equipo (Kathe, `sintonia.my/docs/prueba-entrada.html`): «2» y HUMANO, pasos 13–18. Ya pasaron 1–12, 19 y 20; la bienvenida al entrar el número se ve con el primer grupo nuevo. Detalle: `estado/motor.md` §4 | E1.5 (`tramo.T1–T2`) | Kathe escribe; Claude lee la tabla | motor |
| 48 | Prueba de punta a punta, Ruta A (plantillas, sin agentes; `n8n/PRUEBA-E2E.md`). Falta: guion de W1 y eventos (§6), cierre automático de W3 en el grupo del equipo, `relay.D1`. Verificador independiente (3/12): sin bloqueos, 4 importantes (`n8n/qa/verificador-2026-12-03.md`); los 4 en n8n y revisados (3/12); falta comprobarlos en el grupo (`n8n/IMPORTAR-ajustes-3-12.md` §3). Crear grupo espera `grp.V1–V4`. Detalle: `estado/motor.md` §4 | E1.5 con personas | Claude | motor |
| 56 | Reloj, registro y parada (pasos 0–3 ✓). Intérprete v0.3 en n8n (3/12, Claude). P3 corrido 3 veces (3/12, ficticio, n = 0): `listo = false`, 32–36 de 44 iguales; 5–11 fallas de la llamada a Gemini en cada corrida (unos 13 s por llamada). Falta ver el error real (`n8n/CHANGELOG.md`); `interprete` sigue apagado. Falta: CV1 con 2 o más votantes, RL3, el contador de uso y sacar de la pausa el grupo del equipo. Detalle: `estado/motor.md` §4 | E1.5 con personas | Claude por el navegador | motor |
| 58 | Cambios de voto que no llegan con el grupo en pausa (PZ5). 1/12 (n = 1): 2 cambios en una encuesta vieja, después de sacar y volver a meter a la votante; el filtro los reenvió y no quedaron en `e15_entrada`. Hipótesis: la encuesta vieja o E15-00 sin salida en «Planes del grupo» (68). Falta repetirlo con una encuesta nueva después del 68. Detalle: `estado/motor.md` §4 | E1.5 con personas | José, con Claude | motor |
| 53 | CVE-2026-48063 en Evolution 2.3.8 (Baileys rc.9). s1-c **aplicado** el 28/11 a las 23:11 con las pruebas de `n8n/conector/README.md` §3 (n = 1). Falta: ver una encuesta del motor dejar fila en `e15_encuestas`, fijar la retención (§3.6 de la migración) y pasar a s1-a cuando salga una estable con Baileys rc12 | E1.5 con personas | José, con Claude | motor |
| 39 | Después de Cali: `n8n.I5`, sin historial en el conector y número dedicado (con el pendiente 51). Falta fijar qué es terminar el ciclo, el borrado y las variables (`n8n/PROTOCOLO-migracion-numero.md` §3.6). Detalle: `estado/motor.md` §4 | E1.5 | Equipo, con Claude | motor |
| 45 | `ag.F1`: `SW · Redactar` con `redactar.js` v0.6 en n8n (igual al repo, 30/11). «Resumen del Revisor» de `2235` leído: 15 de 15 malos rechazados, 1 de 3 buenos aprobados (n = 0). Falta: en Cali, anotar los textos del mago frente a la plantilla. Detalle: `estado/motor.md` §4 | E1.5 (`ag.F1–F2`) | Claude; Resumen del Revisor, José; nota de Cali, el mago | motor |
| 54 | `SW · Cruce de agendas` v0.2 (d7) conectado a W1 en n8n, inactivo; el mago lo aplica en Cali. Falta probar la entrada «Desde el motor» (con `conteos`) en el grupo del equipo. Detalle: `estado/motor.md` §4 | E1.5 con personas | Equipo (umbrales); n8n, Claude o Gemini | motor |
| 55 | W2, W4 y W5 v2 (`continuidad.js`) publicados en n8n (30/11, pendiente 62). Falta correr `tramo.T3` con el guion `n8n/PRUEBA-T3.md` (3/12: Config de prueba, 9 pasos, unos 30 min, dos teléfonos) | E1.5 con personas | Equipo, con Claude; editor, José | motor |
| 49 | `crear_plan` por el motor: el plan 1 nace al crear el grupo con los inscritos (dec. 3/12). W0 llama a W1 después de `/ingreso`, en n8n y apagado (3/12, Gemini). Falta probar que W1 da lo mismo por las dos entradas y encender `crear_plan_motor` en W0 y W1 | E1.5 sin tareas del equipo | Claude; quién dispara, equipo | motor |
| 50 | Recordatorio de aceptación (`SW · Aceptación`, máximo 3, `enviar_solo = false`): construido para salir solo (ola.D8); publicado el 30/11 (pendiente 62). En Cali, el mago se detiene en 3 y anota cuántos manda y cuándo. Detalle: `estado/motor.md` §4 | E1.5 con personas | Equipo | motor |
| 66 | `paso_por_e1` (sí/no) en la hoja `grupos` para cada parche de E1.5 (`n8n.N24`, ola.D7) | Lectura de E1.5 | Equipo | investigacion |
| 47 | Cuando `prueba.P1` pase y José lo confirme: ajustar los avisos (diseño del home y del tablero; aviso v3 con «una IA escribe y otra revisa») | — | Claude | motor |
| 25 | Regla de seguir o parar. Definiciones decididas (§0); falta la regla de salida (opciones al día en `claude/decidir-d33-y-25.md` §2; recomendada B) | Pitch | Equipo | investigacion |
| 27 | Canvas de 9 bloques con estatus, n y regla. Borrador en `claude/canvas-9-bloques.md` (4 variantes de pagadores); falta la revisión del equipo y ajustarlo después de Cali | Pitch | Katherine y José | investigacion |
| 29 | Diapositiva 5 (competir contra el plan que no pasa) y respuesta sobre Meta. Borrador en `claude/pitch-lecturas-29-30-32.md`; suma el argumento del grupo del plan de la reunión con Sebastián (`claude/reunion-sebastian-2026-12-01.md`, 1/12). Falta que José lo apruebe | Pitch | José | pitch |
| 67 | Pedirle a Néstor que invite a Sebastián a la sustentación del 12/12 (reunión del 1/12) | Pitch | José | pitch |
| 30 | Cuadro estratégico y ERIC en lugar de la tabla de soluciones parciales. Borrador en `claude/pitch-lecturas-29-30-32.md`; falta aprobarlo | Pitch | José y Katherine | pitch |
| 32 | «No hacer nada» en la matriz de oportunidades (hito del 4/12, no entrega). Borrador en `claude/pitch-lecturas-29-30-32.md`; falta aprobarlo | Pitch | Katherine y José | investigacion |
| 57 | Deck HTML para la sentada con Néstor (backlog, dec. equipo 28/11, noche; sigue aunque Néstor ya aprobó d3–d6, José, 29/11): hallazgos hasta el momento y las presentaciones (d3–d6 de `claude/nestor-d3-d6.md` y el aviso v3). Se construye antes de la reunión, en `decks/` con DS 3.0 y la capa de marca, sin datos de participantes | Reunión con Néstor | Claude, con el equipo | investigacion |

### Estacionado · no bloquea esta semana

| # | Pendiente | Bloquea | Quién | Frente |
|---|---|---|---|---|
| 10 | Ola 2 de la auditoría UI/UX (una guía en la consola, inscripción en 3 pasos): después de Cali | Siguiente fase | José | plataforma |
| 36 | Después de Cali: `n8n.N1–N27` en el orden del §9 de `n8n/GUIA-CONTINUACION.md`. Importado a n8n (bloque B apagado); falta probarlo en el grupo del equipo y pegar `n8n/snippets/` como plantilla de respaldo. Detalle: `estado/motor.md` §4 | E1.5 | Equipo, con Claude | motor |
| 38 | Relay de entrada y salida (`relay.R1–R8`, `relay.D1–D2`) instalado y apagado. B3 se adelanta a las pruebas del equipo, solo con el grupo del equipo (José, 30/11); B1, B2, B4 y B5 después de cerrar E1 con prueba y vuelta atrás; en B3, credencial y `FIRMA_CLAVE` en los `Config`. Detalle: `estado/motor.md` §4 | E1.5 | Equipo, con Claude | motor |
| 52 | `prueba.E1`: enviar un evento real con `n8n/eventos/` desde un número de repuesto, en un grupo de prueba, y revisar fecha, hora, lugar y conteo de respuestas en Android y iPhone (`n8n/eventos/README.md`). Si pasa, decidir si entra a E1.5 como segundo conector (aviso v3 y riesgo de dos conectores en un número). El camino del motor está en n8n y apagado (Gemini, 3/12): `SW · Enviar evento` publicado con `activo = false` y `SW · Respuestas al evento` en borrador; falta la prueba HTTP del webhook con `WEBHOOK_CLAVE` (José) | E1.5 con personas | José; Claude lee los resultados | motor |
| 60 | Archivar en n8n los flujos de prueba que ya no se usan (7 candidatos sin publicar; los bancos P2 y P3 se quedan). Solo orden: no bloquea nada | Orden del motor | José decide cuáles; Claude archiva | motor |
| 12 | Control de compromisos de los periodos 8 y 9: archivo interno al cierre | Maestría | José | investigacion |
| 16 | Feedback de `_archivo-2026-11-24/` ya en el Drive (27/11). Falta decidir qué se rescata (`INVENTARIO.md`) y conectar `Gemini dump/sintonia-piloto` como carpeta del Proyecto (pasos en `claude/casa-8-9-16.md`); `~/Desktop/sintonia-tags` y `~/sintonia-piloto` se pueden archivar | Orden del Mac | José | casa |
| 18 | Después del análisis: permisos mínimos en `home.yml`, acciones por SHA, lockfile de `tools/qa`, Dependabot, CodeQL, OpenSSF Scorecard, CHANGELOG por componente (`aud.D3`), reglamento de PI de Icesi (`aud.D1`) y buzón de rol (`aud.D2`). Opcional: `https://` y «su +1» en la descripción del repo | Calidad | José; auditoría, equipo con Claude | plataforma |

## 5. Lo que aún no hay

**No hay resultados del piloto.** Las metas son metas del equipo. Desde el 4/12 (José, después de ver datos de E1) los grupos en modo prueba cuentan en el panel y en el análisis, y se marcan; el feedback abierto (`piloto/opina.html`) es una fuente aparte.
