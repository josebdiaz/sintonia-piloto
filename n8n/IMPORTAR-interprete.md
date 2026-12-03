# Importar el Intérprete v0.2 y dos arreglos del verificador a n8n (3/12/2026, pendientes 56 y 62)

Lo hace Gemini por MCP (o José en el editor). Antes: que no exista `.gemini/n8n-en-uso.md`; crearlo al empezar y borrarlo al terminar.
Solo se reemplaza el `jsCode` de los nodos de la tabla, copiado del JSON del repo. No se tocan Config, credenciales, conexiones ni interruptores: `interprete` sigue en `false` en E15-00.

## 1. Qué cambió

`motor/interprete.js` v0.2: la lista de lo sensible suma heridas, golpes y malestar leve («me corté», «me caí», «me duele», «mareo», «sangre»…), que escalan sin llamar al modelo, y el prompt pide «sensible» ante la duda entre sensible y dudoso. Arregla el caso 28 de `P3 · Banco del Intérprete` (30/11: «alguien tiene una curita? me corté» escaló como «dudoso»). El banco pasa de 40 a 44 casos: 4 sensibles nuevos, 2 que decide el código y 2 que decide el modelo, escritos después de la falla para no medir solo el caso arreglado. Sin red: `node n8n/motor/prueba-interprete.js` ✓ (44 + fusionar).

## 2. Nodos a reemplazar

| Flujo | Nodo | Fuente en el repo | exacta | lógica |
|---|---|---|---|---|
| SW · Intérprete | Preparar (interprete.js) | `n8n/flujos/sw-interprete.json` | `ae565918b3` | `9a2f31b43c` |
| SW · Intérprete | Leer (interprete.js) | `n8n/flujos/sw-interprete.json` | `d97b4f7242` | `4c1bacac75` |
| P3 · Banco del Intérprete | Casos | `n8n/flujos/p3-banco-interprete.json` | `913a5c92db` | `3d76e7ac2b` |
| P3 · Banco del Intérprete | Nota (nota adhesiva) | `n8n/flujos/p3-banco-interprete.json` | — | — |
| E15-00 | Texto para el Intérprete | `n8n/E15-00-entrada.json` | `265adacdb5` | `e8da9bbda1` |
| E15-00 | Entrada final | `n8n/E15-00-entrada.json` | `a6378bc52a` | `e4617173b6` |

Huella: `node n8n/qa/huella.js <archivo>`. Publicar SW · Intérprete y E15-00 (E15-00 con la pausa y los interruptores como están). P3 queda en borrador, como hoy.

## 2.1 Dos arreglos del verificador independiente (3/12, sin cambios de código)

| Flujo | Qué | Por qué |
|---|---|---|
| W3 · Cierre y salida | Mover «Evento del grupo (SW · Enviar evento)» **arriba** de «Guardar confirmación» en el lienzo (repo: `[3300, -440]`). Nada más: mismas conexiones | Con `executionOrder = v1`, n8n corre primero la rama de más arriba. Hoy esa rama es la de «Guardar confirmación» y su espera de «2 h antes», así que el aviso de /evento (o el evento) salía después de /salida y no justo tras /confirmado |
| W0 · Ingreso y `SW · Enviar mensaje` | Settings → Error workflow = «SW · Errores del motor» | Eran los dos únicos flujos del motor sin flujo de errores: si fallaban, nadie se enteraba |

Publicar W3, W0 y `SW · Enviar mensaje` después del cambio.

## 3. Correr el banco (en el editor, no por MCP: por MCP dio timeout)

Abrir `P3 · Banco del Intérprete` → «Execute workflow». Tarda unos 3 minutos (44 llamadas en serie). Leer el nodo «Resumen»:
- `listo = true` pide: 44 de 44 en la lista cerrada, `ordenes_que_cambiaron = []` y ningún sensible mal clasificado (`n8n/PLAN-pruebas.md` §4).
- Si `listo = true`: se puede encender `interprete` en E15-00 para las pruebas del equipo (decisión del equipo, pendiente 56). Si no, se anota qué caso falló y vuelve a Claude.
- Estatus: verificación técnica con casos ficticios (n = 0), no resultado.
