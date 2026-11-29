# Reloj único, registro y parada de E1.5

Versión 0.1 · 28 nov 2026, noche. Estado: **construido en el repo, sin importar a n8n, n = 0** (verificación técnica con datos ficticios).
Decisiones del equipo de esta noche, antes de los datos. d3 y d4 los sigue validando Néstor antes del grupo de E1.5.

## 1. Las cuatro decisiones

| # | Decisión (equipo, 28/11, noche) | Qué cambia en el motor |
|---|---|---|
| `reloj.R1` | Un solo reloj cada 30 min (pendiente 55) | `SW · Reloj` llama W2 → W3 (un plan por llamada, sin esperar) → W4 → W5 → `SW · Pausa del grupo` → `SW · Parada E1.5`. W2–W5 y la pausa pierden su reloj propio |
| `parada.P1` | Al superar el 40 %: pausa los grupos y avisa | `SW · Parada E1.5` pausa con `pausa.js` (motivo `parada`); solo una persona la quita, como `pausa.P3` |
| `d4.opcion_n` | `/opcion_n` sale sola, sin el «por qué» (opción B de d4) | `opciones.js` v0.2: solo campos del inventario y nunca el Redactor. Cambia la propuesta del equipo del 28/11 (que era A) |
| `esc.F1` | Formulario al cerrar cada escalamiento | `SW · Escalamientos`: causa y minutos; cada aviso abre una fila en `e15_escalamientos` |

**Cupo de n8n.** En n8n Cloud solo cuenta la ejecución de arriba; un subflujo llamado con «Execute Sub-workflow» no suma ([docs de n8n, «Understand executions»](https://docs.n8n.io/build/understand-workflows/understand-executions)). Antes: cuatro relojes de 15 min y la pausa cada hora ≈ 12.200 al mes, frente a 2.500. Ahora: ≈ 48 al día, ≈ 1.440 al mes si `SW · Reloj` queda prendido todo el mes, más los mensajes que entran por E15-00 (`[Dato pendiente: cuántos con grupos reales]`). Si W3 se llama sin esperar, que no cuente aparte está `[Por verificar en el historial de ejecuciones]`.

**Costo de los 30 min.** Cada paso puede salir hasta 30 min tarde. El aviso de `/no_llega` (a los 30 min del checkpoint) queda entre 30 y 60 min. `/en_casa` y el aviso de «faltan en casa» también corren 30 min como máximo.

## 2. `/opcion_n` con d4 = B

- Sale el texto de la consola 2.16.0 **sin la línea del «por qué»** (texto libre de Gemini).
- El precio sale de `costo_aprox` de las paradas (inventario), con un solo valor por persona; si a una parada le falta el costo, no va precio. Nada inventado.
- El título se queda: es la misma etiqueta de la encuesta para votar (carril 1). Néstor lo ve con d4: es texto de Gemini de hasta 30 caracteres.
- Nunca pasa por el Redactor. `/opciones` (introducción) sí puede.
- **Diferencia con E1:** el texto de `/opcion_n` cambia. Se declara en la comparación, como `/ingreso`. Con `opcion_n = consola` en la Config de W1 sale igual que en E1.

## 3. Registro (d3 = B y «Mago in»)

| Tabla | Quién escribe | Columnas (todas texto) |
|---|---|---|
| `e15_acciones` | `SW · Enviar`, una fila por resultado | `t, grupo_id, plan_id, flujo, etapa, tipo, resultado, causa, ref` (`resultado`: `enviado`, `bloqueado`, `fallo_envio` o `frenado`) |
| `e15_escalamientos` | `SW · Avisar revisor` abre; `SW · Escalamientos` cierra | `esc_id, t_abre, grupo_id, plan_id, flujo, motivo, codigo, t_cierre, causa, minutos, minutos_reloj, quien` |
| `e15_parada` | `SW · Parada E1.5`, una fila por plan y etapa | `t, alcance, etapa, plan_id, n_acciones, n_errores, tasa, umbral, supera, accion` |

Sin texto del grupo ni nombres: los avisos ya van con conteos y el alias de quien atiende va sin dígitos.

**Formulario «Cerrar escalamiento».** El aviso trae su código (`e_…`) y, con `form_url` en la Config de `SW · Avisar revisor`, el enlace con `?esc_id=`. Quien atendió elige la causa y escribe sus minutos:

| Causa | ¿Error en d3? |
|---|---|
| El motor falló (no entendió, se trabó o salió mal) | Sí |
| Corregí o retiré un mensaje del motor | Sí (error visible) |
| La persona pidió HUMANO por su cuenta | No |
| Por diseño (este paso lo hace una persona) | No |

Sin aviso, con el código del grupo, registra un mensaje del motor que hubo que corregir. Volver a enviar corrige. Sin formulario, cuenta el código del aviso como **provisional** (`motor/registro.js`: `envio_fallido`, `redactar_*`, `corchetes*`… son error; `pidio_humano` no; `no_entendido` y `medio_no_soportado` quedan «por clasificar» y no cuentan hasta que alguien elija la causa). Los minutos van a «Mago in»; cómo se comparan con E1 lo decide Néstor (d6). También queda el tiempo de reloj desde el aviso.

No abren escalamiento: `pausa_*`, `grupo_pausado*` y `parada_*` (son consecuencia de uno ya abierto o de la parada).

## 4. Parada (`motor/parada.js`)

- **Error:** escalamientos con causa «el motor falló» o «corregí un mensaje»; sin causa, los provisionales.
- **Base:** acciones `enviado`, `bloqueado` y `fallo_envio` + votos de las encuestas nativas (`e15_entrada`, `voto_encuesta`). Lo frenado por una pausa no cuenta. Los «me apunto» o «llegué» escritos no entran: su fila no trae grupo (`n8n.N22`).
- **Cuándo:** al cierre de cada etapa, con el acumulado: votación (`t_confirmado` o plan caído), confirmación (`salida_enviada`), día (`w4_fin`), cierre (`aviso_casa_enviado` o plan caído). Sin mínimo de acciones. Con base 0 no supera.
- **Supera** = errores / base **mayor que** el umbral (40 % exacto no supera).
- **Alcance:** `global` (todos los grupos contados) o `grupo`. Por defecto `global`: la regla es de la condición E1.5.
- **Grupos contados:** solo los códigos de `grupos_contados` en la Config. Vacío = no calcula. Los grupos en modo prueba no cuentan; en pruebas se pone el del grupo del equipo.
- Umbral, alcance, `codigos_error` y `codigos_diseno` están en la Config para el ajuste de Néstor **antes** del grupo. Después de ver datos no se mueven.

## 5. Para importar (en este orden; con n8n libre)

1. **Tablas:** las de §3 y las columnas de `e15_planes` (pendiente 55), `e15_grupos` y `e15_entrada` (`PAUSA-grupo.md` §4).
2. **Importar encima, mismo id:** W1, W2, W3, W4, W5, `SW · Enviar`, `SW · Avisar revisor`, `SW · Pausa del grupo` (o crear, si no existe). Volver a poner la Config que vive solo en n8n.
3. **Crear:** `SW · Escalamientos`, `SW · Parada E1.5` y `SW · Reloj`. Pegar en `SW · Reloj` los ids de la pausa y la parada, y en la parada el de la pausa. Enlazar tablas (`mode: list`) y la credencial del formulario.
4. Publicar el formulario y poner su URL en `form_url` de `SW · Avisar revisor`.
5. Todo queda **inactivo**. Se prueba con el grupo del equipo (§6) y `grupos_contados` con su código.

## 6. Pruebas (grupo del equipo, número de prueba)

| # | Prueba | Pasa si |
|---|---|---|
| RL1 | `SW · Reloj` a mano con un plan votando ficticio | Corre W2, W3 (una ejecución por plan), W4, W5, pausa y parada, en ese orden |
| RL2 | Historial de ejecuciones | Solo `SW · Reloj` aparece como ejecución de producción `[Por verificar: W3 sin esperar]` |
| ES1 | Forzar un aviso (`envio_fallido`) | Llega con su código y enlace; queda una fila abierta en `e15_escalamientos` |
| ES2 | Cerrar con el enlace | La fila queda con causa, minutos y minutos de reloj |
| PA1 | Parada con datos ficticios sobre el 40 % | Fila en `e15_parada` con `supera = true`, grupo en pausa (motivo `parada`) y aviso |
| PA2 | Repetir el reloj | No repite la fila ni la pausa |
| OP1 | W1 con `opcion_n = inventario` | `/opcion_n` sin el «por qué» y con el precio del inventario |

Sin red, ya pasan: `node n8n/motor/prueba-registro.js` (40 ✓), `prueba-parada.js` (18 ✓), `prueba-opciones.js` (52 ✓), `prueba-pausa.js` (34 ✓) y `node n8n/qa/simular-registro.js` (20 ✓).

## 7. Lo que falta decidir o validar

- Néstor: d3 (esta definición), d4 con `/opcion_n` = B y la nota del título, y d6 (cómo se usan los minutos).
- `grupos_contados` del grupo real de E1.5, antes de encender.
- Si los mensajes que entran por E15-00 con grupos reales caben en el cupo: `[Dato pendiente]`.
