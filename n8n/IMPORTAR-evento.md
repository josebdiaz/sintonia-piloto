# Importar `/evento` y `/asistencia` del motor (3/12/2026)

> Para quien importa a n8n (Gemini por MCP). Construido por Claude en el repo el 3/12 (`motor/evento-grupo.js` v0.1, `motor/construir-evento.py`, servicio de eventos v0.2). **Todo queda apagado**: `activo = false` en `SW · Enviar evento`. Apagado, W3 hace lo mismo que hoy: al terminar `/confirmado` avisa a quien atiende con el mismo texto (ola.D6, 29/11: `/evento` y `/asistencia` los hace una persona mientras `prueba.E1` no pase). Nada aquí es resultado: verificación técnica sin WhatsApp (n = 0).
> Regenerar: `python3 n8n/motor/construir-todo.py --revisar`. Pruebas sin red: `node n8n/motor/prueba-evento-grupo.js` (22 ✓) y `cd n8n/eventos && npm run prueba` (20 ✓).

## 0. Qué faltaba y qué se construyó

| Mensaje (tabla d4) | Antes del 3/12 | Ahora en el repo | Encender |
|---|---|---|---|
| Crear el grupo (`n8n.N16`) | construido (`SW · Crear grupo`, publicado, `activo = false`) | sin cambios | con `PRUEBA-grupos.md` (pendiente 63) |
| `/evento` | por una persona (aviso de W3) | `SW · Enviar evento`: crea el evento por el servicio de eventos v0.2 | `prueba.E1` (pendiente 52) + decisión del equipo |
| `/asistencia` | por una persona (mismo aviso) | `SW · Enviar evento` la manda sola **solo si el evento falla** y `asistencia_sola = true` | decisión del equipo (la regla del 27/11 deja salir solas las encuestas; ola.D6 la dejó a una persona) |
| Conteo de respuestas al evento | — (el mago miraba el evento) | `SW · Respuestas al evento` guarda voy / no voy / tal vez en `e15_planes` | con el servicio de eventos en el servidor |

Lo que sigue **por una persona por decisión** (d4.1, aprobada por Néstor el 29/11) y no se construyó: `/reprogramar`, `/no_llega`, la respuesta a SALIR, `/agenda_organiza`, `/guardrail` y HUMANO. `/recordatorio` y `/salida` a una persona siguen `[Por decidir]` (llevan el nombre; espera la fase B, paso 3, del pendiente 38).

## 1. Antes de importar (lo hace José en el editor)

| Qué | Dónde | Detalle |
|---|---|---|
| 7 columnas nuevas en `e15_planes` (texto) | Data Table | **Hechas** (Claude en el editor, 3/12): `evento_id`, `t_evento`, `ev_voy`, `ev_no_voy`, `ev_tal_vez`, `ev_respondieron`, `t_ev_respuesta` (33 columnas en total) |
| Credencial «Sintonia eventos (x-clave)» | Header Auth | Nombre `x-clave`, valor = `CLAVE` del servicio de eventos. La crea José (Gemini no crea credenciales sin preguntar) |
| Credencial «Sintonia eventos aviso (header)» | Header Auth | Nombre `x-sintonia-eventos`, valor = `WEBHOOK_CLAVE` del servicio. Solo la usa `SW · Respuestas al evento` |
| Claves | solo en n8n y en el servidor | Nunca al repo ni al traspaso |

## 2. Orden (de las hojas hacia arriba)

Antes de escribir en n8n: revisar que no exista `.gemini/n8n-en-uso.md` y crearlo (tarea, hora, flujos). Cada publicación con nombre «gemini · evento-2026-12-03 · qué cambió». n8n no publica un flujo que llama a un subflujo sin publicar: por eso 1 va antes que 2.

| Orden | Flujo | Id en n8n | Archivo | Enlazar | Queda | Prueba manual (datos ficticios) | Pasa si |
|---|---|---|---|---|---|---|---|
| 1 | SW · Enviar evento | **nuevo** | `flujos/sw-enviar-evento.json` | «Sintonia eventos (x-clave)» · `Sintonia MOTOR_KEY (body)` · `e15_enviados`, `e15_planes` · subflujos `SW · Avisar revisor` (`vH5Q2DxwhLl7rP4p`) y `SW · Enviar mensaje` (`tI8cHPMw88jpu5XY`) | **Publicado con `activo = false`** (W3 lo pide publicado). `eventos_url` queda `PEGAR_URL_DEL_SERVICIO_DE_EVENTOS` | Correr a mano con datos fijados en «Desde W3»: `plan_id = pl_prueba00001`, `grupo_wa` vacío, `hora_encuentro = 2026-12-20 19:30`, `evento = {"titulo":"Plan de prueba"}` | Sale **un** aviso a quien atiende con el texto «… Toca /evento: crear el evento de WhatsApp …» (el mismo de hoy) y nada más |
| 2 | W3 · Cierre y salida | `FJWe5nW8N3D29QUi` | `flujos/w3-cierre-y-salida.json` | En «Evento del grupo (SW · Enviar evento)», cambiar `PEGAR_ID_SW___ENVIAR_EVENTO` por el id de 1. El resto, como está (no cambió ningún nodo Code) | Publicar (W3 está publicado desde el 30/11) | No hace falta correr W3: basta ver que el nodo reemplazó a «Avisar: /evento o /asistencia» y sale de la salida «done» de «Uno por uno» | Huella del §4 igual; en W3 solo cambió ese nodo |
| 3 | SW · Respuestas al evento | **nuevo** | `flujos/sw-respuestas-evento.json` | «Sintonia eventos aviso (header)» · `e15_planes` | **Borrador** (es un webhook: publicarlo lo deja escuchando). Se publica cuando el servicio corra en el servidor | Con el webhook de prueba: `POST` con la cabecera y `{"tipo":"respuesta_evento","evento_id":"PRUEBA0000000001","conteos":{"voy":1,"no_voy":0,"tal_vez":0}}`; luego sin la cabecera | 200 y, si una fila de prueba tiene ese `evento_id`, `ev_voy = 1`; sin cabecera, 403 de n8n. Con `{"tipo":"otro"}`, 400 |

«Available in MCP» (3/12): apagado en todos los flujos menos W3, que lo necesita para el paso 2. Los flujos nuevos lo traen encendido («MCP access for new workflows» sigue prendido en la instancia). Al terminar: avisar a Claude para apagarlo en W3, 1 y 3 (Configuración → MCP de la instancia → «Workflows enabled»; por MCP no se apaga), borrar `.gemini/n8n-en-uso.md` y dejar el traspaso `.gemini/traspasos/2026-12-03-motor-evento.md` con, por flujo, id, versión anterior y huella de cada nodo Code.

## 3. Encender (no ahora)

1. `prueba.E1` del servicio de eventos en el grupo del equipo (`eventos/README.md`, filas 1–9), con el servicio v0.2 en el servidor junto a Evolution: `HOST=0.0.0.0` solo dentro de la red de Docker, detrás del proxy con HTTPS; `GRUPOS_ARCHIVO` = el mismo archivo del relay; `WEBHOOK` = URL de producción de 3 y `WEBHOOK_CLAVE`.
2. Decisión del equipo que reemplace ola.D6 para `/evento` (y, aparte, si `/asistencia` sale sola cuando el evento falla).
3. En `SW · Enviar evento`: `eventos_url` y `activo = true`. Primero con el grupo del equipo (relojes cortos, `PARADA-y-RELOJ.md` §5.1, paso 4).

Vuelta atrás de cualquier paso: `activo = false` (vuelve el aviso de hoy) o restaurar en el historial la versión anotada antes de importar.

## 4. Huella de los nodos Code (`node n8n/qa/huella.js …`)

| Flujo | Nodo | exacta | lógica |
|---|---|---|---|
| SW · Enviar evento | Armar evento (evento-grupo.js) | `ac24adf842` | `1c586ff05f` |
| SW · Enviar evento | Leer respuesta (evento-grupo.js) | `f919556216` | `2c4a4d9b86` |
| SW · Enviar evento | Por qué no salió | `4b60710f04` | `e5c0da4fef` |
| SW · Respuestas al evento | Leer aviso (evento-grupo.js) | `1f93df06c8` | `61b51e6b11` |
| W3 · Cierre y salida | (sin cambios en nodos Code) | — | — |

## 5. Riesgos que abre (para `prueba.E1`)

- **Pausa del grupo:** el evento sale del mismo número por otro dispositivo. Si su id no llega a `e15_enviados` en 10–20 s, E15-00 pausa el grupo (pausa.P2). El flujo lo anota apenas el servicio responde; `prueba.E1` fila 8 lo comprueba.
- **Respuestas al evento en E15-00:** no se sabe si Evolution entrega las respuestas al evento como mensajes (y E15-00 las escalaría como «no entendido») `[Pendiente]`. `prueba.E1` fila 9.
- **Dos conectores no oficiales en un número** (riesgo de bloqueo `[Pendiente]`) y **un error visible del motor cuesta más confianza que uno del mago**: por eso se enciende primero con el grupo del equipo.
- **Comparabilidad:** el evento copia lo que hace el mago en E1 (mismos datos de `/evento`, sin hora de término); no cambia los textos de `/confirmado`. Si `/asistencia` sale sola, el tercer mensaje de `/confirmado` habla de un evento que no existe: igual le pasa al mago en E1 cuando no lo crea.
- **Privacidad:** el aviso v3 tiene que nombrar el servicio de eventos si pasa a E1.5. n8n solo guarda conteos.
