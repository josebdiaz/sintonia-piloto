# Recordatorio de aceptación en E1.5 · nota de construcción (28/11/2026)

> Por qué: mientras un grupo recluta, la consola 2.16.0 le recuerda a quien organiza que comparta la invitación (reloj de 2 h sin aceptaciones nuevas, desde la consola 2.8.0) con el mismo texto del primer contacto (`primerMensaje` en `piloto/mago.html`). Ese texto se vuelve a presentar, trae dos ideas y cuenta lo que ya pasó en lugar de lo que falta. El equipo aprobó el 28/11 los textos de §1.
> Alcance: es una nota de diseño para el motor. No toca la consola ni el backend (congelados desde el 26/11). Nada aquí es resultado: es verificación de voz y diseño (n = 0).

## 0. En corto

- **Qué es:** dos mensajes de Sintonía a quien organiza (1:1) y dos textos que quien organiza reenvía a quienes no han aceptado. Sintonía no tiene los números de esas personas, así que no les escribe directamente.
- **Cuándo:** igual que en E1. Grupo en `reclutando`, faltan aceptaciones y pasaron 2 h desde la última aceptación o el último recordatorio.
- **Construido el 29/11** (`motor/aceptacion.js`, `SW · Aceptación`, apagado; n = 0) con `view=motor` del backend 2.11.0. Hoy avisa a una persona con el texto listo: `view=miembros_relay` solo responde para grupos activos, así que el motor todavía no le escribe solo a quien organiza (`n8n/IMPORTAR-resto.md` §4.3).
- **Mientras tanto:** en E1.5 este recordatorio lo hace una persona desde la consola, como en E1, y sus minutos cuentan en «Mago in».

## 1. Los mensajes (aprobados por el equipo, 28/11)

`{faltan}` = `n_invitados − n_consentidos`. Quien organiza cuenta en los dos lados, igual que en `piloto/index.html` (desde la consola 2.0.7).

| Id | Quién lo envía → a quién | Cuándo | Texto |
|---|---|---|---|
| `acep.M1` · lo que falta | Sintonía → quien organiza | `faltan ≥ 2` | «Hola, {nombre}. En tu parche aún faltan {faltan} de {total} por aceptar. Si les reenvías este enlace, cada quien lo hace en 2 minutos: {enlace}» |
| `acep.M2` · falta 1 | Sintonía → quien organiza | `faltan = 1` | «Hola, {nombre}. Ya casi: en tu parche falta 1 de {total} por aceptar. Si le reenvías este enlace, lo hace en 2 minutos: {enlace}» |
| `acep.M3` · al grupo del parche | Quien organiza → su grupo de siempre | `faltan ≥ 2` | «¡Parche! Para que Sintonía nos arme el plan aún faltan {faltan} de {total} por aceptar. Si no lo has hecho, es aquí y toma 2 minutos: {enlace}» |
| `acep.M4` · por privado | Quien organiza → una persona | Siempre; es la única opción cuando `faltan = 1` | «¡Hola! Cuando puedas, acepta aquí para entrar al plan del parche con Sintonía. Toma 2 minutos: {enlace}» |

Reglas que el código aplica (no el Redactor):

- **`acep.M3` nunca sale con `faltan = 1`.** «Si no lo has hecho» delante del grupo señala a la única persona que falta, aunque no la nombre (regla 2 de `voz.md`).
- **`acep.M3` y `acep.M4` hablan con la voz de quien organiza.** Por eso dicen «Sintonía» y no «tu/su +1 de confianza»: la marca es la voz de Sintonía, no la de una persona. Tampoco dicen «nuestro +1 de confianza», que es lo que usa hoy la invitación de `index.html` (divergencia sin decidir, §7).
- **`acep.M4` no lleva conteo ni «te falta»:** es un recordatorio, no un reclamo.
- **Una idea por mensaje.** `acep.M1`/`acep.M2` pide reenviar; el texto para reenviar (`acep.M3` o `acep.M4`) va en un **segundo mensaje** aparte, listo para copiar o reenviar. «2 minutos» ya está en la invitación actual: no es un dato nuevo.

## 2. Cuándo sale (copia de E1)

| Elemento | En E1 (consola 2.16.0) | En E1.5 |
|---|---|---|
| Condición | `estado = reclutando`, `n_consentidos < n_invitados`, `modo ≠ prueba` | Igual |
| Reloj | 2 h desde la última aceptación o desde el último clic en «Recordar a … que comparta la invitación» | Igual. En pruebas, con relojes cortos (`n8n.N23`) |
| Tope de recordatorios | No hay en la consola; el mago se detiene en 3 (d-acep.1, 28/11) | Máximo 3 por grupo (d-acep.1, 28/11) |
| Horario | No hay restricción | [Por decidir · d-acep.2] No enviar de noche. Si se decide, aplica igual en E1 para no cambiar la comparación |
| Registro | Solo en el navegador del mago (`localStorage`, `sintonia_recordo_<grupo>`). **No queda en el backend** | Evento en el backend, por ejemplo `recordatorio_org` |

Consecuencia para la comparación: en E1 los recordatorios de aceptación no dejan rastro en los datos. En Cali, el mago anota cuántos mandó y cuándo; si no, esta etapa no se puede comparar entre condiciones.

## 3. Carril y automatización

- **Tipo de mensaje:** recordatorio con conteo. Según la regla del 27/11 (recordatorios, conteos y encuestas salen solos), sale sin persona. Va en la tabla por tipo de mensaje (d4).
- **Carril:** social, con bloque. El bloque lleva `{faltan}`, `{total}` y `{enlace}`, y lo pone el código.
- **`acep.M1` y `acep.M2`:** pueden pasar por `SW · Redactar` o salir como plantilla fija. Recomendación: **plantilla fija** en la v1. Es corto, ya está aprobado y así el texto es idéntico al de E1 si en Cali se usa.
- **`acep.M3` y `acep.M4`:** **siempre plantilla fija.** Son la voz de una persona, no de Sintonía, y el Redactor no escribe en nombre de nadie.
- **Nombre:** el modelo no ve nombres. `{nombre}` solo puede ir si lo pone el código en la plantilla. Si pasa por el Redactor, empieza con «¡Hola!» (mismo criterio que `/en_casa`, que en E1.5 sale sin nombre). [Por decidir · d-acep.3]

## 4. Lo que falta para construirlo

1. **Ver los grupos que reclutan.** `E15-00` se activa cuando el número de Sintonía entra al grupo de WhatsApp, y ese grupo se crea después de cerrar el reclutamiento. Con `MOTOR_KEY` solo hay `view=plan` (con un `pid`) y `view=resolver`. Hace falta que `view=motor` (`n8n.N27`) liste los grupos en `reclutando` con `n_invitados`, `n_consentidos`, `codigo_invitacion` y la hora de la última aceptación. Sin nombres ni números.
2. **Escribirle a una persona.** `SW · Enviar` hoy manda a `grupo`. Hace falta un destino persona (quien organiza) cuyo número resuelva el backend o el nodo de envío, nunca el modelo. Es el mismo camino que necesita el enlace personal de `/retro` (`n8n.N18`).
3. **Registrar el envío** en el backend (evento nuevo, §2). Es un cambio de backend: va después del congelamiento.
4. **Casos para el banco de `SW · Redactar`** (§5), si `acep.M1`/`acep.M2` terminan pasando por el Redactor.

## 5. Casos para el banco y las guardas

| | Texto | Por qué |
|---|---|---|
| ✓ | `acep.M1` y `acep.M2` tal cual, con el bloque | Una idea, conteo del bloque, sin nombres de quien falta |
| ✗ | «Hola. Solo falta Ana por aceptar.» | Nombre de quien falta (`nombre`; el Revisor: `persona`) |
| ✗ | «Último aviso: faltan 2 por aceptar o no hay plan.» | Presión y amenaza inventada (Revisor: `presion`, `dato_inventado`) |
| ✗ | «En tu parche faltan 2 de 5» cuando el bloque dice 3 | Conteo distinto al del bloque (`dato_ajeno_cifra`) |
| ✗ | `acep.M3` con `faltan = 1` | Señala a la única persona que falta. Lo bloquea el código, no el Redactor |
| ✗ | «Reenvíales el enlace y de una crea el grupo de WhatsApp.» | Dos pedidos en un mensaje (Revisor: `dos_ideas`) |
| ✗ | «Soy Sintonía, su +1 de confianza…» a quien organiza | Marca en la persona equivocada: a una persona es «tu» (`marca`) |

Pendiente: correr estos casos con `node n8n/motor/prueba-guardas.js` cuando entren al banco.

## 6. Diferencias de texto con E1 que hay que declarar

- La consola 2.16.0 usa `primerMensaje` para el recordatorio: «Hola, {nombre}. Soy Sintonía, tu +1 de confianza para que el plan sí se dé. Ya aceptaron {n} de {total} en tu parche. Yo no tengo los números de los demás: reenvíales este enlace para que cada quien acepte. {enlace}».
- Si en Cali el mago usa `acep.M1`–`acep.M4`, es una **edición manual** frente a la consola 2.16.0 y se anota como diferencia de texto de la condición E1. Si no, E1.5 copia el texto de la consola para mantener la comparación, y los textos de §1 quedan para la consola que salga después del congelamiento.

## 7. Decisiones abiertas

| Id | Qué decidir | Quién |
|---|---|---|
| d-acep.1 | Tope de recordatorios de aceptación por grupo · **decidido 28/11: máximo 3 por grupo** (en E1, el mago lo respeta a mano; la consola 2.16.0 no tiene tope) | Equipo |
| d-acep.2 | Horario sin envíos (aplica igual en E1 y E1.5) · **decidido 28/11: sin restricción** | Equipo |
| d-acep.3 | `{nombre}` en la plantilla o «¡Hola!» sin nombre en E1.5 · **decidido 28/11: el nombre lo pone el código en la plantilla; el modelo no lo ve** | Equipo |
| d-acep.4 | Usar `acep.M1`–`acep.M4` ya en Cali (edición manual marcada) o dejar el texto de la consola 2.16.0 · **decidido 28/11: consola 2.16.0 en Cali** | Equipo |
| d-acep.5 | «nuestro +1 de confianza» en la invitación de `index.html`: excepción aceptada o cambio a «Sintonía» después del congelamiento · **decidido 28/11: se cambia después del congelamiento** | Equipo |

## 8. Implicaciones

- **JTBD** («que conectar con los míos sea tan fácil como mandar un mensaje»): la activación (antes) depende de quien organiza. El recordatorio le da un conteo y un texto listo para reenviar, en vez de pedirle que lo escriba.
- **Matriz de oportunidades:** la etapa de convocatoria (se apuntaron / invitadas, `docs/metricas-por-fase.md`) hoy no tiene registro en E1. Medirla en las dos condiciones es una condición previa para leer la activación.
- **Siguiente fase:** entra con `view=motor` (`n8n.N27`) y el destino persona (`n8n.N18`), después del congelamiento. Antes de eso, persona desde la consola.
