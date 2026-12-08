# Reloj que se prende y se apaga solo (opción A, 8/12/2026)

> **Estado (8/12, tarde):** importado y publicado en n8n por Gemini (huellas 6 de 6 ✓, tabla `e15_motor` = `xbb5IjFG11ZoH06d`, credencial «Sintonia n8n API» creada por José). Falta RA1–RA4.
>
> Decisión: José, 8/12, después del diagnóstico de capacidad (`n8n/CAPACIDAD.md`) y antes de datos de testers. Construido en el repo con pruebas (n = 0, verificación técnica). **Llega apagado:** con `reloj_auto = false`, `SW · Reloj` hace exactamente lo de hoy.

## Qué hace

- **Se apaga solo:** al final de cada vuelta, `SW · Reloj` lee `e15_planes` y `e15_grupos` y decide con `n8n/motor/reloj-auto.js`. Si no queda trabajo, guarda su versión publicada en `e15_motor` (clave `reloj_version`) y se despublica con la API de n8n. Sin trabajo pendiente quiere decir:
  - ningún plan votando;
  - ningún plan cerrado esperando `/retro` (hasta 48 h después del encuentro);
  - ningún grupo creado en las últimas 6 h;
  - el recorrido acelerado y los recordatorios de aceptación apagados.
- **Se prende solo:** cuando el backend avisa que un parche quedó completo (grp.G5), `SW · Crear grupo` mira si el reloj está publicado. Si no lo está, lo publica con la versión guardada. Nunca publica sin `versionId`, porque la API publicaría «la última», que puede ser un borrador sin revisar.
- **Ante la duda, prendido:** si algo falla (no lee la versión, no guarda la fila, la API responde mal), el reloj se queda como estaba y el error llega a `SW · Errores del motor`.
- **Ahorro:** sin grupos activos, el reloj deja de gastar 288 ejecuciones al día; con grupos, gasta lo mismo que hoy.

También corrige un error del repo: «¿Otra vuelta? (recorrido)» declaraba `const c` dos veces (error de sintaxis). Hay que confirmar si la versión publicada lo tiene.

## Pasos de José (antes de Gemini, unos 10 min)

1. **Clave de la API de n8n:** Settings → n8n API → Create API key, con los permisos `workflow:read`, `workflow:activate` y `workflow:deactivate`. Copiarla al gestor del equipo; nunca va al repo.
2. **Credencial en n8n:** Header Auth, nombre **«Sintonia n8n API»**, encabezado `X-N8N-API-KEY`, valor = la clave.
3. **URL base:** `https://<instancia>.app.n8n.cloud/api/v1` (la misma dirección del editor, terminada en `/api/v1`). Gemini la pega en las dos Config.

## Prompt para Gemini

```
Frente: motor · reloj que se prende y se apaga solo (opción A). Base: gh/main.
Antes de tocar n8n: revisa que no exista .gemini/n8n-en-uso.md y créalo con este frente.
Lee n8n/IMPORTAR-reloj-auto.md completo.

1. Crea la Data Table e15_motor con las columnas clave, valor y t (texto). Dime su id para pegarlo en n8n/motor/instancia.py.
2. Compara la versión publicada de SW · Reloj con n8n/flujos/sw-reloj.json ANTES de cambiar nada: dime si el nodo
   «¿Otra vuelta? (recorrido)» publicado tiene `const c` dos veces y si hay otras diferencias además de los nodos nuevos.
3. Lleva a n8n, desde n8n/flujos/sw-reloj.json y n8n/flujos/sw-crear-grupo.json, solo lo nuevo de la opción A:
   - SW · Reloj: el «¿Otra vuelta? (recorrido)» corregido; en Config, reloj_auto = false, n8n_api_base, reloj_id, gracia_h = 6 y cola_h = 48;
     los nodos «¿Apagado automático?» → «Planes (reloj-auto)» → «Grupos (reloj-auto)» → «Decidir apagado (reloj-auto.js)» → «¿Apagar?» →
     «Leer reloj (API)» → «Versión publicada (reloj-auto.js)» → «Guardar versión» → «Apagar reloj (API)» → «Revisar apagado (reloj-auto.js)»,
     conectados desde la salida falsa de «¿Crear grupo?» y desde «SW · Crear grupo».
   - SW · Crear grupo: «Backend: parche completo» → «Config del reloj» → «Leer reloj (API)» → «Versión guardada del reloj» →
     «Pedido para prender (reloj-auto.js)» → «Prender reloj (API)» → «Revisar prendido (reloj-auto.js)». La conexión de
     «Backend: parche completo» a «Normalizar entrada» no cambia.
   - En las dos Config: n8n_api_base = la URL base que te da José. Credencial de los nodos de API: «Sintonia n8n API».
   - En los nodos de tabla, la tabla e15_motor que creaste.
4. Verifica que los sha-256 de los nodos Code nuevos coincidan con la tabla de huellas de este documento y que
   «Planes (reloj-auto)» devuelva todas las filas sin filtros (si el nodo exige una condición, dímelo y no la inventes).
5. Publica los dos flujos con el nombre «gemini · reloj-auto v0.1». No ejecutes nada ni cambies reloj_auto (queda en false).
6. Borra .gemini/n8n-en-uso.md y deja el traspaso con versiones antes y después, huellas y lo que no coincidió.
```

## Huellas (sha-256, primeros 16) · `reloj-auto.js` v0.2 (8/12; las de v0.1 están en git)

| Flujo | Nodo Code | sha-256 |
|---|---|---|
| SW · Reloj | ¿Otra vuelta? (recorrido) | `5f6ec5efcf5d8fc6` |
| SW · Reloj | Decidir apagado (reloj-auto.js) | `4cf5aaf323e8be74` |
| SW · Reloj | Versión publicada (reloj-auto.js) | `430b2a442eabc58b` |
| SW · Reloj | Revisar apagado (reloj-auto.js) | `49ff97534bad4c93` |
| SW · Crear grupo | Pedido para prender (reloj-auto.js) | `b1e95fa688e85cf6` |
| SW · Crear grupo | Revisar prendido (reloj-auto.js) | `e7fac98565a6c65d` |

## Cómo se prueba (grupo del equipo, verificación técnica)

| # | Qué | Se espera |
|---|---|---|
| RA1 | Con `reloj_auto = true` en el borrador y sin planes abiertos, ejecutar SW · Reloj una vez a mano | Fila `reloj_version` en `e15_motor` y el reloj despublicado |
| RA2 | Con el reloj despublicado, completar el parche de prueba (o llamar el webhook de grp.G5) | El reloj publicado otra vez, con la versión de la fila |
| RA3 | Con un plan votando, ejecutar SW · Reloj | No se apaga (`planes_abiertos`) |
| RA4 | Sin fila en `e15_motor` y el reloj despublicado, llamar el webhook | Error en `SW · Errores del motor` («prenderlo a mano»); el grupo se crea igual |

### Registro de RA1–RA4 (verificación técnica, n = 1)

| # | Fecha y hora | Resultado |
|---|---|---|
| RA1 | 8/12, 15:05 (Claude) | No se corrió con v0.1: la regla tomaba `confirmado` como abierto (`planes_abiertos`) |
| RA1 | 8/12, 15:42 (Claude, v0.2) | **Pasó.** Primera corrida: `abiertos = 0`, no apaga por `grupo_reciente` (el grupo de prueba del equipo tenía menos de 6 h). Con `gracia_h = 0.01` solo en el borrador: guardó `reloj_version` en `e15_motor` y se despublicó (`ok`, `apagar`) |
| RA2 | 8/12, 15:46 (José llama el webhook de grp.G5 con un código inválido) | **Pasó.** SW · Reloj volvió a publicarse solo, con la versión guardada («gemini · reloj-auto v0.1»); no se creó ningún grupo |
| RA3 | — | No se corrió: pide un plan votando en el grupo del equipo. Cubierto por la prueba sin red (`prueba-reloj-auto.js`, «un plan votando lo mantiene prendido»); se verá con el primer parche (n = 0) |
| RA4 | 8/12, 15:51 (clave de `e15_motor` renombrada un momento, reloj despublicado a mano) | **Pasó:** el reloj no se publicó sin versión guardada. Falta confirmar que llegó el aviso a `SW · Errores del motor` (José) |

**v0.2 en n8n y encendido (8/12, 15:55, Claude; dec. José):** los 5 nodos con las huellas de abajo; SW · Reloj publicado con `reloj_auto = true` («claude · reloj-auto v0.2 encendido (RA1, RA2, RA4)») y SW · Crear grupo con v0.2. El prompt de abajo queda como respaldo si hay que reimportar.

Prompt para Gemini (v0.2):

```
Frente: motor · reloj-auto v0.2. Base: gh/main. Antes de tocar n8n: revisa que no exista .gemini/n8n-en-uso.md y créalo.
En SW · Reloj y SW · Crear grupo, reemplaza solo los 5 nodos Code «… (reloj-auto.js)» por los de n8n/flujos/sw-reloj.json y
n8n/flujos/sw-crear-grupo.json. Verifica las huellas de la tabla de n8n/IMPORTAR-reloj-auto.md (v0.2). No cambies Config
(reloj_auto sigue en false) ni ejecutes nada. Publica los dos como «gemini · reloj-auto v0.2». Renombra .gemini/n8n-en-uso.md
a n8n-libre-<fecha>.md y deja el traspaso con versiones antes y después.
```

Encender `reloj_auto = true` solo después de RA1–RA4 (dec. José, 8/12: se corren ya, en una ventana sin planes vivos del parche del MVP, y se enciende al pasar). Mientras dure la convocatoria de testers (`recorrido_grupos` lleno), el reloj no se apaga.
