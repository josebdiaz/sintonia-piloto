# Protocolo de migración al número de Sintonía · motor E1.5 (v0.3, 6/12/2026: lecciones de la migración; v0.2, 3/12; v0.1, 28/11)

> Para ejecutar **una sola vez**, cuando el número de WhatsApp de Sintonía (el que opera el mago en E1) pase a Evolution y el motor deje el número de prueba (hoy, el teléfono personal de José). Lo pidió José el 28/11: «es una migración de E1 después de cerrar los experimentos; nos da tiempo de diseñar los flujos y probar con el mío».
> Hasta entonces, todo el motor se diseña y se prueba con el número de prueba, solo en el grupo del equipo. Verificación técnica (n = 0); ningún paso de este protocolo produce resultados del piloto.
> Lo ejecutan dos personas: una con el teléfono de Sintonía en la mano y otra en n8n (puede ser Claude por el navegador). Toma de 60 a 90 minutos más la prueba del día siguiente.

## 0. En corto

| Fase | Qué | Cuándo | Listo cuando |
|---|---|---|---|
| A · Decidir | La fecha (§1), quién la hace y qué pasa con los grupos de E1 | Al cerrar E1 | Las 4 decisiones de §1 escritas en `ESTADO.md` |
| B · Preparar | Respaldo, inventario y una instancia nueva de Evolution **sin historial** | De T-7 a T-1 | §3 en ✓ |
| C · Migrar | Vincular el número real, cambiar la configuración de n8n y apagar la instancia de prueba | El día T, en una ventana sin planes abiertos | §4 en ✓ |
| D · Verificar | Las 10 pruebas de §5 en el grupo del equipo | T y T+1 | 10 de 10, o se devuelve con §6 |
| E · Cerrar | Borrar el número de prueba, registrar y avisar | T+1 | §7 en ✓ |

**Regla de oro:** no se migra con un plan abierto (de E1 ni de E1.5) ni con una encuesta sin cerrar. El número nuevo no puede leer los votos de las encuestas que mandó el anterior.

## 1. Decisiones antes de empezar (las toma el equipo)

| # | Decisión | Opciones | Recomendación (Claude) | Por qué importa |
|---|---|---|---|---|
| m1 | **¿Cuándo?** «Después de cerrar los experimentos» (José, 28/11) choca con `ESTADO.md` §1, que pide un número dedicado **antes** del grupo real de E1.5. Si E1.5 corre con el número de prueba, el grupo real verá un número personal y no el de Sintonía | (a) Migrar al cerrar E1 y antes del grupo real de E1.5 · (b) Migrar después de E1.5, con E1.5 en el número de prueba · (c) Otro número dedicado solo para E1.5 | **(a)**. Con (b), E1 y E1.5 tienen un «+1» distinto (otro nombre, otra foto, otro número) y eso es un sesgo de la comparación. Además, los datos de participantes pasarían por un teléfono personal | Validez (comparación E1 frente a E1.5) y privacidad |
| m2 | **¿Qué pasa con los grupos de E1?** Al vincular el número, Evolution empieza a recibir lo que pase en **todos** sus grupos, también los de E1 | (a) Sintonía sale de los grupos de E1 ya cerrados, con un mensaje de despedida aprobado · (b) Se quedan y `grupos_permitidos` los ignora | **(a)** para los cerrados. Si queda un plan 2 abierto, se espera a que cierre (regla de oro) | Lo que entra a Evolution queda en un servidor del encargado (Hostinger) aunque el motor lo ignore |
| m3 | **¿Quién opera el teléfono después?** El motor ignora lo que sale del propio número (`fromMe`). Si la persona que entra con HUMANO escribe desde ese teléfono, el grupo lo lee como «su +1» y el motor no se entera de que ya alguien respondió | (a) La persona responde desde el teléfono de Sintonía y marca la pausa del grupo en n8n · (b) Responde desde su propio número | **(a)**, con la pausa por grupo (por construir: `e15_grupos.pausa`) | Voz de Sintonía y que el motor no hable encima de una persona |
| m4 | **¿Aviso v3 listo?** Tiene que nombrar el número, a Evolution/Hostinger, a n8n y a Google (Gemini), y decir cuánto tiempo se guardan los mensajes de las encuestas | — | Publicado **antes** de T, revisado por Néstor | Sin aviso v3 no hay personas reales en E1.5 (dec. equipo 26–27/11) |

**Decidido (equipo, José, 28/11):** m1 = (a) migrar al cerrar E1 y antes del grupo real de E1.5 · m2 = (a) salir de los grupos de E1 ya cerrados, con despedida aprobada (si hay un plan 2 abierto, se espera) · m3 = (a) responder desde el teléfono de Sintonía con la pausa por grupo (`e15_grupos.pausa`, especificada en `PAUSA-grupo.md` v0.1, por construir). m4 sigue atado a d5 (aviso v3, Néstor).

**Textos aprobados (José, 5/12):** `MSG_LLAMADA` = «Soy Sintonía. No contesto llamadas: escríbeme por aquí.» · despedida (m2) = «Gracias por armar este plan con Sintonía, su +1 de confianza. Aquí me despido del grupo.» E1 se da por cerrado el 5/12 sin la hoja de hallazgos (dec. José).

## 2. Qué cambia y qué no

| Pieza | Hoy (número de prueba) | Después | Quién |
|---|---|---|---|
| Instancia de Evolution | `sintonia-prueba` | Una instancia nueva para el número de Sintonía (nombre sugerido `sintonia`). La de prueba se desvincula y se borra (§7) | Persona en n8n |
| Llave de la instancia | En la credencial «Evolution API · Hostinger» de n8n | Si la credencial usa la llave global, no cambia. Si usa la de la instancia, se actualiza en n8n y en el gestor del equipo, **nunca** en el repo | José |
| Webhook de Evolution → n8n | Apunta a `sintonia-e15-entrada` con su encabezado | Lo mismo en la instancia nueva, con los **5 eventos**: `MESSAGES_UPSERT`, `MESSAGES_UPDATE` (los votos), `GROUP_PARTICIPANTS_UPDATE`, `GROUP_UPDATE`, `GROUPS_UPSERT` | Persona en n8n |
| Ajustes de la instancia | — | `syncFullHistory` **apagado** antes de escanear el QR (si no, Evolution baja el historial de E1), `groupsIgnore` apagado, `readMessages` apagado, `rejectCall` encendido con un mensaje aprobado | Persona en n8n |
| Guardado de mensajes en Evolution | El que traiga el servidor | Encendido solo para mensajes nuevos (las encuestas lo necesitan para descifrar los votos) solo mientras dura el ciclo del grupo, y se borra al terminarlo («sin historial», dec. equipo 28/11, noche; borrador del aviso v3 §4.1). **Apagado** el guardado de historial | José (variables del servidor en Hostinger) |
| `SW · Enviar mensaje` y `SW · Avisar revisor` | Valor por defecto: la instancia de prueba | La instancia nueva (pendiente 39) | Persona en n8n |
| `E15-00 · Entrada` | `grupos_permitidos` = grupos del equipo · `eco = true` · `sonda = true` | Grupo del equipo **y** grupos de E1.5 · `eco = false` · `sonda = false` (salvo en el grupo del equipo, si se separa) · `sal_votante` **igual** (para que los seudónimos sigan cuadrando) | Persona en n8n |
| Número de la instancia en la bienvenida | Lo lee de `sender` en cada evento | Igual: no hay que configurar nada | — |
| Tablas | `e15_grupos` con el grupo del equipo · `e15_encuestas` con encuestas del número de prueba | Se marcan como «número de prueba» (columna nueva `numero` o filtro por fecha). No se borran: son la evidencia de las pruebas | Persona en n8n |
| Mapa de stickers (`sticker_sha`) | Huellas de los stickers de Sintonía | No cambia (la huella es del archivo, no del número) | — |
| Consola, backend, home | — | No cambian. La consola sigue congelada hasta cerrar el análisis | — |
| Documentos | `ESTADO.md` §0 y §1 dicen «número de prueba» | Se actualizan en el cierre (§7) | Claude |

### 2.1 Lo que se construyó después del 28/11 y toca la migración (v0.2)

| Pieza | Qué hacer al migrar |
|---|---|
| Filtro de grupos (`relay/filtro`, en el servidor) | La instancia nueva apunta al **mismo** webhook que la de prueba (al filtro, no directo a n8n): el paso `webhook` de `migrar.sh` lo copia. El grupo del equipo sigue en `GRUPOS`; los grupos de E1.5 entran con `GRUPOS_ARCHIVO` cuando el motor los crea |
| Relay de salida (`relay/salida`, en pausa) | `INSTANCIA` en su `.env` pasa a la instancia nueva (`hacer-env.sh` no pisa un `.env` existente: se edita esa línea y se reinicia `sintonia-salida`). Sigue en pausa hasta la fase B3 (pendiente 38) |
| Pausa del grupo (m3 = a) | Construida y publicada (`PAUSA-grupo.md`): la prueba 5.9 ya se puede correr completa |
| Servicio de eventos (`eventos/`, pendiente 52) | **No** se vincula al número de Sintonía mientras `prueba.E1` no pase y el equipo no decida el segundo conector |
| Imagen del conector | La instancia nueva corre en la misma `sintonia/evolution-api:2.3.8-s1` (s1-c): no se cambia la imagen el día T |

## 3. Preparar (de T-7 a T-1)

- [ ] **3.1 · Las 4 decisiones de §1** escritas en `ESTADO.md` (§4, decisiones abiertas).
- [ ] **3.2 · Regla de oro:** ningún plan abierto en E1 ni en E1.5; ninguna encuesta de Sintonía sin cerrar. Se mira en la consola y en `e15_encuestas`.
- [ ] **3.3 · Respaldo del teléfono de Sintonía** (copia de WhatsApp del propio teléfono). Si algo sale mal, el número y sus grupos se recuperan desde ahí; Evolution no es respaldo.
- [ ] **3.4 · Grupos de E1:** con la decisión m2, Sintonía sale de los grupos cerrados de E1. Se anota cuántos (un conteo, sin nombres).
- [ ] **3.5 · Aviso v3 publicado** (m4) y enlazado en la bienvenida de E1.5.
- [ ] **3.6 · Variables del servidor de Evolution** (José, en Hostinger): el 28/11 los votos ya se descifran, así que el guardado de mensajes nuevos está encendido. Falta confirmar que el historial está apagado y fijar la retención. Si se cambia algo, se reinicia el contenedor y se repite con el número de prueba la prueba de §5.6 (una encuesta del motor y un voto). Si falla, **no se sigue**.
- [ ] **3.7 · Inventario en n8n:** lista de los nodos que nombran la instancia o el host (`Config` de `SW · Enviar`, `SW · Avisar revisor`, `Prueba · revisar Evolution`, «Ensayo · voz E1.5» y los que se agreguen). Se busca `sintonia-prueba` en todos los flujos.
- [ ] **3.8 · Exportar los flujos** a `n8n/flujos/` (sin credenciales, URL ni grupos). Es el punto de regreso si hay que devolverse (§6).
- [ ] **3.9 · Ventana elegida:** un día y hora sin planes y con las dos personas disponibles. La prueba del día siguiente (T+1) va en el calendario.

## 4. Migrar (día T)

Antes de empezar se escribe en el grupo del equipo «empiezo migración a las HH:MM». Solo una sesión trabaja en n8n.

| Paso | Qué | Cómo se comprueba |
|---|---|---|
| 4.1 | En `SW · Enviar`, poner `envios_pausados = true` | Un envío de prueba devuelve `envios_pausados` y avisa en el grupo del equipo |
| 4.2 | Crear la instancia nueva en Evolution con `syncFullHistory` apagado y los ajustes de §2 | `instance/fetchInstances` la muestra en estado `close` |
| 4.3 | Configurar el webhook con los 5 eventos y el encabezado de autenticación | «Prueba · revisar Evolution» (apuntando a la instancia nueva) muestra los 5 eventos y `enabled: true` |
| 4.4 | Escanear el QR desde el teléfono de Sintonía (WhatsApp → Dispositivos vinculados). **Solo con 4.1 en ✓:** el 6/12 se escaneó antes de pausar los envíos (v0.3). Si WhatsApp dice «Can't link new devices right now», no se insiste: se reintenta otro día (5/12) | `connectionState` = `open`. En el teléfono aparece el dispositivo vinculado |
| 4.5 | Revisar que **no** bajó historial: `e15_entrada` no recibe filas viejas y Evolution no muestra mensajes anteriores a T | Conteo de filas de `e15_entrada` igual al de antes de 4.4 |
| 4.6 | Cambiar la instancia en `SW · Enviar`, `SW · Avisar revisor` y los demás nodos del inventario (3.7); publicar cada uno | Buscar `sintonia-prueba` en todos los flujos: 0 resultados |
| 4.7 | En `E15-00`: `grupos_permitidos` con el grupo del equipo (los de E1.5 se agregan cuando existan), `eco` y `sonda` según §2; publicar | El flujo queda publicado con la versión nueva |
| 4.8 | Agregar el número de Sintonía al grupo del equipo **después** de poner el código `g_` en la descripción del grupo | Sale la bienvenida una sola vez (§5.1) |
| 4.9 | `envios_pausados = false` y publicar `SW · Enviar` | §5.2 pasa |
| 4.10 | Desvincular el número de prueba: en el teléfono de José, Dispositivos vinculados → cerrar la sesión de Evolution; en Evolution, `logout` de `sintonia-prueba` (todavía no se borra) | `connectionState` de la instancia de prueba = `close`. Va **antes** de 4.8 si el número de prueba está en el mismo grupo: con las dos instancias ahí, cada evento llega dos veces (v0.3, 6/12) |

### 4.1 Comandos (v0.2, 3/12)

Los pasos de Evolution se corren en el servidor con `bash n8n/conector/migrar.sh <paso>` (el repo clonado o la carpeta `n8n/conector/` copiada). Lee la llave del `.env` del relay de salida y no la muestra; lo que cambia algo pide `--si`, y sin `--si` dice qué haría. Prueba sin red: `node n8n/conector/prueba-migrar.cjs` (15 ✓, n = 0). Las rutas de la API son las de Evolution 2.x `[Por verificar en 2.3.8 con el primer «estado»]`: si un paso responde 404, se hace en el Evolution Manager.

| Paso | Comando | Si falla |
|---|---|---|
| Antes de 4.1 | `bash n8n/conector/migrar.sh estado` (instancias, estado y webhook de la de prueba con 5/5 eventos) | No se empieza |
| 4.2 | `MSG_LLAMADA="<texto aprobado>" bash n8n/conector/migrar.sh crear --si` (crea `sintonia` y comprueba `syncFullHistory = false`) | §6, primera fila |
| 4.3 | `bash n8n/conector/migrar.sh webhook --si` (copia url y encabezados de la de prueba, con los 5 eventos) | Ponerlo a mano en el Manager |
| 4.4 | QR en el Evolution Manager desde el teléfono de Sintonía; después `bash n8n/conector/migrar.sh conexion` hasta `open` | §6, primera fila |
| 4.5 | `bash n8n/conector/migrar.sh historial` (solo conteos) | Si hay mensajes de días anteriores: §6 |
| 4.6–4.9 | En n8n (persona en n8n o Claude por el navegador): instancia en los nodos del inventario 3.7, `grupos_permitidos`, `eco`, `sonda`, `envios_pausados`. En el servidor: `INSTANCIA` del relay de salida (§2.1) | §6, segunda fila |
| 4.10 | `bash n8n/conector/migrar.sh salir-prueba --si` | Cerrar la sesión desde el teléfono de José |
| §7 (T+1) | `CONFIRMO_510=si bash n8n/conector/migrar.sh borrar-prueba --si` | — |

## 5. Verificar (T y T+1), en el grupo del equipo

Cada prueba la escribe alguien que **no** tiene el teléfono de Sintonía en la mano.

| # | Prueba | Esperado |
|---|---|---|
| 5.1 | Entra el número de Sintonía al grupo (paso 4.8) | Una sola bienvenida; fila `grupo / participantes / add` en `e15_entrada`. Es la **primera vez** que se prueba la bienvenida con el número entrando (hasta el 28/11, n = 0). Si el grupo del equipo ya tuvo bienvenida (`t_bienvenida` en `e15_grupos`), **no** sale otra: eso es lo esperado (v0.3, 6/12) |
| 5.2 | Mensaje de prueba del motor (`SW · Enviar`, solo texto) | Llega desde el número de Sintonía. Un mensaje mandado directo por la API de Evolution no vuelve al webhook (no hay `SEND_MESSAGE` entre los 5 eventos): no sirve para probar 5.9 |
| 5.3 | Escribir «2» | Fila `voto` (y eco si está encendido) |
| 5.4 | Escribir «HUMANO» | Aviso a la persona del equipo; el motor no responde en el grupo |
| 5.5 | Sacar a alguien y volverlo a agregar | Nada en el grupo; filas `remove` y `add_otro` |
| 5.6 | Encuesta del motor (`Prueba · encuesta nativa`, apuntando a la instancia nueva) y alguien vota, cambia el voto y lo quita | Fila en `e15_encuestas`; tres filas `voto_encuesta` en `e15_entrada` con el mismo `encuesta_id` y el mismo `votante` (seudónimo) |
| 5.7 | Un sticker de Sintonía | Fila `sticker` con la huella conocida |
| 5.8 | Forzar un error (el webhook de «Prueba · flujo de errores») | Aviso de «SW · Errores del motor» en el grupo del equipo |
| 5.9 | La persona del equipo escribe desde el teléfono de Sintonía | El motor lo ignora (`propio`); si m3 = (a), se prueba la pausa del grupo |
| 5.10 | T+1, a la mañana siguiente: `connectionState` | Sigue `open`; no hubo desconexiones ni avisos de WhatsApp en el teléfono |

**Listo cuando:** 10 de 10. Se anota en `CHANGELOG.md` con «n = 0, grupo del equipo».

## 6. Devolverse (si algo falla)

| Si… | Entonces |
|---|---|
| Falla 4.2–4.5 (instancia, webhook, QR o bajó historial) | `envios_pausados` sigue en `true`. Se desvincula el teléfono de Sintonía (Dispositivos vinculados) y se borra la instancia nueva. El número de prueba sigue igual. Si bajó historial: se borra la instancia y se pregunta a José si hay que limpiar la base de Evolution |
| Falla una prueba de §5 | Se vuelve a poner la instancia de prueba en los nodos del inventario (con la exportación de 3.8) y se reconecta `sintonia-prueba` (QR desde el teléfono de José). El número de Sintonía queda vinculado pero sin uso hasta corregir |
| WhatsApp muestra una advertencia o bloquea el número | Se para todo y se desvincula Evolution. El teléfono de Sintonía sigue funcionando a mano (E1). Es el riesgo de usar un conector que no es la API oficial de Meta; se anota en riesgos |

## 7. Cerrar (T+1)

- [x] Borrar la instancia `sintonia-prueba` en Evolution (después de 5.10 en ✓). Hecho el 7/12 a las 10:58.
- [ ] Quitar el número de prueba del grupo del equipo si ya no hace falta.
- [ ] Marcar en `e15_grupos` y `e15_encuestas` las filas del número de prueba.
- [ ] `ESTADO.md` §0 y §1 (Motor E1.5 y Conector de WhatsApp): «número de Sintonía desde el DD/MM». Cerrar el pendiente 39 en lo que toca al número.
- [ ] `CHANGELOG.md` y `n8n/CHANGELOG.md` con la entrada de la migración.
- [ ] Exportar los flujos de nuevo a `n8n/flujos/`.
- [ ] `python3 tools/home.py` y el cierre del frente.

## 8. Riesgos

| Dimensión | Riesgo | Mitigación en este protocolo |
|---|---|---|
| Privacidad | Evolution baja el historial de E1 al vincular el número | `syncFullHistory` apagado antes del QR (4.2) y comprobación (4.5) |
| Privacidad | Los mensajes de las encuestas quedan guardados en Evolution | Se borran al terminar el ciclo del grupo (dec. equipo 28/11, noche; 3.6), declarado en el aviso v3 (m4) |
| Seguridad | La llave de la instancia termina en el repo o en un chat | Solo en credenciales de n8n y en el gestor del equipo; `tools/revisar-datos.py` antes de cada commit |
| Sesgo metodológico | E1 y E1.5 con un «+1» distinto | Decisión m1 (a) |
| Impacto emocional | Mensajes del motor que llegan dos veces o fuera de hora el día del cambio | `envios_pausados` durante toda la ventana (4.1–4.9) |
| Exclusión | Personas de E1 que siguen en grupos donde Sintonía ya no está | Despedida aprobada antes de salir (m2) |
| Conector no oficial (E1.5) | Bloqueo del número de Sintonía, que también es el de E1 | Respaldo (3.3), ventana sin planes y devolverse (§6) |
| Error visible del motor (E1.5) | Una falla en el grupo cuesta más confianza que una del mago | Las pruebas van solo al grupo del equipo hasta 10 de 10 |

## 9. Para la siguiente fase

- **JTBD:** el «+1 de confianza» es el mismo número en E1 y E1.5; sin eso, la comparación mide también el cambio de identidad.
- **Matriz de oportunidades:** el costo de cambiar de número (unos 90 minutos más las pruebas) es parte del costo de operar el servicio; cuenta para la hipótesis de «una versión más barata y suficiente».
- **Siguiente fase:** con la migración en ✓, el grupo real de E1.5 puede empezar en cuanto estén el aviso v3 y d3.

## 10. Registro

| Fecha | Qué pasó |
|---|---|
| 5/12, 18:20–18:50 | Por el Evolution Manager (API desde el navegador, sin servidor): estado ✓ (prueba `open`, webhook 5/5), 4.1 ✓ (`envios_pausados`), 3.7 ✓ (8 nodos en 7 flujos nombran la instancia de prueba), 3.4 ✓ (2 grupos de E1 con despedida), 4.2 ✓ y 4.3 ✓. 4.4 falló: el teléfono dice «Can't link new devices right now». Se devolvió con §6, primera fila, sin borrar la instancia nueva (queda `close`, 0 mensajes); `envios_pausados` en `false`. Reintento antes del MVP |
| 6/12, 10:26–11:00 | El QR pasó (perfil «Sintonía», 0 mensajes viejos: 4.5 ✓). 4.1 tarde: el escaneo fue antes de pausar; se pausó apenas se vio y no salió nada. 4.6 ✓ (8 nodos en 7 flujos, 0 menciones de la instancia de prueba), 4.7 sin cambios (`grupos_permitidos` = grupos del equipo), 4.10 ✓ antes de 4.8 para no duplicar eventos, 4.9 ✓, 4.8 ✓ en `g_5697542268` (Sintonía en 1 solo grupo). §5 (n = 0, grupo del equipo): 5.1 ✓ (sin bienvenida: el grupo ya la tuvo el 4/12), 5.2 ✓ (envío directo por Evolution), 5.3 ✓, 5.4 ✓ con arreglo (el aviso de E15-00 iba al grupo por la regla del 27/11; ahora va a `revisor_wa`, dec. 4/12), 5.5 ✓, 5.6 ✓ (4 filas: A, quitar, B, quitar; misma encuesta y mismo seudónimo), 5.7 ✓ parcial (huella guardada; el mapa no está en el repo), 5.8 ✓ (desde Sintonía a quien atiende), 5.9 ✓ (pausa por mensaje propio). Falta 5.10 (7/12), §7 y `INSTANCIA` del relay de salida. Hallazgo: un mensaje propio mandado por fuera del motor quedó escalado como «vacío» |
| 7/12, 08:41 | 5.10 (T+1) por el Evolution Manager, solo lectura (Claude, tarea programada): `connectionState` de `sintonia` = `open`, «Connected» en el Manager; `sintonia-prueba` sigue «Disconnected». José confirmó a las 9:30 que el teléfono de Sintonía no mostró avisos: **5.10 ✓, §5 en 10 de 10** (n = 0, grupo del equipo). §7 (borrar `sintonia-prueba`) espera su OK: es borrado permanente |
| 7/12, 10:58 | §7 con OK de José (10:56): `sintonia-prueba` borrada por la API del conector (`DELETE /instance/delete`, respuesta «Instance deleted»); en el conector queda solo `sintonia`, `open`. Antes se revisaron los 35 flujos de n8n: solo la nombra «Prueba · flujo de errores», apagado y sin disparador (candidato a archivar, pendiente 60). No se verificó en la base de Evolution que los mensajes de esa instancia se borraran con ella |
