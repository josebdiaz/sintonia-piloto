# Relay de salida · relay.R4–relay.R8 · v0.3 (29 nov 2026, tarde; v0.1 del 28/11 instalada en el servidor)

> **v0.3 (29/11, tarde, repo, sin instalar, n = 0):**
> - **relay.D4** (dec. equipo: «que avise»): al entregar, avisa a `ENTREGADO_URL` (`SW · Entregado`) con `{ req_id, id_mensaje, tipo, paso, grupo, grupo_id }`, sin texto. Sin `ENTREGADO_URL` y `ENTREGADO_TOKEN` no arranca. El aviso no frena la cola; si no llega tras 3 reintentos, relay.R8 `relay_entrega_sin_aviso`.
> - **Crear grupo** (grp.G1 = B, `grupo.mjs`): `POST /grupo` y `POST /grupo/confirmar`, firmados con relay.D2; `GRUPOS_ARCHIVO` (compartido con el filtro v0.4) guarda los grupos creados y solo cuentan los confirmados. Respaldo por enlace por la misma cola, a una persona. `RESPALDO_MAX` 5 y pausa de 8 a 25 s, provisionales hasta relay.D3.
> - **A quien organiza sin grupo** (ola.D8): `grupo` = `g_…` con `pid`; el backend ≥ 2.12.0 solo devuelve a quien organiza mientras el grupo recluta.
> - Pruebas: `node n8n/relay/salida/prueba-salida.mjs` (58) y `node n8n/relay/salida/prueba-grupo.mjs` (19).


n8n → **relay** → Evolution. Es la mitad de salida de [`../SPEC.md`](../SPEC.md); la de entrada es [`../filtro/`](../filtro/). **Instalada en pausa el 29/11** (n = 0): no manda nada; se enciende después de cerrar E1 (pendiente 38, fase B), junto con el cambio de `SW · Enviar` para que mande aquí en vez de a Evolution.

## Qué hace

| # | Qué | Cómo |
|---|---|---|
| — | Autenticar a n8n | `Authorization: Bearer <RELAY_TOKEN>`; comparación en tiempo constante; cuerpo de 16 KB como máximo |
| R5 | Frenar lo que no debe salir | Grupo fuera de `GRUPOS` o chat privado, `[corchetes]` o `{{llaves}}`, encuesta inválida (2 a 12 opciones, sin repetidas) y **firma** de relay.D2 (`../firma.js`): sin firma = `sin_aprobacion`; vencida o alterada = `firma_*` |
| — | No repetir | El mismo `req_id` en 24 h responde 409 |
| R4 | Cola que sobrevive a un reinicio | Archivo `COLA` (permisos 600), se escribe completo y se renombra. Reintentos a 2, 4, 8, 16, 32 y 64 s; máximo 24 h en cola. Un error 4xx de Evolution no se reintenta |
| R6 | Ritmo y orden | Por grupo: un mensaje a la vez, `PAUSA_MS` entre dos y `POR_MINUTO` en 60 s. Si el primero de un grupo falla, los de atrás esperan (no se desordena `/confirmado` × 3) |
| R7 | Interruptor | `POST /pausa` y `POST /reanudar` con `RELAY_ADMIN`; `PAUSA=1` arranca pausado. Con pausa, `/out` responde 503 y lo que ya estaba en cola no sale hasta reanudar. Es aparte de la pausa por grupo de n8n (`../../PAUSA-grupo.md`) |
| — | **A una persona (v0.2, 29/11, B1 del motor)** | Con `pid` en el mensaje (y `GRUPOS` con `jid=g_código`): el relay resuelve el número con `view=miembros_relay` del backend 2.11.0 (`BACKEND_URL` + `RELAY_KEY`), en memoria y 5 min, y cambia `@@NOMBRE@@` por el nombre de pila (d-acep.3). La firma de relay.D2 incluye el `pid` (`../firma.js` v0.2). Solo texto. El número y el nombre nunca van a la cola, a los registros ni a n8n; un `pid` que no está → `relay_persona_no_encontrada`. Sin `BACKEND_URL`/`RELAY_KEY` → 422 `persona_sin_backend` |
| R8 | Fallos a una persona | A `ERRORES_URL` (webhook de `SW · Avisar revisor` o del flujo de errores): `codigo` (`relay_corchetes`, `relay_evolution_400`, `relay_sin_entregar`, `relay_caducado`), `req_id` y `grupo_id`. **Nunca el texto** |

Respuestas de `POST /out`: `202 en_cola` · `409 repetido` · `422 <motivo>` · `401` · `413` · `503 pausado`. `GET /salud` (sin datos de nadie) y `GET /metricas` (conteos, con `RELAY_ADMIN`).

## Variables (`.env` del servidor; nunca en el repo)

`EVOLUTION_URL`, `EVOLUTION_KEY`, `INSTANCIA`, `BACKEND_URL` y `RELAY_KEY` (v0.2, para enviar a una persona; `RELAY_KEY` = la del backend 2.11.0), `RELAY_TOKEN`, `RELAY_ADMIN` (distinta de la anterior), `FIRMA_CLAVE` (la misma de la credencial de n8n, 32 caracteres o más), `GRUPOS` (los mismos del filtro), `ERRORES_URL` (opcional), `PUERTO` (8791), `COLA` (`./cola-salida.json`), `POR_MINUTO` (6), `PAUSA_MS` (1500), `LOG=1`.

**`POR_MINUTO` y `PAUSA_MS` son provisionales** hasta relay.D3, que se calcula con los registros de E1 después de Cali (`../SPEC.md` §10).

## Pruebas (n = 0)

```bash
node n8n/relay/salida/prueba-salida.mjs   # 46 casos (v0.2: 13 de personas) con un Evolution falso: T5–T11 de SPEC §8, firma, cola en disco, reinicio y R8
```

## En el servidor (6/12) · v0.3 en uso (B3)

Instalada el 6/12 (Claude por la terminal, con José) en `/root/sintonia-relay-b3/` (`pid.mjs`, `firma.js`, `salida/salida.mjs`, `salida/grupo.mjs` y `filtro/filtro.mjs` bajados del commit `8a4a574`, sha igual al repo). La carpeta del 29/11 sigue intacta: es la vuelta atrás.

- `.env` (600): las variables del 29/11 más `BACKEND_URL`, `RELAY_KEY`, `ENTREGADO_URL`, `ENTREGADO_TOKEN`, `GRUPOS_ARCHIVO=/grupos/grupos-motor.json`, `INSTANCIA=sintonia`, `GRUPOS` igual al del filtro y `PAUSA=1` (arranca en pausa: después de un reinicio hay que reanudar).
- `arrancar.sh` nuevo: monta `-b3` de solo lectura en `/app`, la cola en `sintonia-salida-cola` y el volumen `sintonia-grupos` en `/grupos`, con etiquetas de Traefik: `https://relay-sintonia.srv2205093.hstgr.cloud`, solo `/out`, `/grupo*` y `/salud` (Let's Encrypt). `/pausa`, `/reanudar` y `/metricas` solo desde la red de Docker.
- Pruebas (verificación técnica, n = 1, grupo del equipo): `prueba-b3-servidor.js` (20 ✓: token malo, sin firma, firma alterada, otra clave, corchetes, 409, orden, pausa con cola, sin texto ni números en los logs; 6 mensajes y 6 avisos de entrega) y un envío de `SW · Enviar mensaje` por el relay.
- Vuelta atrás: `/root/sintonia-relay/salida/arrancar.sh` (v0.1 en pausa) o `docker rm -f sintonia-salida`; en n8n, `salida_relay = false`.

## En el servidor (29/11) · v0.1 instalada y en pausa (reemplazada por la v0.3 el 6/12)

**En pausa:** `PAUSA=1` y nadie la llama: `SW · Enviar` sigue mandando directo a Evolution y `FIRMA_CLAVE` todavía no está en n8n. Instalada el 29/11 a las 13:34 UTC (Claude por la terminal de hPanel, con José).

- `/root/sintonia-relay/salida/` con `salida.mjs` (sha `52d0167a…37367`, igual al repo), `.env` (600), `arrancar.sh` y `hacer-env.sh` (escribe el `.env` sin mostrar valores y no pisa uno existente). Variables, todas puestas salvo `ERRORES_URL` (vacía): `EVOLUTION_URL` (la dirección interna de Evolution en la red de Docker, puerto 8080), `EVOLUTION_KEY`, `INSTANCIA`, `RELAY_TOKEN`, `RELAY_ADMIN` y `FIRMA_CLAVE` (tres claves nuevas y distintas, `openssl rand -hex 32`, solo en el servidor), `GRUPOS` (los del filtro), `PUERTO=8791`, `COLA=/cola/cola-salida.json`, `POR_MINUTO=6` y `PAUSA_MS=1500` (provisionales hasta relay.D3), `PAUSA=1`, `LOG=1`.
- Contenedor `sintonia-salida` (`node:20-alpine`, `--restart unless-stopped`, 128 MB, red `evolution-api-iyhs_default`, sin puerto publicado), `/root/sintonia-relay` de solo lectura en `/app` y la cola en el volumen propio `sintonia-salida-cola` (`/cola`; el archivo se escribe con permisos 600). Arranque: «salida v0.1 en 8791 · grupos: 2 · pausado: true».
- Pruebas del 29/11 desde un contenedor temporal en la misma red (verificación técnica, n = 0, nada a WhatsApp): `GET /salud` → 200 (`pausado: true`, `en_cola: 0`) · `POST /out` sin token → 401 · `POST /out` con token y sin firma → **503 `pausado`** (con la pausa puesta, `/out` responde 503 antes de mirar la firma; el 422 `sin_aprobacion` está cubierto por `prueba-salida.mjs` y se repite en B3 al reanudar) · `GET /metricas` sin clave → 401, con `RELAY_ADMIN` → 200 · el volumen de la cola quedó vacío.

**Vuelta atrás (probada en seco el 29/11):** `docker rm -f sintonia-salida` (nada depende de ella). `arrancar.sh <nombre> none <volumen>` levanta una copia de prueba sin red.

## Lo que falta para encenderlo

1. `SW · Enviar`: firmar (`../firma.js`) y mandar a `/out` en vez de Evolution; la llave de Evolution sale de n8n.
2. En el servidor: contenedor junto al filtro, en la misma red de Docker, detrás del mismo HTTPS; Evolution deja de estar expuesto.
3. Correr las pruebas de `../SPEC.md` §8 con el número de prueba y el grupo del equipo.
