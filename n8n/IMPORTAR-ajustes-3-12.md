# Importar los arreglos del 3/12 a n8n (pendientes 69, 49 y d3.3)

Lo hace Gemini por MCP o José en el editor. Antes: que no exista `.gemini/n8n-en-uso.md`; crearlo al empezar y borrarlo al terminar.
Va **después** de `IMPORTAR-interprete.md` (§2 y §2.1), o junto con él. Todo se copia del JSON del repo. Ningún interruptor se enciende: `salida_relay`, `crear_plan_motor` (W0 y W1), `redactar` e `interprete` siguen como están.
Estatus: verificación técnica (n = 0). Las pruebas del repo pasan, pero nada de esto corrió todavía en n8n ni en WhatsApp.

## 1. Qué cambió

| # | Qué | Por qué |
|---|---|---|
| 69 · 1 | `SW · Enviar mensaje` recibe `req_id`. W0, W1 y W3 lo mandan fijo por mensaje (plan, ronda, paso y orden; `/ingreso`, por grupo). Sin `req_id`, el respaldo sale de plan, paso, grupo y contenido, y ya no de la hora. Los HTTP al relay reintentan 3 veces | Hallazgo 1 del verificador: con `Date.now()` cada reintento traía un `req_id` nuevo y el 409 del relay nunca saltaba. Un «Retry» o un formulario enviado dos veces mandaba el mensaje dos veces |
| 69 · 3 | W3 (`cierre.js` v0.2): el desempate tiene plazo propio, **2 h desde que sale `/empate`** (relojes cortos: 2 min). Config `plazo_desempate_min = 120` | Hallazgo 3: el plazo se medía desde la encuesta original. Si el empate salía por plazo vencido, escalaba `sin_votos` cada 30 min y cerraba el plan con el primer voto del desempate |
| 49 | W0: después de `/ingreso`, llama a W1 «Desde el motor» y nace el plan 1. **Apagado** (`crear_plan_motor = false` en «Textos» de W0 y en la Config de W1) | Dec. equipo 3/12: el plan nace cuando el grupo ya está creado con los inscritos |
| d3.3 | `SW · Parada E1.5` · Config `minimo_acciones = 10` | d3.3 = A (dec. equipo 3/12). Con `d3 = nestor_29_11` es un valor válido: la parada sigue calculando |

## 2. Qué tocar

| Flujo | Nodos (copiar del repo) | Huella del nodo Code (exacta · lógica) |
|---|---|---|
| SW · Enviar mensaje (`flujos/sw-enviar-mensaje.json`) | «Entrada» (suma el campo `req_id`) · «Firmar (firma.js)» · «Firmar encuesta (firma.js)» · «Enviar al relay (/out)» y «Enviar encuesta al relay (/out)» (solo Settings: Retry On Fail, 3 intentos, 5000 ms) | Firmar `90072d3fdf · 1ff8d1e35f` · Firmar encuesta `5b1aae07b4 · c96ff48cf7` |
| W0 · Ingreso (`flujos/w0-ingreso.json`) | «Textos» (suma `crear_plan_motor = false`) · «Enviar /ingreso» (suma `req_id`) · **nuevos** «¿Crear el plan 1?» y «Crear el plan 1 (W1 · Desde el motor)», conectados después de «Enviar /ingreso» · Nota | — |
| W1 · Plan creado → opciones (`flujos/w1-plan-creado-opciones.json`) | «Armar mensajes» · «Enviar al grupo» (suma `req_id`) | Armar mensajes `829b3fe9b5 · 73ab9447d6` |
| W3 · Cierre y salida (`flujos/w3-cierre-y-salida.json`) | «Config» (suma `plazo_desempate_min = 120`) · «Decidir ronda» · «Enviar /confirmado», «Enviar /salida», «Enviar /empate» y «Enviar /horario» (suman `req_id`) | Decidir ronda `4387a7d9de · 6ddc1f3ac9` |
| W2, W4 y W5 | «Decidir» (y en W5, «Enlaces personales (continuidad.js)»): solo cambia el `cierre.js` que llevan dentro | W2 `2de1133e7d` · W4 `7ff222ab5f` · W5 `c487e2056a`, Enlaces `f01309b097` |
| SW · Parada E1.5 (`flujos/sw-parada.json`) | «Config»: `minimo_acciones` = `10` · Nota | — |

Huella: `node n8n/qa/huella.js <archivo>`. En «Entrada» de `SW · Enviar mensaje`, que no se pierda `encuesta` (ya estaba) al sumar `req_id`. En W0, «Crear el plan 1 (W1 · Desde el motor)» apunta a W1 (`I79tvrKvhyZr8rbo`), con «Wait for sub-workflow» apagado.

Publicar `SW · Enviar mensaje`, W0, W1 y `SW · Parada E1.5`. W2–W5 y W3 se publican con `tramo.T3` (como dice `IMPORTAR-resto.md`), salvo que ya estén publicados: en ese caso, publicar también.

## 3. Comprobar (en el grupo del equipo)

1. Un envío normal por `SW · Enviar mensaje` con `salida_relay = false` sale igual que hoy.
2. Con el relay de prueba: el mismo mensaje dos veces → 409 la segunda vez, un solo mensaje en el grupo (`relay/SPEC.md` T10).
3. W3 con relojes cortos y un empate: el desempate espera 2 min desde `/empate` y no cierra con el primer voto.
4. W0 con `crear_plan_motor = false`: después de `/ingreso` no llama a W1.

## Pendiente (no entra aquí)

- El camino directo a Evolution (`salida_relay = false`, el de hoy) no deduplica: Evolution no tiene `req_id`. Un «Retry» manual a mano todavía puede repetir un mensaje mientras el relay de salida esté apagado. Se cierra al encender el relay (pendiente 38), o con una columna `req_id` en `e15_enviados` si el equipo prefiere no esperar.
- Encender el plan 1 por el motor: primero probar que las dos entradas de W1 dan lo mismo (`IMPORTAR-resto.md`, fila 20), y después `crear_plan_motor = true` en W0 y en W1 a la vez.
