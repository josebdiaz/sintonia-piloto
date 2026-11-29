# Protocolo · Cruce de agendas

Versión 0.2 · 28 nov 2026. Qué proponer cuando las agendas del parche no coinciden. Vale igual en **E1** (el mago lo aplica desde la consola) y en **E1.5** (`SW · Cruce de agendas`, generado desde `n8n/motor/agenda.js`). Si un texto cambia aquí, cambia en `agenda.js` y se regenera el flujo: la comparación solo vale si E1.5 copia la lógica y los textos de E1.

**Estatus:** regla de diseño del equipo, no un resultado. Umbrales decididos por el equipo el 28/11, antes de los datos (d7, José; registro en `claude/reglas-antes-de-los-datos.md` §5): anticipación de 24 h, piso de 2 personas en el nivel 1 y plazo de 24 h en el nivel 2. El mago lo aplica en Cali (E1) desde la consola y anota el nivel y las rondas.

## Reglas fijas

- Las fechas se ofrecen **siempre en encuesta nativa** de WhatsApp, nunca como lista en texto.
- Solo conteos, **nunca nombres** (ni de quien no puede ni de quien no ha respondido).
- Quien organiza tiene que poder: una fecha sin esa persona no cuenta para el nivel 1. Las fechas de la consola ya son días que marcó quien organiza.
- Una sola ronda extra. Si después sigue sin cruce, decide quien organiza, con ayuda de una persona del equipo.
- En E1.5 es código fijo, sin Gemini (proponer fechas es «cambiar hora», regla del 27/11).

## Puertas, en orden (la primera que decide, decide)

| # | Puerta | Si se cumple |
|---|---|---|
| 1 | Datos que sirven: hay total y conteos, y ningún conteo pasa el total | Si no: a una persona (`escalar`) |
| 2 | Tamaño del parche (foco de 3 a 6) | Se marca, no frena |
| 3 | Anticipación: fuera las fechas pasadas y las de menos de 24 h (d7, 28/11), medidas hasta la primera hora posible del día: 9:00 a. m., 3:00 p. m. o 7:00 p. m. según la franja más temprana marcada (sin franja, la tarde), las mismas de /hora en la consola | Se marca |
| 4 | **Nivel 0** · hay fechas en las que pueden todos | Hasta 4 fechas, la encuesta «¿Qué día les queda mejor?» de siempre (/dia) |
| 5 | **Nivel 1** · todos menos uno, con quien organiza y con al menos 2 personas (d7, 28/11; en un parche de 3 deja planes de 2) | Texto + encuesta con conteos; no sale /dia |
| 6 | **Nivel 2** · sin quórum en la primera ronda | Pedir más días con plazo de 24 h desde el mensaje (d7, 28/11), redondeado hacia arriba a la hora en punto |
| 7 | **Nivel 3** · sin quórum después de la ronda extra | A quien organiza, en privado, por una persona del equipo |

Si quedaron abiertas dos o más franjas (mañana, tarde, noche), en el nivel 0 y el 1 se agrega la encuesta de franja.

## Textos

**Franja (nivel 0 y 1, si quedó abierta)** — encuesta
> ¿Qué momento del día les queda mejor?
> · Mañana · Tarde · Noche (solo las que marcaron)

**Nivel 1** — un texto y después la encuesta
> Ninguna fecha les sirve a todos.

> ¿Cuál de las que más se acercan eligen?
> · Sáb 5 dic · 4 de 5
> · Vie 11 dic · 4 de 5

Con una sola fecha: «La que más se acerca es esta. ¿Les sirve?» con las opciones «Sáb 5 dic · 4 de 5» y «Buscar otro día».

**Nivel 2** — texto
> Con los días que marcaron no logramos juntarlos. ¿Pueden marcar otros días de las próximas dos semanas antes del {día} a las {hora}? 🗓️

Recordatorio, solo si al vencer el plazo faltan respuestas:
> Faltan {n} de {total} por marcar días. El plazo vence hoy a las {hora}.

**Nivel 3** — a quien organiza, en privado
> No encontramos una fecha en la que pueda la mayoría. ¿Prefieres hacer el plan con quienes pueden el {fecha} ({n} de {total}) o buscar otra semana?

## Qué se anota

Nivel usado y número de rondas, por plan. Alimenta la métrica de rondas de votación (fase Decisión, `docs/metricas-por-fase.md`). Un mensaje fuera de la consola se marca como contacto por fuera.

## En E1.5

`n8n/flujos/sw-cruce-agendas.json` (17 nodos). Config `enviar_solo` = false por defecto: todo pasa por `SW · Avisar revisor` con el texto listo; se pasa a true cuando el equipo confirme este protocolo como el de E1. El nivel 3 y `escalar` siempre van a una persona. Pendiente: llamarlo desde W1 antes de `proponer_ia` (con `dia_w1` = false, W1 se salta /dia) y disparar la ronda 2 sin formulario cuando exista `view=motor` (`n8n.N27`).
