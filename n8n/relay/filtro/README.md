# Filtro de entrada · relay R2 · v0.1 (28 nov 2026)

Un servicio mínimo entre Evolution y n8n que **solo reenvía lo que E15-00 procesaría** y descarta el resto antes de que cueste una ejecución de n8n. Es la responsabilidad R2 de [`../SPEC.md`](../SPEC.md), adelantada sola (sin R1, R3–R8).

**Por qué (28/11):** el número de prueba es personal. En 24 h Evolution mandó a n8n ≈ 1.370 avisos (391 mensajes de chats privados, 208 de 7 grupos y 773 de entregado / leído), y cada aviso era una ejecución de E15-00 aunque se descartara. Plan de n8n: 2.500 al mes.

## Regla

La misma de `../../motor/entrada.js` v0.5, en el mismo orden:

| Evento | Pasa si |
|---|---|
| `group-participants.update`, `groups.update`, `groups.upsert` | El grupo está en `GRUPOS` |
| `messages.upsert` | `key.remoteJid` (o `data.remoteJid`) es un grupo de `GRUPOS` |
| `messages.update` | Lo anterior **y** es un voto de encuesta (entregado / leído se descartan: E15-00 los ignora) |
| Cualquier otro | No pasa |

Responde 200 a Evolution al instante y reenvía a n8n con hasta 3 intentos. **No guarda ni registra contenido**: con `LOG=1` escribe un motivo por evento (`pasa`, `reenviado`, `no_es_grupo`, …); sin él, un conteo cada 10 min.

## Pruebas (n = 0)

```bash
node n8n/relay/filtro/prueba.mjs         # 15 casos ficticios
node n8n/relay/filtro/prueba-cruce.mjs   # con los casos de prueba-entrada.js: nada que E15-00 procese se descarta
```

## En el servidor (6/12) · v0.4 en uso

Desde el 6/12 corre `filtro.mjs` v0.4 de `/root/sintonia-relay-b3/` con `GRUPOS_ARCHIVO=/grupos/grupos-motor.json` (volumen `sintonia-grupos`, solo lectura) y el mismo `.env` del 4/12. Sigue sin `SECRETO` (B1) ni `pid` (B2). Arranque: «filtro v0.4 · R1: no · grupos: 3 · archivo: true · pid: no». T2 (privado → `no_es_grupo`) y T3 (grupo del equipo → `reenviado`) ✓ (n = 1). Vuelta atrás: `/root/sintonia-relay/filtro/arrancar.sh`.

## En el servidor (29/11) · v0.3 instalado y apagado (reemplazado por la v0.4 el 6/12)

**Apagado:** sin `SECRETO`, sin `pid` (sin `BACKEND_URL`, `MOTOR_KEY` ni `SAL_RELAY`); se comporta como v0.1. El webhook de Evolution no cambió (`http://sintonia-filtro:8790/`, los mismos 5 eventos). Instalado el 29/11 a las 13:32 UTC (Claude por la terminal de hPanel, con José).

- Carpeta `/root/sintonia-relay/` con la estructura de `n8n/relay`: `pid.mjs` y `firma.js` en la raíz, `filtro/filtro.mjs`, `filtro/.env` (600: `DESTINO`, `GRUPOS`, `LOG`, iguales a los de v0.1) y `filtro/arrancar.sh`. Bajados del commit `1db5c49` con el mismo sha que el repo:
  - `pid.mjs` `921471ca…7998d` · `firma.js` `1d43533f…3c72e` · `filtro/filtro.mjs` `5226d013…dcc02` · `salida/salida.mjs` `52d0167a…37367`
- Contenedor `sintonia-filtro` (`node:20-alpine`, `--restart unless-stopped`, 128 MB, red `evolution-api-iyhs_default`, sin puerto publicado), `/root/sintonia-relay` montado de solo lectura en `/app` y `node filtro/filtro.mjs`. Arranque: «filtro v0.3 en 8790 · R1: no · grupos: 2 · pid: no».
- Comprobado: un evento de prueba desde el contenedor de Evolution llega y se descarta (`evento_no_mensaje`, nada a n8n).

**Vuelta atrás (probada en seco el 29/11):** `/root/sintonia-filtro.v0.1/volver.sh` vuelve a levantar `sintonia-filtro` con la v0.1 (copia completa de `/root/sintonia-filtro/` del 28/11, `filtro.mjs` sha `ace1cfb2…dc338`, y su `docker inspect` en `docker-inspect.json`, 600). Con argumentos (`volver.sh <nombre> none`) arranca una copia de prueba sin red. El webhook no hay que tocarlo. La vuelta atrás anterior (webhook directo a n8n con `webhook-antes.json`) sigue en las dos carpetas.

**Encender (fase B, no antes):** B1 = `SECRETO` en `filtro/.env`, `arrancar.sh` y la `url` del webhook a `/in/<SECRETO>`; B2 = relay.D1 (`BACKEND_URL`, `MOTOR_KEY`, `SAL_RELAY`, `GRUPOS` como `jid=g_código`) y después `relay_pid = true` en E15-00.

**Al migrar al número de Sintonía** (`../../PROTOCOLO-migracion-numero.md`): la instancia nueva también apunta al filtro, y su grupo entra en `GRUPOS` además de `grupos_permitidos` de E15-00.

## v0.2 en el repo (28/11, sin desplegar) · relay.D1

Con `BACKEND_URL`, `MOTOR_KEY` y `SAL_RELAY` en el `.env`, y `GRUPOS` como `jid=g_código`, cada mensaje sale hacia n8n con `sintonia.pid` y sin números, LID ni nombres (`../pid.mjs`). Sin esas variables se comporta como v0.1; con una sola, no arranca. En el servidor sigue la v0.1. Para encenderlo: copiar `filtro.mjs` y `../pid.mjs` (este importa `../pid.mjs`, así que va en `/root/sintonia-filtro/` con `pid.mjs` un nivel arriba o con la ruta ajustada), y poner `relay_pid = true` en Config de E15-00 solo cuando `relay.R1` (secreto de entrada) también esté.

## v0.3 en el repo (28/11, noche, sin desplegar) · R1

Con `SECRETO` (24 caracteres o más) en el `.env`, solo acepta `POST /in/<SECRETO>`; lo demás responde 401 y no llega a n8n (V2 de `../SPEC.md`: el secreto va en la ruta). Sin `SECRETO` se comporta como v0.2. Para encenderlo: poner `SECRETO` y cambiar la `url` del webhook de la instancia a `http://sintonia-filtro:8790/in/<SECRETO>`. Prueba: `node n8n/relay/filtro/prueba.mjs` (6 casos de R1 + 15 del filtro).

## Pendiente

- Ver pasar el primer mensaje real del grupo del equipo (`pasa` → `reenviado`) y una fila nueva en `e15_entrada` con v0.3 [Pendiente, paso 4 del 29/11].
- Encender R1 (v0.3), relay.D1 y la salida (`../salida/`, R4–R8) después de cerrar E1 (fase B, pendiente 38).
