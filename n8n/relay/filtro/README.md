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

## En el servidor (28/11)

- Carpeta `/root/sintonia-filtro/` con `filtro.mjs` (mismo sha que el repo) y `.env` (permisos 600: `DESTINO`, `GRUPOS`, `LOG`). **Los valores no van al repo.**
- Contenedor `sintonia-filtro` (`node:20-alpine`, `--restart unless-stopped`, 128 MB, red `evolution-api-iyhs_default`, sin puerto publicado).
- Webhook de la instancia de prueba en Evolution: `http://sintonia-filtro:8790/` con los mismos 5 eventos. La configuración anterior quedó en `/root/sintonia-filtro/webhook-antes.json`.

**Vuelta atrás (un comando):** poner otra vez en el webhook de la instancia la `url` que está en `webhook-antes.json` (`POST /webhook/set/<instancia>` con los mismos 5 eventos). El contenedor puede quedarse.

**Al migrar al número de Sintonía** (`../../PROTOCOLO-migracion-numero.md`): la instancia nueva también apunta al filtro, y su grupo entra en `GRUPOS` además de `grupos_permitidos` de E15-00.

## v0.2 en el repo (28/11, sin desplegar) · relay.D1

Con `BACKEND_URL`, `MOTOR_KEY` y `SAL_RELAY` en el `.env`, y `GRUPOS` como `jid=g_código`, cada mensaje sale hacia n8n con `sintonia.pid` y sin números, LID ni nombres (`../pid.mjs`). Sin esas variables se comporta como v0.1; con una sola, no arranca. En el servidor sigue la v0.1. Para encenderlo: copiar `filtro.mjs` y `../pid.mjs` (este importa `../pid.mjs`, así que va en `/root/sintonia-filtro/` con `pid.mjs` un nivel arriba o con la ruta ajustada), y poner `relay_pid = true` en Config de E15-00 solo cuando `relay.R1` (secreto de entrada) también esté.

## v0.3 en el repo (28/11, noche, sin desplegar) · R1

Con `SECRETO` (24 caracteres o más) en el `.env`, solo acepta `POST /in/<SECRETO>`; lo demás responde 401 y no llega a n8n (V2 de `../SPEC.md`: el secreto va en la ruta). Sin `SECRETO` se comporta como v0.2. Para encenderlo: poner `SECRETO` y cambiar la `url` del webhook de la instancia a `http://sintonia-filtro:8790/in/<SECRETO>`. Prueba: `node n8n/relay/filtro/prueba.mjs` (6 casos de R1 + 15 del filtro).

## Pendiente

- Ver pasar el primer mensaje real del grupo del equipo (`pasa` → `reenviado`) y una fila nueva en `e15_entrada` [Pendiente].
- Encender R1 (v0.3) y la salida (`../salida/`, R4–R8) después de Cali (pendiente 38).
