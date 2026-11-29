# Contexto temporal del grupo · propuesta para decidir (29/11/2026, n = 0)

> Pedido del equipo (29/11, con ola.D4): el parche puede hablar entre sí antes de decidir, y el motor hoy lee **un mensaje a la vez, sin memoria** (`interprete.js`, `ag.F3`). Toca pensar cómo guardar el contexto por un tiempo. Esto es un diseño con opciones; no hay nada construido ni hay datos. Lo que se decida va al aviso v3 antes del grupo real.

## 1. El problema

- En E1, el mago lee el chat completo y recuerda lo que el parche dijo («el sábado no puedo», «mejor algo cerca»). Ese contexto vive en su cabeza y sus minutos cuentan en «Mago in».
- En E1.5, E15-00 clasifica cada mensaje por separado y el Intérprete (apagado) solo ve el mensaje que no entendió. Si el parche negocia en cinco mensajes, el motor ve cinco piezas sueltas: o escala (más minutos humanos) o responde sin contexto (error visible, que cuesta más confianza que uno del mago).
- El aviso v3 (borrador §4.1) dice **«sin historial»**: no se guarda el historial, y lo que el conector guarda para contar votos se borra al terminar el ciclo del grupo. Cualquier opción tiene que caber ahí o cambiar el aviso **antes** del grupo real.

## 2. Opciones

| | A · Señales, sin texto | B · Ventana corta de texto | C · Resumen rodante |
|---|---|---|---|
| Qué se guarda | Por mensaje, solo lo que el código o el Intérprete extraen: tipo (preferencia, acuerdo, desacuerdo, pregunta, restricción), sobre qué (día, hora, lugar, precio), valor normalizado («sábado», «tarde», «cerca») y el seudónimo de quien lo dijo | Los últimos N mensajes del grupo (texto, con seudónimo, sin menciones, teléfonos ni correos) | Un párrafo que Gemini reescribe con cada mensaje: «2 prefieren sábado; 1 no puede en la tarde; nadie habló de precio» |
| Dónde | `e15_contexto` (tabla nueva), una fila por señal | `e15_contexto`, una fila por mensaje | `e15_contexto`, una fila por grupo y etapa |
| Cuánto dura | Hasta que cierra la etapa (votación, confirmación, día) o 24 h, lo que pase primero; el reloj de 30 min borra lo vencido | Igual que A | Igual que A |
| Quién lo usa | El Intérprete y `SW · Cruce de agendas` (por ejemplo, para saber si «no se ponen de acuerdo» y ofrecer `/horario`) | El Intérprete, con el texto de la ventana en el prompt | El Intérprete, con el resumen en el prompt |
| Cabe en «sin historial» | **Sí**: no se guarda lo que dijeron, solo una ficha de hechos que vence | No: es historial, aunque corto. Hay que cambiar el aviso v3 | A medias: no es literal, pero es una versión del historial escrita por una IA |
| Riesgo | La extracción puede perder matices (ironía, «yo me acomodo») → escala como hoy | Más datos personales en n8n Cloud y en Google; más superficie si hay un error | Un resumen equivocado se arrastra a cada decisión siguiente sin que nadie lo vea; difícil de auditar |
| Costo | Una llamada al Intérprete solo cuando el código no entiende (como hoy) | Prompt más largo en cada llamada | Una llamada a Gemini **por cada mensaje** (cupo de 2.500 ejecuciones al mes y cuota de Gemini) |
| Comparación con E1 | La más cercana a lo que el mago anota (preferencias y conteos) | Más cercana a lo que el mago lee | Intermedia |

## 3. Recomendación técnica

**A, señales sin texto, con vencimiento por etapa.** Cabe en el aviso v3 tal como está, se audita fila por fila (cada señal tiene su origen) y le da al motor lo que necesita para las dos decisiones que hoy le faltan: ofrecer `/horario` cuando no se ponen de acuerdo (ola.D5) y no escalar lo que es conversación normal. Si en las pruebas del equipo A escala demasiado, se prueba B con N chico y con el aviso cambiado antes del grupo real. C no se recomienda: el error no se ve.

## 4. Lo que el equipo tiene que decidir

1. A, B o C (o A ahora y B si falla).
2. Cuánto dura: hasta el cierre de la etapa, 24 h, o lo que pase primero (recomendado).
3. Si el resumen de señales se le muestra a quien atiende un escalamiento (ayudaría a resolver más rápido; son conteos, no nombres).

## Implicaciones

- **JTBD:** sostiene la **interacción (durante)**: el parche conversa como siempre y Sintonía no le pide que hable «para el bot».
- **Matriz de oportunidades:** baja minutos de «Mago in» en la etapa de decisión, donde S3 dice que el plan muere (Emergente, 89 %, n = 76, encuesta del pivote, vista parcial). El ahorro es Pendiente hasta medirlo.
- **Siguiente fase:** con la opción elegida, se construye `e15_contexto` y su vencimiento en el reloj, se conecta al Intérprete y al cruce de agendas, y se prueba con el grupo del equipo (verificación técnica, n = 1). Riesgos: privacidad (qué se guarda y cuánto), sesgo metodológico (E1.5 «recuerda» distinto que el mago) y, en E1.5, un error visible del motor cuesta más confianza que uno del mago.
