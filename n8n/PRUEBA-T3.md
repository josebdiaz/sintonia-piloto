# Prueba del tramo T3 · continuidad con relojes cortos (3/12/2026, pendiente 55)

Paso 4 de `PARADA-y-RELOJ.md` §5.1. Grupo del equipo y número de prueba, nada con personas reales. Verificación técnica (n = 1 si corre con WhatsApp real), no resultado del piloto. Tiempo del equipo: unos 30 minutos, de los cuales unos 10 con el teléfono en la mano.

Qué prueba: que después de `/confirmado`, W4 y W5 manden solos `/checkpoint` → (`/todos` o aviso a una persona) → `/en_casa` → aviso de `/retro` a una persona → aviso de «todavía no en casa», con los textos de la consola 2.16.0, sin corchetes, sin duplicados y sin nombres.

## 0. Antes (Claude o José en el editor; 5 min)

1. Que no exista `.gemini/n8n-en-uso.md`; crearlo («T3 en curso»).
2. Un plan del grupo del equipo en estado `cerrado`, creado por W1 (así queda con `relojes = cortos` en `e15_planes`). Sale del guion de `PRUEBA-E2E.md` §6 o de la prueba del tramo T2. **Con 2 invitados** (los dos teléfonos que votan: W4 compara «Ya llegué» con `n_invitados` menos «No voy a poder»). **La hora del encuentro, unos 15 minutos después de empezar el paso 2, y antes de las 8:00 p. m.** (desde esa hora `/en_casa` pasa al día siguiente a las 10:00).
3. Config de prueba (se anota lo que había para volverlo igual en el §3):

| Flujo · nodo | Campo | Hoy | Para la prueba | Efecto |
|---|---|---|---|---|
| W5 · Config | `casa_h` | `3` | `0.1` | `/en_casa` 6 min después del encuentro (no lo acorta `factor_corto`) |
| W4 · Config | `ventana_h` | `3` | `1` | W4 deja de mirar el plan 1 h después |
| SW · Reloj · «Cada 30 minutos» | intervalo | 30 min | 1 min | El reloj corre cada minuto |
| SW · Reloj · Config | `w2`, `aceptacion`, `crear_grupo` | `true` / `false` / `false` | `false` / `false` / `false` | Solo W3, W4, W5, pausa y parada |

Con `relojes = cortos`, el motor ya divide entre 60: llegada a 1 min (`no_llega_min`), `/retro` a 1 min y revisión de «en casa» a 2 min (`continuidad.js` v0.2). `/hoy` **no se prueba aquí**: se omite cuando faltan menos de 2 h para el encuentro; está cubierto sin red en `node n8n/motor/prueba-continuidad.js`.

4. Publicar W4 y W5 si no están en la versión del repo (huella con `node n8n/qa/huella.js`), y después `SW · Reloj`. El grupo del equipo, fuera de la pausa.

## 1. Guion (teléfonos: Kathe y un segundo teléfono del equipo; con uno solo, el conteo queda incompleto y se anota)

| # | Hora | Qué pasa en el grupo | Quién | Pasa si |
|---|---|---|---|---|
| T3.1 | Encuentro | Llega la encuesta «¿Ya llegaron?» (Ya llegué · Voy en camino · No voy a poder) | Motor | Una sola vez; fila en `e15_encuestas` |
| T3.2 | +0–1 min | Kathe vota «Ya llegué»; el segundo teléfono vota «Voy en camino» | Equipo | Dos filas en `e15_entrada` con `conteos` y `n_votantes` |
| T3.3 | +1–2 min | No sale `/todos` (falta una persona); llega a quien atiende el aviso de llegada con conteos («1 de 2 … 1 en camino»), sin nombres | Motor | Un solo aviso; fila en `e15_escalamientos` |
| T3.4 | +3 min | El segundo teléfono cambia a «Ya llegué» | Equipo | Sale `/todos` una vez (si ya se mandó el aviso, igual sale; se anota) |
| T3.5 | +6 min | Llega la encuesta «¿Ya en casa?» (Ya en casa · Todavía no) | Motor | Una sola vez |
| T3.6 | +7 min | Kathe vota «Ya en casa»; el segundo teléfono no vota | Equipo | — |
| T3.7 | +7–8 min | Quien atiende recibe «Toca /retro» (los enlaces personales van por una persona, como en E1). No sale nada al grupo (`retro_al_grupo = false`) | Motor | Un solo aviso, sin nombres |
| T3.8 | +8–9 min | Quien atiende recibe el aviso de «todavía no en casa» con conteos (1 de 2) | Motor | Un solo aviso; el grupo no recibe nada |
| T3.9 | +15 min | Nada nuevo en el grupo ni en los avisos | — | Sin repeticiones en 5 vueltas del reloj |

Además, en todo el tramo: ningún texto con corchetes, ningún nombre de quien no respondió, máximo un emoji por mensaje, y la parada no sube `n_errores` por los cambios de voto (CV1, `PARADA-y-RELOJ.md` §6). Quien atiende anota sus minutos en el enlace de cada aviso (va a «Mago in»).

## 2. Qué lee Claude después (por el navegador, solo lectura)

`e15_mensajes` (qué salió y a qué hora), `e15_encuestas`, `e15_entrada`, `e15_escalamientos`, `e15_parada` y las ejecuciones de W4 y W5 en esas vueltas. Queda en `n8n/CHANGELOG.md` como verificación técnica con su n.

## 3. Al terminar (obligatorio, `reloj.R2`)

1. `SW · Reloj` apagado o de vuelta a 30 min, como estaba antes.
2. `casa_h = 3`, `ventana_h = 3`, `w2 = true` (o lo que se anotó en el §0).
3. Borrar `.gemini/n8n-en-uso.md`.
4. Si algo falló: el número del paso, la hora y la ejecución de n8n; vuelve a Claude.
