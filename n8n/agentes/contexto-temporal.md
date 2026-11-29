# Contexto temporal del grupo · señales sin texto (v0.3, 29/11/2026, n = 0)

> **Decidido (equipo, 29/11, tarde): opción A con las 5 recomendaciones del §8.** Construido en el repo, apagado (`senales = false` en E15-00), sin importar: `motor/senales.js` (banco de 57 frases, 68 ✓), rama en E15-00, lectura en W3 y en `horario.js` v0.2, borrado en el reloj (`SW · Pausa del grupo`) y al cerrar la votación (W3). Falta: la frase del aviso v3 con Néstor (§6) y la ampliación del Intérprete después de `prueba.P3`.

> Pedido del equipo (29/11, con ola.D4): el parche habla entre sí antes de decidir y el motor hoy lee **un mensaje a la vez, sin memoria**. Opciones comparadas en §9 (A señales, B ventana de texto, C resumen rodante). Este documento desarrolla **A**, la recomendada. Es diseño: nada construido, nada probado, sin datos. Lo que se decida va al aviso v3 antes del grupo real.

## 0. En corto

- **Una señal es un hecho del plan, no un mensaje.** «El sábado no puedo» deja `{ no_puede · día · sábado }` y el texto se olvida. Así funciona hoy la encuesta nativa: el voto queda, el mensaje no.
- **Vocabulario cerrado.** Solo se guarda lo que cabe en la lista del §2. Lo que no cabe no se guarda (y, si nadie lo entiende, escala como hoy).
- **La última manda.** Por persona y por tema queda una sola señal: si alguien dice «el sábado no» y luego «bueno, el sábado sí», queda «sí». Es un estado, no un historial.
- **Vence.** Al cerrar la etapa (votación, confirmación, día) o a las 24 h, lo que pase primero. Al terminar el ciclo del grupo se borra todo (aviso v3, borrador §4.1).
- **Sirve para decidir, no para escribir.** Las señales alimentan reglas de código (`/horario`, cruce de agendas, cuándo escalar) y conteos. Nunca le dan a Gemini texto libre sobre lugar, hora o precio (carriles de d4).

## 1. Qué problema resuelve (y cuál no)

| Situación en el chat | Hoy (sin memoria) | Con señales |
|---|---|---|
| «Yo el sábado no puedo» · «yo tampoco» | Dos `no_entendido` → escalan a una persona | Dos `no_puede · día · sáb`; el resumen dice «2 no pueden el sábado» |
| «Pero en la tarde sí» | Escala | `puede · franja · tarde`; `/horario` usa esto antes que el formulario |
| «Me da igual, yo me acomodo» | Escala | `flexible`: no cuenta en contra de ninguna opción |
| «Listo, de una» después de `/confirmado` | Escala o se ignora | `acuerdo`; no escala |
| «¿A qué hora era?» después del cierre | Escala | `pregunta · hora`; cuenta como pregunta de vuelta y avisa si pasa de 2 |
| «Me siento mal», «no sé dónde estoy» | Escala por sensible | **Igual que hoy:** escala sin dejar señal |

No resuelve: ironía, chistes, negociaciones largas con condiciones («si va Ana, voy»). Eso sigue escalando. El punto es bajar los escalamientos por charla normal, no entender todo.

## 2. La ficha: tabla `e15_senales`

Una fila por persona, tema y valor vigente. **Sin texto, sin nombre, sin número.**

| Columna | Qué | Ejemplo |
|---|---|---|
| `grupo_id`, `plan_id`, `etapa` | Dónde vale | `g_…`, `pl_…`, `votacion` |
| `votante` | Seudónimo con sal (el mismo de los votos, `entrada.js`); se borra con la fila | `v_3fa9…` |
| `tipo` | `puede` · `no_puede` · `prefiere` · `flexible` · `acuerdo` · `duda` · `pregunta` | `no_puede` |
| `tema` | `dia` · `franja` · `hora` · `opcion` · `zona` · `precio` · `plan` | `dia` |
| `valor` | Del vocabulario cerrado de su tema (abajo) | `sab` |
| `origen` | `codigo` o `interprete` | `codigo` |
| `t`, `vence` | Cuándo nació y cuándo se borra | ISO |

Vocabulario por tema (v1, todo lo demás se descarta):

| Tema | Valores | De dónde sale el vocabulario |
|---|---|---|
| `dia` | `lun`…`dom`, `entre_semana`, `finde`, fecha `AAAA-MM-DD` de las fechas del plan | Formulario de inscripción y `/dia` |
| `franja` | `manana`, `tarde`, `noche` | Formulario de inscripción |
| `hora` | `HH:00` en punto o media, entre 08:00 y 22:00 | `/horario` |
| `opcion` | `1`, `2`, `3` | `/opciones` (lo que no sea voto: «la 2 me suena») |
| `zona` | Las `macro_zona` del inventario (norte, sur, oeste…) | Inventario |
| `precio` | `bajo`, `medio`, `alto` (contra los rangos del inventario) | Inventario |
| `plan` | `si`, `no` (para `acuerdo` o `duda` sobre el plan en general) | — |

**Recomendado para v1: solo `dia`, `franja`, `hora`, `opcion` y `plan`.** `zona` y `precio` entran después de ver Cali: son los temas donde una señal mal leída cambia un lugar o un precio, el carril más delicado de d4.

## 3. De dónde salen las señales

1. **Código primero (gratis, sin IA).** Un diccionario de frases de Cali en `senales.js`, con negación y alcance corto: «no puedo / no me sirve / imposible» + día o franja → `no_puede`; «puedo / me sirve / de una» → `puede` o `acuerdo`; «me da igual / cualquiera / yo me acomodo» → `flexible`; «¿…?» con hora, lugar o plata → `pregunta`. Máximo 3 señales por mensaje. Si el mensaje es sensible o pide HUMANO, no se extrae nada: escala como hoy.
2. **El Intérprete solo cuando el código no entiende** (`no_entendido`) y el mensaje nombra algo del plan. Se le amplía su salida cerrada (`interprete.js`, contrato §5) con `{ accion: 'senales', senales: [máx. 3, vocabulario del §2] }`. Cualquier valor fuera del vocabulario → se descarta y escala `dudoso`. Sigue apagado hasta `prueba.P3` y el aviso v3 (pendiente 56).
3. **Las encuestas no se duplican.** Un voto en una encuesta nativa ya es la señal más fuerte y ya está en `e15_entrada`; si contradice una señal de texto de la misma persona y tema, manda el voto.

El texto vive solo en la memoria del nodo, como hoy; nunca llega a una tabla.

## 4. Cómo se lee: el resumen

`SENALES.resumen(grupo_id, etapa)` devuelve **conteos**, nunca seudónimos:

```
{ dia:    { sab: { puede: 2, no_puede: 1 }, dom: { puede: 3 } },
  franja: { tarde: { puede: 3 }, noche: { no_puede: 1 } },
  flexibles: 1, acuerdos: 2, dudas: 0, preguntas: { hora: 1 },
  personas_con_senal: 4, total: 5 }
```

Reglas: la última señal de cada persona por tema manda; `flexible` no suma ni resta; las señales de la etapa pesan sobre la disponibilidad del formulario (son más recientes), pero el formulario sigue siendo la base para quien no dijo nada.

## 5. Qué decide el motor con esto

| Uso | Regla | Carril (d4) |
|---|---|---|
| `/horario` (ola.D5) | Hoy mira solo las franjas del formulario. Con señales: una persona con `no_puede · franja` del plan cuenta como «no coinciden», aunque en el formulario la hubiera marcado | 1 · encuesta fija |
| Cruce de agendas / ronda 2 | Un día con `no_puede` de alguien sale de las fechas propuestas (misma lógica que las puertas de `agenda.js`) | Código fijo |
| Escalar menos | Un mensaje que dejó al menos una señal se registra y **no escala**; el que no dejó ninguna escala como hoy | — |
| «No se ponen de acuerdo» en la votación | 2 o más `duda` o `pregunta` sobre opciones antes del plazo → aviso a una persona con el resumen (no un mensaje al grupo) | 3 · persona |
| Preguntas de vuelta después del cierre | `pregunta` en las etapas de confirmación y día se cuenta sola; más de 2 = el cierre falló (regla del 27/11) | Métrica |
| Escalamientos | El aviso a quien atiende trae el resumen («2 no pueden el sábado; 1 flexible»), para resolver más rápido | 3 · persona |

Lo que **no** hace: ningún mensaje al grupo cita una señal («Ana dijo que…»); nada se escribe con texto libre a partir de una señal; ninguna señal pasa de un plan al siguiente.

## 6. Ciclo de vida y privacidad

- **Nace** en E15-00, después de clasificar, en una rama apagada por Config (`senales = false`).
- **Vence** al cerrar la etapa (`cerrar_plan`, `/en_casa`) o a las 24 h. El reloj de 30 min borra lo vencido (como `e15_enviados`). Al terminar el ciclo del grupo, se borra todo lo del grupo.
- **Seudónimo:** hace falta para que «la última manda» y para no contar dos veces a la misma persona. Se borra con la fila. Alternativa (§8, decisión 3): sin seudónimo, pero entonces «yo tampoco» de la misma persona cuenta doble.
- **Nunca:** salud, ubicación, estado de ánimo, vínculos entre personas, ni nada fuera del vocabulario. No hay perfil de nadie entre planes.
- **Aviso v3**, frase propuesta (Néstor la aprobó sin esto, así que el cambio vuelve a él): «Mientras se arma el plan, Sintonía anota en una ficha temporal lo que el parche dice del plan (día, hora, opción), sin guardar los mensajes. La ficha se borra al cerrar cada etapa».

## 7. Cómo se mide y cómo se prueba

- **Error (d3):** una señal mal leída que cambió algo que el grupo vio (por ejemplo, `/horario` que salió sin necesidad) cuenta como error del motor, igual que un voto mal leído. Si no cambió nada, no cuenta. Se marca en el formulario del escalamiento.
- **Contexto (no meta):** mensajes que dejaron señal / mensajes del grupo; escalamientos `no_entendido` con y sin señales (en las pruebas del equipo, verificación técnica).
- **Comparación con E1:** el mago también recuerda el chat, pero la consola 2.16.0 no lo registra. En Cali, pedirle al mago que anote cuándo usó algo dicho en el chat para decidir; sin eso, la diferencia se declara.
- **Pruebas:** `senales.js` puro con un banco de unas 60 frases ficticias en español de Cali con sus señales esperadas (negación, «yo tampoco», ironía que debe escalar, sensibles que no dejan señal); luego `prueba.P3` ampliada para el Intérprete; luego el grupo del equipo con relojes cortos.

## 8. Lo que el equipo tiene que decidir (decidido el 29/11: las cinco como se recomiendan)

1. **Temas de v1:** solo `dia`, `franja`, `hora`, `opcion` y `plan` (recomendado), o también `zona` y `precio`.
2. **Vencimiento:** al cerrar la etapa o 24 h, lo que pase primero (recomendado), o solo al cerrar la etapa.
3. **Seudónimo en la ficha:** sí, borrado con la fila (recomendado), o anónimo (más simple, cuenta doble).
4. **Resumen en los escalamientos:** sí (recomendado; son conteos) o no.
5. **Señal mal leída como error de d3** (recomendado) o fuera del cálculo de la parada: va a Néstor con la frase del aviso v3.

## 9. Las otras opciones (para el registro)

| | A · Señales | B · Ventana corta de texto | C · Resumen rodante |
|---|---|---|---|
| Qué guarda | Hechos del plan, vocabulario cerrado | Los últimos N mensajes (texto con seudónimo) | Un párrafo que Gemini reescribe con cada mensaje |
| Cabe en «sin historial» | Sí | No (cambia el aviso v3) | A medias |
| Riesgo | Pierde matices → escala como hoy | Más datos personales en n8n y Google | Un resumen equivocado se arrastra sin que se vea |
| Costo | IA solo si el código no entiende | Prompt más largo | Una llamada por mensaje (cupo y cuota) |

## Riesgos (5 dimensiones + las 2 de E1.5)

| Dimensión | Riesgo | Qué lo baja |
|---|---|---|
| Privacidad | Una ficha de lo que dice cada persona | Sin texto, vocabulario cerrado, vence por etapa, aviso v3 |
| Exclusión | Quien no escribe no deja señales y pesa menos | El formulario sigue siendo la base; las encuestas mandan |
| Seguridad | Que una señal tape un mensaje sensible | Lo sensible escala antes de extraer y nunca deja señal |
| Sesgo metodológico | E1.5 «recuerda» distinto que el mago | Nota del mago en Cali; diferencia declarada |
| Impacto emocional | Sentir que el bot lleva la cuenta de lo que uno dice | Nunca se cita a nadie; solo conteos; nada sale al grupo por una señal |
| Conector no oficial | — (no agrega llamadas a Evolution) | — |
| Error visible del motor | Un `/horario` o un aviso por una señal mal leída | Cuenta como error (d3) y se ve en la parada |

## Implicaciones

- **JTBD:** sostiene la **interacción (durante)**: el parche conversa como siempre y Sintonía no le pide que hable «para el bot». Toca la **activación (antes)** solo en lo que ya hace el cruce de agendas.
- **Matriz de oportunidades:** baja minutos de «Mago in» en la decisión, donde S3 dice que el plan muere (Emergente, 89 %, n = 76, encuesta del pivote, vista parcial). El ahorro es Pendiente hasta medirlo; las preguntas de vuelta pasan a contarse solas.
- **Siguiente fase:** con las 5 decisiones, se construye `senales.js` (puro, con su banco), la tabla y el borrado en el reloj, la rama apagada en E15-00 y la lectura en `horario.js`; el Intérprete se amplía después de `prueba.P3`. Primero en el repo y sin importar, como el resto.
