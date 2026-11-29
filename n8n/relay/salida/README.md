# Relay de salida · R4–R8 · v0.1 (28 nov 2026)

n8n → **relay** → Evolution. Es la mitad de salida de [`../SPEC.md`](../SPEC.md); la de entrada es [`../filtro/`](../filtro/). **Sin desplegar** (n = 0): se enciende después de Cali (pendiente 38), junto con el cambio de `SW · Enviar` para que mande aquí en vez de a Evolution.

## Qué hace

| # | Qué | Cómo |
|---|---|---|
| — | Autenticar a n8n | `Authorization: Bearer <RELAY_TOKEN>`; comparación en tiempo constante; cuerpo de 16 KB como máximo |
| R5 | Frenar lo que no debe salir | Grupo fuera de `GRUPOS` o chat privado, `[corchetes]` o `{{llaves}}`, encuesta inválida (2 a 12 opciones, sin repetidas) y **firma** de relay.D2 (`../firma.js`): sin firma = `sin_aprobacion`; vencida o alterada = `firma_*` |
| — | No repetir | El mismo `req_id` en 24 h responde 409 |
| R4 | Cola que sobrevive a un reinicio | Archivo `COLA` (permisos 600), se escribe completo y se renombra. Reintentos a 2, 4, 8, 16, 32 y 64 s; máximo 24 h en cola. Un error 4xx de Evolution no se reintenta |
| R6 | Ritmo y orden | Por grupo: un mensaje a la vez, `PAUSA_MS` entre dos y `POR_MINUTO` en 60 s. Si el primero de un grupo falla, los de atrás esperan (no se desordena `/confirmado` × 3) |
| R7 | Interruptor | `POST /pausa` y `POST /reanudar` con `RELAY_ADMIN`; `PAUSA=1` arranca pausado. Con pausa, `/out` responde 503 y lo que ya estaba en cola no sale hasta reanudar. Es aparte de la pausa por grupo de n8n (`../../PAUSA-grupo.md`) |
| R8 | Fallos a una persona | A `ERRORES_URL` (webhook de `SW · Avisar revisor` o del flujo de errores): `codigo` (`relay_corchetes`, `relay_evolution_400`, `relay_sin_entregar`, `relay_caducado`), `req_id` y `grupo_id`. **Nunca el texto** |

Respuestas de `POST /out`: `202 en_cola` · `409 repetido` · `422 <motivo>` · `401` · `413` · `503 pausado`. `GET /salud` (sin datos de nadie) y `GET /metricas` (conteos, con `RELAY_ADMIN`).

## Variables (`.env` del servidor; nunca en el repo)

`EVOLUTION_URL`, `EVOLUTION_KEY`, `INSTANCIA`, `RELAY_TOKEN`, `RELAY_ADMIN` (distinta de la anterior), `FIRMA_CLAVE` (la misma de la credencial de n8n, 32 caracteres o más), `GRUPOS` (los mismos del filtro), `ERRORES_URL` (opcional), `PUERTO` (8791), `COLA` (`./cola-salida.json`), `POR_MINUTO` (6), `PAUSA_MS` (1500), `LOG=1`.

**`POR_MINUTO` y `PAUSA_MS` son provisionales** hasta relay.D3, que se calcula con los registros de E1 después de Cali (`../SPEC.md` §10).

## Pruebas (n = 0)

```bash
node n8n/relay/salida/prueba-salida.mjs   # 33 casos con un Evolution falso: T5–T11 de SPEC §8, firma, cola en disco, reinicio y R8
```

## Lo que falta para encenderlo

1. `SW · Enviar`: firmar (`../firma.js`) y mandar a `/out` en vez de Evolution; la llave de Evolution sale de n8n.
2. En el servidor: contenedor junto al filtro, en la misma red de Docker, detrás del mismo HTTPS; Evolution deja de estar expuesto.
3. Correr las pruebas de `../SPEC.md` §8 con el número de prueba y el grupo del equipo.
