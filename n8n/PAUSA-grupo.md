# Pausa por grupo · especificación v0.2 (28 nov 2026, noche)

> **v0.2 (28/11, noche): construida en el repo, apagada y sin importar** (§7). n = 0: verificación técnica sin red. v0.1 (28/11): borrador para el equipo. No toca la consola ni el backend. Sale de `migracion.m3` = (a) (equipo, José, 28/11): quien entra con HUMANO responde **desde el teléfono de Sintonía** y el motor se calla en ese grupo. Sin hosts, claves ni números: el repo es público.

## 0. En corto

Un interruptor por grupo, `e15_grupos.pausa`. Con la pausa puesta, **nada automático sale a ese grupo** (recordatorios, conteos, encuestas, cierres); lo que el grupo escribe se sigue leyendo y anotando. Los otros grupos siguen igual. Lo que no salió va a la persona en un aviso, con el paso y la hora, para que ella decida.

| Interruptor | Dónde | Alcance | Para qué |
|---|---|---|---|
| `e15_grupos.pausa` (este) | Data Table de n8n | Un grupo | Una persona habla por Sintonía en ese grupo |
| `envios_pausados` | Config de `SW · Enviar` | Todos los grupos | Migración del número, incidente del motor |
| `PAUSA=1` (relay.R7) | `.env` del relay | Toda la salida, sin pasar por n8n | Apagado de emergencia |

## 1. Por qué

El motor ignora lo que sale del propio número (`fromMe`, `entrada.js`). Si la persona del equipo escribe desde el teléfono de Sintonía, el parche lee «su +1», pero el motor no se entera: puede mandar el recordatorio o el conteo encima de lo que ella acaba de decir. Eso es lo que más confianza cuesta en E1.5 (riesgo «error visible del motor», instrucciones §5).

## 2. Cuándo se pone

| # | Disparo | Cómo | Estado |
|---|---|---|---|
| A1 | **A mano**, antes de escribir | Formulario de n8n «Pausa del grupo»: código del grupo (`g_…`), pausar o reanudar, alias de quien lo hace | Decidido (m3) |
| A2 | **Alguien escribe HUMANO** | E15-00 ya avisa (`pidio_humano`); además pone la pausa | Propuesta (`pausa.P1`) |
| A3 | **Sale un mensaje del teléfono de Sintonía que no mandó el motor** | E15-00 deja de ignorar ese `fromMe`: si el `id` no está en `e15_enviados`, lo escribió una persona → pausa | Propuesta (`pausa.P2`) |

A3 es la red por si la persona olvida A1. Para saber qué mandó el motor, `SW · Enviar` anota cada `key.id` que devuelve Evolution en una tabla nueva, `e15_enviados` (`id_mensaje`, `grupo_wa`, `paso`, `t`; sin texto; se borra a los 7 días). Como el eco del webhook puede llegar antes de esa fila, E15-00 espera 10 s antes de buscar el `id` [Por verificar con WhatsApp real].

## 3. Qué frena y qué no

| Qué | Con pausa |
|---|---|
| Todo lo que pasa por `SW · Enviar` hacia ese grupo (W0–W5, cruce de agendas, relojes de W2) | **No sale.** `SW · Enviar` responde `grupo_pausado` y manda a `SW · Avisar revisor`: grupo, paso y hora, nunca el texto completo de nadie |
| Pasos de seguridad (`/en_casa`, llegada, cualquier aviso con 123) | No salen solos tampoco, pero el aviso a la persona va **marcado como urgente** (piso de seguridad de las métricas por fase: no se descarta, se ajusta la forma) |
| Lo que escribe el grupo | Se sigue leyendo: votos y eventos se anotan en `e15_entrada` y van al backend como siempre |
| Escalamientos (`sensible`, `no_entendido`) | Siguen yendo a la persona |
| Mensajes a una persona (aceptación, `n8n.N18`) | No aplica: no van al grupo |

Al reanudar **no se reenvía nada solo**. El aviso de reanudar lista los pasos frenados y la persona elige cuáles mandar (desde la consola o pidiéndole al motor que siga). Reenviar en bloque mandaría mensajes viejos fuera de contexto.

## 4. Datos (columnas nuevas en `e15_grupos`)

| Columna | Valor |
|---|---|
| `pausa` | `true` / `false` (vacío = `false`) |
| `pausa_desde` | Hora ISO |
| `pausa_motivo` | `mano` · `humano` · `propio` |
| `pausa_por` | Alias de quien la puso (`mano`) o `motor` |

| `pausa_aviso` | Hora ISO del último aviso a la persona (v0.2: para el aviso cada 2 h) |
| `pausa_frenados` | Lista JSON de pasos frenados `[{ paso, t, urgente }]`, máximo 20; se vacía al reanudar (v0.2) |

Cada cambio de pausa deja una fila en `e15_entrada` (`accion` y `tipo: pausa`, `motivo` = `pausar:humano`, `reanudar:mano:95min`…, sin texto). Para saber de qué grupo es, `e15_entrada` necesita una columna nueva, **`grupo_id`** (el código `g_…`, no el JID). Así se reconstruye cuánto estuvo cada grupo en pausa.

Tabla nueva **`e15_enviados`**: `id_mensaje`, `grupo_wa`, `paso`, `t` (ISO UTC). Sin texto. `SW · Pausa del grupo` borra lo de más de 7 días.

## 5. Medición (cómo entra en la comparación con E1)

- Los minutos que la persona trabaja durante la pausa se anotan como siempre en «Mago in» (`n8n.N10`). El tiempo en pausa **no** es tiempo humano: es contexto.
- Cada pausa cuenta como una intervención para «mensajes sin intervención» de E1.5. Un mensaje frenado por la pausa no es un error del motor (no cuenta para la parada del 40 %, d3), pero se reporta.
- Las pruebas del equipo con la pausa son verificación técnica (n = 0).

## 6. Decisiones (equipo)

**Decidido (equipo, 28/11, noche):** `pausa.P1` = (a), `pausa.P2` = (a), `pausa.P3` = (a), las tres recomendaciones. Construida el 28/11 (noche) en el repo (§7).

| # | Pregunta | Opciones | Recomendación (Claude) |
|---|---|---|---|
| `pausa.P1` | ¿HUMANO pone la pausa sola? | (a) Sí · (b) No, solo avisa | **(a)**: si alguien pidió una persona, que el motor siga hablando suena a que nadie lo oyó |
| `pausa.P2` | ¿Un mensaje escrito a mano desde el teléfono de Sintonía pone la pausa? | (a) Sí, con `e15_enviados` · (b) No, solo A1 | **(a)**: cubre el olvido, que es el caso probable un día de plan |
| `pausa.P3` | ¿Cómo se quita? | (a) Solo a mano, con aviso a la persona cada 2 h mientras siga · (b) Vence sola a las N h | **(a)**: que el motor vuelva a hablar solo, sin que la persona sepa qué dijo ella, es el error que esto quiere evitar; el aviso evita que el plan muera por una pausa olvidada |

## 7. Piezas (construidas el 28/11 en el repo, n = 0; ninguna toca la consola ni el backend)

| # | Pieza | Dónde | Estado |
|---|---|---|---|
| 1 | Lógica pura: freno, cambio (idempotente, reanudar solo a mano), aviso al reanudar con los pasos frenados, aviso cada 2 h, formulario que solo acepta `g_…` | `motor/pausa.js` v0.1 · `motor/prueba-pausa.js` (33 de 33 ✓) | Hecho |
| 2 | `entrada.js` v0.7: HUMANO devuelve `pausa: 'humano'`; un texto propio en el grupo permitido devuelve `accion: 'propio'` (candidato), salvo el eco «🧪 Prueba ·» y los avisos «⚠️ Sintonía E1.5», que salen directo por Evolution | `motor/entrada.js` · `motor/prueba-entrada.js` (72 de 72 ✓) | Hecho |
| 3 | E15-00: «¿Pausa por HUMANO?» → `SW · Pausa del grupo`; «¿Mensaje propio?» → espera 10 s → «¿Lo escribió una persona?» (`id` que no está en `e15_enviados`) → `SW · Pausa del grupo`. Lo propio ya no se registra ni se responde | `motor/construir.py` → `E15-00-entrada.json` | Hecho, con `pausa_grupo = false` |
| 4 | `SW · Enviar`: después de «¿Hay grupo y mensaje?», lee `e15_grupos.pausa` → si frena, anota el paso en `pausa_frenados`, avisa (urgente si es de seguridad) y responde `grupo_pausado`. Cada texto enviado deja su `id` en `e15_enviados` | `motor/construir-pausa.py` (parche que se puede repetir) → `flujos/sw-enviar-mensaje.json` | Hecho, con `pausa_por_grupo = false` |
| 5 | `SW · Pausa del grupo`: entrada desde E15-00, formulario con usuario y clave, y reloj cada hora (aviso a las 2 h y borrado de `e15_enviados`) | `motor/construir-pausa.py` → `flujos/sw-pausa-grupo.json` | Hecho, inactivo |

Simulación de los nodos Code con datos ficticios: `node n8n/qa/simular-pausa.js` (8 de 8 ✓). `python3 n8n/qa/revisar-flujos.py`: 0 bloqueos.

### 7.1 Para encenderla (en este orden; con n8n libre)

1. **Tablas (editor, José):** en `e15_grupos`, las seis columnas de §4 (`pausa` booleana; las demás texto). En `e15_entrada`, `grupo_id` (texto). Tabla nueva `e15_enviados` (`id_mensaje`, `grupo_wa`, `paso`, `t`, todas texto).
2. **Importar (Gemini por MCP o José):** `SW · Pausa del grupo` nuevo, inactivo; copiar su id en los dos nodos «Pausar (…)» de E15-00 (`PEGAR_ID_SW_PAUSA`). Crear la credencial Basic Auth «Sintonia formulario pausa (basic)» y enlazar las Data Tables (`mode: list` sin valor, como en E15-00).
3. **`SW · Enviar`:** exportar el de n8n y compararlo con `git show dbef287:n8n/flujos/sw-enviar-mensaje.json`. Si solo cambian valores de Config o credenciales, importar el del repo encima (mismo flujo). Si cambió algo más, poner el exportado en esa ruta y correr `python3 n8n/motor/construir-pausa.py` sobre él.
4. **E15-00:** importar encima (es el activo del grupo del equipo); volver a poner en Config `grupos_permitidos`, `sal_votante` y lo demás que vive solo en n8n.
5. **Encender** `pausa_por_grupo = true` en `SW · Enviar` y `pausa_grupo = true` en E15-00, y correr PZ1–PZ8 (§8). `SW · Pausa del grupo` ya no tiene reloj propio: la llama `SW · Reloj` cada 30 min y `pausa.js` avisa cada 2 h mientras siga la pausa (superado por `reloj.R1`, 28/11, noche; orden de activación en `PARADA-y-RELOJ.md` §5.1).

## 8. Pruebas (grupo del equipo, número de prueba)

| # | Caso | Esperado |
|---|---|---|
| PZ1 | Pausa a mano y W2 manda un recordatorio | No sale; aviso `grupo_pausado` con el paso |
| PZ2 | Pausa en el grupo A | El grupo B recibe sus mensajes normal |
| PZ3 | Alguien escribe HUMANO (`pausa.P1` = a) | Pausa + aviso `pidio_humano` |
| PZ4 | La persona escribe desde el teléfono de Sintonía sin pausar (`pausa.P2` = a) | Pausa `propio` en ≤ 15 s; los mensajes del motor no la disparan |
| PZ5 | Con pausa, alguien vota | El voto queda en `e15_entrada` |
| PZ6 | `/en_casa` frenado | Aviso urgente |
| PZ7 | Reanudar | Lista de pasos frenados; nada se reenvía solo |
| PZ8 | Revisar `e15_entrada` y `e15_enviados` | Ningún texto ni número |

**Resultado (29/11, grupo del equipo, WhatsApp real, verificación técnica, n = 1):** PZ1 ✓, PZ2 ✓ (simulado con `pausa.js`, sin red), PZ3 ✓ (pausa en 5 s), PZ4 ✓ (el texto y la encuesta del motor no pausan; un texto a mano sí, con `propio`), PZ5 ✗ (los cambios de voto con pausa no llegaron; los textos sí; pendiente 58 de `ESTADO.md`), PZ6 ✓ (urgente), PZ7 ✓ (19 min, nada se reenvía) y PZ8 ✓. Los avisos al revisor por WhatsApp no se leyeron en estas pruebas.

Es el caso 5.9 de `PROTOCOLO-migracion-numero.md`. Sin red ya se ve la lógica de PZ1–PZ3, PZ6–PZ8 (`prueba-pausa.js`); con WhatsApp real falta todo, y en especial PZ4 (los 10 s de espera) y PZ5.

## Implicaciones

- **JTBD:** protege la *interacción* (durante): el parche oye una sola voz de Sintonía aunque detrás haya una persona.
- **Matriz de oportunidades:** baja el riesgo de que un error visible del motor cueste confianza; sube un poco el trabajo humano, que ya se mide en «Mago in».
- **Siguiente fase:** con n8n libre, los pasos de §7.1 y PZ1–PZ8 en el grupo del equipo, antes de la migración al número de Sintonía y del grupo real de E1.5.
