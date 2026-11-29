# Pausa por grupo · especificación v0.1 (28 nov 2026)

> Borrador para el equipo, n = 0. No toca la consola ni el backend. Sale de `migracion.m3` = (a) (equipo, José, 28/11): quien entra con HUMANO responde **desde el teléfono de Sintonía** y el motor se calla en ese grupo. Sin hosts, claves ni números: el repo es público.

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

Cada cambio de pausa deja una fila en `e15_entrada` (`tipo: pausa`, `motivo`, sin texto). Así se reconstruye cuánto estuvo cada grupo en pausa.

## 5. Medición (cómo entra en la comparación con E1)

- Los minutos que la persona trabaja durante la pausa se anotan como siempre en «Mago in» (`n8n.N10`). El tiempo en pausa **no** es tiempo humano: es contexto.
- Cada pausa cuenta como una intervención para «mensajes sin intervención» de E1.5. Un mensaje frenado por la pausa no es un error del motor (no cuenta para la parada del 40 %, d3), pero se reporta.
- Las pruebas del equipo con la pausa son verificación técnica (n = 0).

## 6. Decisiones (equipo)

**Decidido (equipo, 28/11, noche):** `pausa.P1` = (a), `pausa.P2` = (a), `pausa.P3` = (a), las tres recomendaciones. Falta construirla (§7).

| # | Pregunta | Opciones | Recomendación (Claude) |
|---|---|---|---|
| `pausa.P1` | ¿HUMANO pone la pausa sola? | (a) Sí · (b) No, solo avisa | **(a)**: si alguien pidió una persona, que el motor siga hablando suena a que nadie lo oyó |
| `pausa.P2` | ¿Un mensaje escrito a mano desde el teléfono de Sintonía pone la pausa? | (a) Sí, con `e15_enviados` · (b) No, solo A1 | **(a)**: cubre el olvido, que es el caso probable un día de plan |
| `pausa.P3` | ¿Cómo se quita? | (a) Solo a mano, con aviso a la persona cada 2 h mientras siga · (b) Vence sola a las N h | **(a)**: que el motor vuelva a hablar solo, sin que la persona sepa qué dijo ella, es el error que esto quiere evitar; el aviso evita que el plan muera por una pausa olvidada |

## 7. Piezas por construir (ninguna toca la consola ni el backend)

1. `entrada.js`: en `fromMe` de texto, devolver `accion: 'propio_humano_candidato'` (con `pausa.P2`) en lugar de ignorar; HUMANO devuelve además `pausa: true` (con `pausa.P1`).
2. E15-00: rama que espera 10 s, busca el `id` en `e15_enviados` y, si no está, pone la pausa y avisa.
3. `SW · Enviar`: después del filtro de `envios_pausados`, leer `e15_grupos.pausa` del grupo → `grupo_pausado`; después de enviar, anotar el `id` en `e15_enviados`.
4. Formulario «Pausa del grupo» (n8n Form Trigger) y aviso de reanudar con la lista de pasos frenados.
5. Aviso cada 2 h mientras siga la pausa (con `pausa.P3` = a).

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

Es el caso 5.9 de `PROTOCOLO-migracion-numero.md`.

## Implicaciones

- **JTBD:** protege la *interacción* (durante): el parche oye una sola voz de Sintonía aunque detrás haya una persona.
- **Matriz de oportunidades:** baja el riesgo de que un error visible del motor cueste confianza; sube un poco el trabajo humano, que ya se mide en «Mago in».
- **Siguiente fase:** el equipo decide `pausa.P1–P3`, se construyen las piezas de §7 con n8n libre y se corre PZ1–PZ8 antes del grupo real de E1.5.
