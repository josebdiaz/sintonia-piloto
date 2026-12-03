# Cobertura del motor E1.5 · códigos y tipos de mensaje (29/11/2026)

> Estado en el repo al cerrar el frente «construir el resto» (commits `9c897de`…`3522bec`). **Nada aquí está «hecho»**: «construido» = existe en el repo con su prueba sin red (n = 0); «visto en el grupo del equipo» = verificación técnica con WhatsApp real (n = 1), no resultado. E1.5 sigue «construido y verificado técnicamente» (n = 0).
> Estados: **construido** · **por una persona** (carril 3 o mientras algo no exista) · **espera backend** · **espera relay** · **fuera** (cancelado) · **por decidir**. Backend 2.11.0 desplegado el 29/11: ya nada espera el pendiente 37.

## 1. Códigos `n8n.N1–N27` (`n8n/GUIA-CONTINUACION.md` §7–§9)

| Código | Qué | Estado | Dónde |
|---|---|---|---|
| `n8n.N1` | Votar con la encuesta nativa | construido (votos vistos en el grupo del equipo el 28/11, n = 1) | `SW · Enviar` (`sendPoll`), `entrada.js` v0.8, `cierre.js` |
| `n8n.N2` | Textos de la consola como plantilla | construido (ampliado por n8n.N17) | `snippets/sintonia-e1.js` |
| `n8n.N3` | Ningún [corchete] sale | construido | `SW · Enviar`, `guardas.js`, relay.R5 |
| `n8n.N4` | Eventos `msg_*` por paso | construido | W2–W5 (`evento_msg`) |
| `n8n.N5` | Relojes de la consola | construido | `continuidad.js`, `SW · Reloj` (cada 30 min) |
| `n8n.N6` | Enlaces `wa.me` por persona | fuera (cubierto por n8n.N18) | — |
| `n8n.N7` | Ronda 2: deduplicar por plan + ronda | construido (resto.A6) | `w1.js` v0.2 · W1 |
| `n8n.N8` | Paradas completas | construido | `opciones.js` |
| `n8n.N9` | — | sin definición en la guía | — |
| `n8n.N10`, `n8n.N11` | Minutos y SUS de quien revisa | construido con d6 (minutos por escalamiento; sin SUS, d6.4) | `registro.js`, `pulso.js` |
| `n8n.N12` | Fechas concretas | construido: por formulario, por el cruce de agendas y, con `crear_plan` del motor, `SINTONIA.fechasPlan` sobre view=motor (resto.B4) | W1, `agenda.js`, `w1.js` |
| `n8n.N13` | Plazo para confirmar | construido | `cierre.js` (W3) |
| `n8n.N14` | Opciones en 4 líneas, un precio | construido (`/opcion_n` sin el «por qué», d4.2 = B) | `opciones.js` |
| `n8n.N15` | Mensajes bloqueados mientras votan | construido | W2, W3 |
| `n8n.N16` | Antes del grupo (crear el grupo, invitar) | crear el grupo: **construido** (29/11, tarde; B completo para el equipo, apagado; el ensayo `PRUEBA-grupos.md` decide si sigue con gente real); recordatorio de aceptación: construido para salir solo con acep.M1–M4 (`enviar_solo = false` hasta el relay v0.3 y el backend 2.12.0) | `SW · Crear grupo`, relay `grupo.mjs`, `SW · Aceptación` v0.2 |
| `n8n.N17` | Textos de la consola 2.16.0 y voz | construido (`/ingreso` con la frase de ética A, visto en W0) | snippets, W0 |
| `n8n.N18` | `/retro` con enlace personal | construido, apagado (`retro_al_grupo = false`); espera relay v0.2 (la fase B, paso 3, del pendiente 38). Hoy: por una persona | W5 + `SW · Enviar a una persona`, relay salida v0.2 |
| `n8n.N19` | Encuesta del mago por plan | construido (resto.A7): aviso con «Mago in» y NASA-TLX sin SUS; el formulario guarda en `e15_pulso` | W5, `SW · Pulso de quien atiende` |
| `n8n.N20` | `req_id` en cada escritura | construido (W1 con la ronda en el `req_id`) | todos |
| `n8n.N21` | `cerrar_plan` con la hora | construido | W3 |
| `n8n.N22` | Llegadas y «en casa» por persona | por encuesta nativa: construido (conteos); por `pid`: espera relay.D1 encendido (`relay_pid`) | W4, W5, `pid.mjs` |
| `n8n.N23` | Relojes cortos solo en modo prueba | construido (resto.A6): código en Config **y** modo prueba en view=motor | W1, `continuidad.js` v0.2, W3, `SW · Aceptación` |
| `n8n.N24` | Asignación de condición escrita antes | decidido (29/11): E1.5 abierta a quienes pasaron por E1, condición suficiente y no necesaria; se marca `paso_por_e1` | `GUIA-CONTINUACION.md` §8, pendiente 66 |
| `n8n.N25` | `SW · Aprobar` | fuera (27/11) | — |
| `n8n.N26` | Términos sensibles iguales | construido (`entrada.js`, `interprete.js` escalan sensible en código) | — |
| `n8n.N27` | `view=motor` | construido y desplegado en el backend 2.11.0 (29/11); lo leen W1, W5 y `SW · Aceptación` | backend |

## 2. Tipos de mensaje (`claude/nestor-d3-d6.md` §2.1, tabla d4)

| Mensaje | Estado | Nota |
|---|---|---|
| `/ingreso` | construido (visto en el grupo del equipo con la frase A) | W0 |
| `/opciones` | construido | W1; Redactor solo con `redactar = true` |
| `/opcion_1`–`/opcion_3` | construido | Siempre plantilla (d4.4, `redactar.js` v0.6) |
| `/encuesta`, `/dia` | construido | Encuesta nativa |
| `/agenda_franja`, `/agenda_cerca`, `/agenda_ronda` (niveles 0–2) | por una persona (`enviar_solo = false`, d4.5) | Salen solos cuando el equipo confirme los textos de Cali |
| `/agenda_organiza` (nivel 3) | por una persona | Siempre |
| `/horario` | construido (ola.D5, aprobado el 29/11), inactivo con W3 | Solo sin acuerdo en las franjas del formulario. Horas: mañana 9 a. m., tarde 4 y 5 p. m., noche 8 y 9 p. m., según la franja del plan (`horario.js`, 16 ✓). Encuesta de la consola, texto previo aprobado; recordatorio con conteo a las 2 h y persona a las 4 h |
| `/recordatorio` al grupo | construido | W2 |
| `/recordatorio` a una persona | por una persona | Podría ir por `SW · Enviar a una persona` después de la fase B, paso 3, del pendiente 38 `[Por decidir]` |
| `/empate` | construido | W3 |
| `/confirmado` × 3 | construido | Siempre plantilla (d4.4) |
| `/evento` | por una persona, con aviso (29/11); construido para salir solo, apagado (3/12) | W3 llama a `SW · Enviar evento` (`activo = false`: el mismo aviso de antes). Encendido, el servicio de eventos v0.2 crea el evento y `SW · Respuestas al evento` guarda los conteos. Espera `prueba.E1` (pendiente 52) y decisión del equipo. Importar: `IMPORTAR-evento.md` |
| `/asistencia` | por una persona, con aviso (ola.D6, 29/11); construido para salir solo si el evento falla, apagado (3/12) | Con `asistencia_sola = true` en `SW · Enviar evento`, sale por `SW · Enviar mensaje` con la encuesta de la consola («¿Van?» · Me apunto / No puedo) y avisa; si no, avisa como hoy |
| `/reprogramar` | por una persona | — |
| `/hoy` | construido | Siempre plantilla (d4.4) |
| `/salida` al grupo | construido | Siempre plantilla (d4.4) |
| `/salida` a una persona | por una persona | Como `/recordatorio` a una persona |
| `/checkpoint` | construido | Encuesta nativa |
| `/no_llega` | por una persona (d4.1) | W4 avisa con conteos |
| `/todos` | construido | W4 |
| `/en_casa` al grupo | construido | Solo plantilla (`redactar.js` v0.5) |
| «Ya en casa» faltante o «Todavía no» | por una persona | W5 avisa (piso de seguridad) |
| `/retro` · aviso al grupo | por una persona hoy (`retro_al_grupo = false`); construido para salir solo | Se enciende junto con `SW · Enviar a una persona` (fila 16 de `IMPORTAR-resto.md`) |
| `/retro` · enlaces personales | espera relay (la fase B, paso 3, del pendiente 38); hoy por una persona | resto.B2 construido |
| `/guardrail` | por una persona; el Intérprete (`ag.F3`) construido y apagado | `interprete = false` |
| Respuesta a SALIR | por una persona (d4.1) | E15-00 avisa |
| `/humano` y HUMANO | por una persona; HUMANO pausa el grupo | `SW · Pausa del grupo` (visto en el grupo del equipo, PZ3) |
| Errores y lo no clasificado | por una persona, con escalamiento y formulario | Con el Intérprete encendido, lo que entiende ya no escala. Con `senales = true` (29/11), lo que deja una señal del plan tampoco escala y el aviso lleva el resumen en conteos |
| Recordatorio de aceptación (`acep.M1–M4`, fuera de la tabla d4) | construido para salir solo (ola.D8, 29/11), apagado | A quien organiza por `SW · Enviar a una persona`; si no sale, avisa a una persona. Diferencia de texto declarada con E1 (consola 2.16.0) |
