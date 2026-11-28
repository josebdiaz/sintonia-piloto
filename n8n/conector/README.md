# Conector parchado · Evolution 2.3.8 (conector) con el arreglo de CVE-2026-48063 (s1-c, v0.1, 28/11/2026)

> Pendiente 53 de `ESTADO.md`. Opción s1-c de `n8n/SEGURIDAD-conector.md`. Verificación técnica sin WhatsApp (n = 0): falta construir la imagen en el servidor y repetir las pruebas con WhatsApp real (§3).

## 0. Qué cambia

| Pieza | Cambio | Por qué |
|---|---|---|
| Baileys rc.9 (`patches/baileys+7.0.0-rc.9.patch`, que Evolution ya aplica con `patch-package`) | Se agrega el arreglo de Baileys rc12: los mensajes de protocolo que solo pueden venir de nuestros propios dispositivos (respuesta de reenvío, historial, llaves de estado, migración de LID) se descartan si vienen de otro número | Es el arreglo de la librería. Cierra también el historial falso, no solo el mensaje falso |
| `whatsapp.baileys.service.ts` | Salen los disparadores de texto `requestPlaceholder` y `onDemandHistSync` | Cualquiera que escribiera esas palabras al número pedía un reenvío o una sincronización de historial. Sintonía no los usa |
| Lo demás | Nada | Votos descifrados, eventos de grupo y bienvenida, ya probados con WhatsApp real en Evolution 2.3.8, usan el mismo código |

Los mensajes con `requestId` (mensajes reales que el propio teléfono reenvía cuando uno no se pudo descifrar) **se siguen recibiendo**: con el arreglo de la librería solo pueden venir del teléfono de Sintonía. Descartarlos, como decía el borrador v0.1 de `SEGURIDAD-conector.md`, perdería votos reales.

## 1. Lo verificado aquí (28/11, sin WhatsApp, n = 0)

| Prueba | Resultado |
|---|---|
| El parche aplica sobre la etiqueta de Evolution 2.3.8 (commit `182c255`) | ✓ `git apply --check` y `patch-package` (`baileys@7.0.0-rc.9 ✔`) |
| `prueba-cve.mjs` con el parche: respuesta de reenvío falsa de un tercero, historial, llaves y LID de un tercero | 5 de 5 ✓: el mensaje falso no llega a `messages.upsert`; el reenvío del propio teléfono sí llega |
| La misma prueba **sin** el parche | 1 de 5: el «HUMANO» falso llega (la falla se reproduce) |
| Evolution compila (`tsc --noEmit` y `tsup`) | ✓ |
| Paso 4 de `construir.sh` (el parche quedó en el build) | ✓ con el parche · falla sin él |
| `docker build` | No corrido: sin Docker en la sesión de Claude. Se corre en el servidor (§2) |

## 2. Construir y cambiar la imagen (José, en Hostinger)

0. **Memoria (28/11):** el VPS es KVM 1 (1 CPU, 4 GB). Sin swap, compilar Evolution se queda sin memoria y el kernel mata Evolution, Postgres y Traefik. Antes de construir, confirmar `swapon --show` (desde el 28/11 hay `/swapfile` de 4 GB en `/etc/fstab`) y hacerlo en un horario sin pruebas en el grupo.
1. En el servidor, con este repo clonado o solo esta carpeta copiada: `bash n8n/conector/construir.sh`. Termina en `✓ sintonia/evolution-api:2.3.8-s1 lista`. Si dice `✗`, no se usa.
2. Anotar la imagen que corre hoy (`docker ps`, columna IMAGE; debería ser la imagen oficial de Evolution 2.3.8 o `latest`). Es la vuelta atrás.
3. En el `docker-compose.yml` de Evolution, cambiar solo la línea `image:` por `sintonia/evolution-api:2.3.8-s1`. **No tocar volúmenes, base de datos ni variables**: ahí vive la sesión del número.
4. `docker compose up -d` (solo el servicio de Evolution). Revisar en el gestor que la instancia siga **conectada**. Si pide QR, se escanea con el número de prueba (el personal del equipo, no el de E1).
5. Variables: confirmar historial apagado (`PROTOCOLO-migracion-numero.md` §3.6).

**Vuelta atrás:** volver a poner en `image:` la imagen del paso 2 y `docker compose up -d`. La sesión no se pierde porque los volúmenes no cambian.

## 3. Pruebas con WhatsApp real después del cambio (antes de dar s1-c por aplicado)

En el grupo del equipo, con el número de prueba:

1. Una encuesta del motor y un voto (`PROTOCOLO-migracion-numero.md` §5.6): la encuesta queda en `e15_encuestas` y el voto llega con seudónimo.
2. Pasos 1–12 de `prueba.P1` (`docs/prueba-entrada.html`).
3. Escribir `requestPlaceholder` y `onDemandHistSync` en el grupo: llegan como texto normal a E15-00 y en los registros del contenedor **no** aparece `requested placeholder resync` ni `requested on-demand sync`.
4. Registros del contenedor 10 minutos: sin errores nuevos de Baileys.

Si 1–4 pasan, s1-c queda aplicado (pendiente 53) y se anota la fecha en `n8n/CHANGELOG.md`. Si algo falla, vuelta atrás (§2) y se reporta.

## 4. Mantenimiento

Cada semana, mirar los [lanzamientos de Evolution](https://github.com/EvolutionAPI/evolution-api/releases). Cuando salga una estable con Baileys rc12 o más (s1-a), se vuelve a la imagen oficial y se repite §3.
