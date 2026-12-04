# Reloj único, registro y parada de E1.5

Versión 0.2 · 29 nov 2026 (cuadre de votos, cupo revisado y orden de activación; v0.1, 28/11, noche). Estado: **importado a n8n por Gemini el 29/11, inactivo salvo `SW · Enviar` y `SW · Avisar revisor`; `parada.js` v0.2 solo en el repo; n = 0** (verificación técnica con datos ficticios).
Decisiones del equipo de esta noche, antes de los datos. d3 y d4 los sigue validando Néstor antes del grupo de E1.5.

## 1. Las cuatro decisiones

| # | Decisión (equipo, 28/11, noche) | Qué cambia en el motor |
|---|---|---|
| `reloj.R1` | Un solo reloj cada 30 min (pendiente 55) | `SW · Reloj` llama W2 → W3 (un plan por llamada, sin esperar) → W4 → W5 → `SW · Pausa del grupo` → `SW · Parada E1.5`. W2–W5 y la pausa pierden su reloj propio |
| `parada.P1` | Al superar el 40 %: pausa los grupos y avisa | `SW · Parada E1.5` pausa con `pausa.js` (motivo `parada`); solo una persona la quita, como `pausa.P3` |
| `d4.opcion_n` | `/opcion_n` sale sola, sin el «por qué» (opción B de d4) | `opciones.js` v0.2: solo campos del inventario y nunca el Redactor. Cambia la propuesta del equipo del 28/11 (que era A) |
| `esc.F1` | Formulario al cerrar cada escalamiento | `SW · Escalamientos`: causa y minutos; cada aviso abre una fila en `e15_escalamientos` |

**Cupo de n8n (revisado el 29/11).** Solo cuentan las ejecuciones de producción: las manuales, las de subflujos y las del flujo de errores no suman ([n8n, «Understand executions»](https://docs.n8n.io/build/understand-workflows/understand-executions); [«Sub-workflows»](https://docs.n8n.io/flow-logic/subworkflows)). W3 llamado sin esperar aparece en el historial como ejecución aparte en modo `integrated` (RL2, Gemini, 29/11): es el modo de un subflujo, así que no suma. La documentación no distingue esperar o no esperar: se confirma con el contador de uso la primera vez que el reloj corra publicado. En los JSON, el único reloj es `SW · Reloj`; todo lo demás se llama como subflujo, y `SW · Pausa del grupo` ya no tiene reloj propio.

| Término | Ejecuciones | Estatus |
|---|---|---|
| `SW · Reloj` | 48 al día (1.440 en 30 días) | Calculado |
| Eco de lo que manda el motor (el filtro deja pasar lo propio; PZ4 lo necesita) | ≈ 16 por plan (W1 6, W2 1–2, W3 4, W4 3, W5 2) | Supuesto (lectura de los flujos) |
| Votos de las encuestas nativas | ≈ 12–24 por plan (3–6 personas, ≈ 4 encuestas) | Supuesto |
| Formularios (W1, pausa, escalamientos) | 1 por envío | Calculado |
| Conversación libre del grupo | `[Dato pendiente]` | El término más grande |
| Uso ya gastado en el mes, pruebas incluidas | **1.777 ejecuciones de producción del 27 al 29/11** (Insights de n8n, 29/11, 1:35; +3.454 % frente al periodo anterior). Lo que queda del plan y la fecha de corte se ven en el panel de la cuenta (app.n8n.cloud, sesión de José): `[Dato pendiente]` | Medido; el reparto por flujo no lo da el plan |

Ejemplo: 2 grupos × 2 planes con el reloj prendido 21 días = 1.008 + ≈ 160 fijos; quedan ≈ 1.330 para conversación y pruebas (≈ 330 por plan). Con el reloj todo el mes, ≈ 225 por plan.

**Ventana del reloj (dec. equipo, 29/11, `reloj.R2`):** `SW · Reloj` se prende solo mientras haya un plan en curso y se apaga al cerrar el último. Sin horario nocturno: `/en_casa` puede caer de madrugada. **Eco del motor (dec. equipo, 29/11, `reloj.R3`):** no se filtra en el relay por ahora (rompe PZ4); se revisa después de la migración al número de Sintonía, con la salida del relay, que conoce los id de lo que envía.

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
- **Grupos contados:** solo los códigos de `grupos_contados` en la Config. Vacío = no calcula. Desde el 4/12 (José) los grupos en modo prueba con personas reales también cuentan: se agregan a `grupos_contados`. El grupo del equipo solo se pone mientras se prueba. La regla vive en la Config; el comentario de `parada.js` y las notas de `sw-parada.json` se actualizan en la próxima importación, para no separar las huellas de n8n y el repo.
- **Cuadre de votos (v0.2, dec. equipo, 29/11).** Los votos siguen en la base y ahora también pueden sumar error, sin abrir escalamiento. En cada voto, el conteo que rearma el motor (el último voto de cada seudónimo) se compara con el que WhatsApp manda en la misma fila (`conteos`, `n_votantes`). Es **voto mal leído** si no cuadra (fila perdida, repetida o en desorden) o si trae una opción que no está en la encuesta. Los votos con la misma `hora` se comparan juntos; una fila solo con el agregado entra a la base y no se compara. Los votos que no se pudieron descifrar entran a la base (su error ya viene por el escalamiento `voto_sin_descifrar`), y los de encuestas que no mandó el motor no entran. **Límite:** los dos conteos salen del mismo conector, así que detecta fallas del motor en n8n y no un error de descifrado común a los dos. Que el conteo llegue con cada voto está visto una vez (Kathe, 28/11, n = 1) y que `hora` sea la del voto está `[Por verificar en CV1]`; si todos los votos traen la misma hora, el cuadre se hace solo al final. Se apaga con `cuadre_votos = false`. El aviso de la parada dice cuántos votos mal leídos lleva. `e15_parada` no cambia: van dentro de `n_errores`.
- Umbral, alcance, `codigos_error`, `codigos_diseno` y `cuadre_votos` están en la Config para el ajuste de Néstor **antes** del grupo. Después de ver datos no se mueven.

## 5. Para importar (en este orden; con n8n libre) · hecho por Gemini el 29/11

1. **Tablas:** las de §3 y las columnas de `e15_planes` (pendiente 55), `e15_grupos` y `e15_entrada` (`PAUSA-grupo.md` §4).
2. **Importar encima, mismo id:** W1, W2, W3, W4, W5, `SW · Enviar`, `SW · Avisar revisor`, `SW · Pausa del grupo` (o crear, si no existe). Volver a poner la Config que vive solo en n8n.
3. **Crear:** `SW · Escalamientos`, `SW · Parada E1.5` y `SW · Reloj`. Pegar en `SW · Reloj` los ids de la pausa y la parada, y en la parada el de la pausa. Enlazar tablas (`mode: list`) y la credencial del formulario.
4. Publicar el formulario y poner su URL en `form_url` de `SW · Avisar revisor`.
5. Todo queda **inactivo**. Se prueba con el grupo del equipo (§6) y `grupos_contados` con su código.

## 5.1 Orden para activar (29/11)

Las pruebas de Gemini fueron manuales: en una corrida manual, n8n puede llamar subflujos que son borradores. En producción, un flujo publicado necesita sus subflujos publicados (informado en el foro de n8n; la documentación no dice qué versión llama, `[Por verificar al publicar]`). Por eso se publica desde abajo y se confirma que la versión publicada sea la del traspaso.

| Paso | Qué | Quién | Pasa si |
|---|---|---|---|
| 0 ✓ | (Hecho por Claude el 29/11 por el navegador: 146 de 148 filas de escalamientos, 3 planes, 6 de parada, 2 acciones, la fila 70 de `e15_entrada` y la pausa del grupo quitada; quedan las filas 70 y 75 de escalamientos, `LOOP_DETECTED` de W2, sin grupo ni plan, como evidencia del bucle.) Limpiar las filas de prueba (`p_test_*`, `e15_parada`, `e15_acciones`, `e15_entrada` y `e15_escalamientos`, después de ver de qué flujo salieron las 148) y quitar la pausa de `g_0a1b2c3d4e`. Con `grupos_contados` en el grupo del equipo, esas filas dispararían la parada en el primer ciclo | José (editor) | Tablas sin filas ficticias; grupo sin pausa |
| 1 ✓ | (Hecho por Claude el 29/11 por el navegador: `parada.js` v0.2 importado; publicados como «claude · paso1» el cruce, la pausa, los escalamientos y la parada, en ese orden, con el sha de cada nodo Code igual al repo; credencial «Sintonia formulario pausa (basic)» creada por José; ES2 ✓ con una fila de prueba que se borró. n8n rechazó publicar la parada antes que la pausa. La ruta del formulario se puso en `options.path`.) Importar `parada.js` v0.2 (nodo «Calcular» de `SW · Parada E1.5`, sha en `n8n/CHANGELOG.md`). Publicar las hojas: `SW · Escalamientos` (con la credencial del formulario y ES2), `SW · Pausa del grupo`, `SW · Parada E1.5`, `SW · Cruce de agendas` | Claude o Gemini | La versión publicada es la del repo; ES2 ✓ |
| 2 ✓ | (Hecho por Claude el 29/11 por el navegador, con José: E15-00 v0.7 y `SW · Enviar` publicados con los dos interruptores en `true`; PZ1–PZ4 y PZ6–PZ8 ✓, PZ5 ✗ por los cambios de voto, pendiente 58; detalle en `n8n/CHANGELOG.md`.) Importar E15-00 v0.7 encima (con el id `fDYCfXljdEA1lAgh` en los dos «Pausar», `PAUSA-grupo.md` §7.1 paso 4), encender `pausa_por_grupo` y `pausa_grupo`, y correr PZ1–PZ8 | Gemini o José, con Claude | PZ1–PZ8 ✓ |
| 3 ✓ | (Hecho el 29/11, Claude por el navegador con José y Kathe, verificación técnica, n = 1: W1 publicado como «claude · paso3b» y `SW · Redactar` como hoja; W1.1 y W1.3–W1.5, EV.1, EV.2, EV.4 y EV.5 ✓; W1.2 por confirmar; EV.3 no corrido; CV1 parcial, §6. Faltan en n8n: `entrada.js` v0.8 en E15-00 y el arreglo de `link()` en W2–W5, con el paso 4.) Publicar W1 y correr `PRUEBA-E2E.md` §6 y CV1 | Equipo, con Claude | W1.1–W1.5, EV.1–EV.5 y CV1 ✓ |
| 4 | Publicar W2–W5; prender `SW · Reloj` con relojes cortos para `tramo.T3`; apagarlo al terminar (`reloj.R2`) | Equipo, con Claude | `tramo.T3` ✓; contador de uso coherente con §1 |

## 6. Pruebas (grupo del equipo, número de prueba)

| # | Prueba | Pasa si |
|---|---|---|
| RL1 | `SW · Reloj` a mano con un plan votando ficticio | Corre W2, W3 (una ejecución por plan), W4, W5, pausa y parada, en ese orden |
| RL2 | Historial de ejecuciones | W2–W5, pausa y parada aparecen como subflujos (modo `integrated`), no como ejecuciones de producción (✓ 29/11, Gemini, manual). Falta: el contador de uso con el reloj publicado |
| ES1 | Forzar un aviso (`envio_fallido`) | Llega con su código y enlace; queda una fila abierta en `e15_escalamientos` |
| ES2 | Cerrar con el enlace | La fila queda con causa, minutos y minutos de reloj |
| PA1 | Parada con datos ficticios sobre el 40 % | Fila en `e15_parada` con `supera = true`, grupo en pausa (motivo `parada`) y aviso |
| PA2 | Repetir el reloj | No repite la fila ni la pausa |
| OP1 | W1 con `opcion_n = inventario` | `/opcion_n` sin el «por qué» y con el precio del inventario |
| RL3 | Plan que el backend no encuentra, con el reloj publicado | Un solo escalamiento por plan, no uno por ciclo: el 29/11 un plan ficticio dejó 143 avisos «No se pudo leer el plan» en ráfagas de ≈ 30 por minuto (bucle de W2, ya corregido por Gemini) y, aun sin bucle, se repetiría cada 30 min `[Por verificar]` |
| CV1 | Tres personas votan en una encuesta del motor y una cambia su voto (WhatsApp real) | `n_errores` de la parada no sube; cada fila trae `conteos` y `n_votantes`, y su `hora` es la del voto |
| CV1 (29/11, parcial) | Solo una persona pudo votar (el grupo del equipo tiene a Kathe y al número de prueba); 5 filas en 2 min | ✓ `hora` = la del voto (no la de la encuesta) y cada fila con `conteos` y `n_votantes`; el cuadre da 0 malos de 5. ⚠️ La hora viene en segundos: dos filas con 1 s de diferencia llegaron al revés. El voto final en WhatsApp («Champeta», Kathe) coincide con el orden por `hora`, no con el último conteo de Evolution. `entrada.js` v0.8 toma `senderTimestampMs` (ms); sin importar a E15-00. Falta: el cuadre con 2 o más votantes |

Sin red, ya pasan: `node n8n/motor/prueba-registro.js` (40 ✓), `prueba-parada.js` (18 ✓), `prueba-opciones.js` (52 ✓), `prueba-pausa.js` (34 ✓) y `node n8n/qa/simular-registro.js` (20 ✓).

## 7. Lo que falta decidir o validar

- Néstor: d3 (esta definición, con el cuadre de votos), d4 con `/opcion_n` = B y la nota del título, y d6 (cómo se usan los minutos).
- **Mínimo de acciones (equipo, después de las pruebas del equipo y antes del grupo real de E1.5):** hoy la parada calcula desde la primera etapa, sin mínimo y con alcance global; con pocas acciones, uno o dos errores mueven mucho la tasa (3 de 6 = 50 % para toda la condición). Las pruebas del equipo son verificación técnica (n = 0), no datos del piloto, así que decidirlo después de ellas no mueve la regla después de ver datos. Va con d3 a Néstor.
- `grupos_contados` del grupo real de E1.5, antes de encender.
- Si los mensajes que entran por E15-00 con grupos reales caben en el cupo: `[Dato pendiente]`.
