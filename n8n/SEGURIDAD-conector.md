# Seguridad del conector · CVE-2026-48063 en Evolution 2.3.8 (v0.2, 28/11/2026)

> Pendiente 53 de `ESTADO.md`. Verificación técnica (n = 0): se leyó el código de Evolution y el aviso de GitHub; no se probó un ataque.
> Fuentes: aviso [GHSA-qvv5-jq5g-4cgg](https://github.com/advisories/GHSA-qvv5-jq5g-4cgg) (20/05/2026); `package.json` de Evolution en `main` (2.3.8) y `develop` (2.4.0); [lanzamientos de Evolution](https://github.com/EvolutionAPI/evolution-api/releases); etiquetas de la imagen `evoapicloud/evolution-api` en Docker Hub. Consultado el 28/11/2026.

## 0. En corto

- **La falla:** Baileys por debajo de 7.0.0-rc12 acepta una respuesta falsa por la vía de `placeholderResendMessage` y la convierte en un `messages.upsert` con remitente y texto inventados. También puede inyectar historial falso. Crítica (CVSS 4: 9,3), remota y sin interacción.
- **Qué significa para Sintonía:** un tercero que conozca el número podría hacer que al motor le llegue un voto, un «me apunto» o un HUMANO que nadie escribió. Afecta la **integridad de los datos de E1.5** (conteos, decisiones, errores) y la confianza del grupo, no la consola ni E1.
- **No hay versión estable de Evolution con el arreglo:** la 2.3.8 (23/11/2026, la que corre en Hostinger y la etiqueta `latest` de Docker) trae rc.9. Las 2.4.0-rc1 y rc2 (mayo 2026) también traen rc.9. Solo la rama `develop` (2.4.0, 23/11/2026) trae **rc13**, sin lanzamiento publicado.
- **Hallazgo extra:** Evolution 2.3.8 (y `develop`) pide un reenvío de *placeholder* cuando **cualquier persona** escribe el texto `requestPlaceholder`, y una sincronización de historial con `onDemandHistSync`. Esa es justo la vía de la falla. Con rc.9 abre la puerta; con rc12+ queda sin efecto práctico.
- **El motor no puede filtrar desde n8n:** Baileys marca esas respuestas con `requestId`, pero Evolution no lo manda en el webhook. El filtro tiene que ir en el conector.
- **v0.2 (28/11):** el parche de s1-c ya está construido y verificado sin WhatsApp en `n8n/conector/` (n = 0). Cambió frente a v0.1: en vez de descartar todo lo que llega con `requestId` (eso perdería votos reales que el propio teléfono reenvía), se trae el arreglo de Baileys rc12 a rc.9. Falta construir la imagen en Hostinger y las pruebas con WhatsApp real (`n8n/conector/README.md` §2–3).

## 1. Opciones (decide el equipo antes del grupo real de E1.5)

| # | Opción | Qué hay que hacer | A favor | En contra |
|---|---|---|---|---|
| s1-a | **Esperar** un lanzamiento estable de Evolution con rc12+ | Revisar los lanzamientos cada semana; actualizar la imagen al salir | Cero código propio | No hay fecha. Si no sale antes del grupo de E1.5, se cae a b o c |
| s1-b | **Imagen de `develop`** (2.4.0 con rc13) | Construir la imagen desde `develop` en Hostinger y repetir `prueba.P1` y la prueba de encuesta (`PROTOCOLO-migracion-numero.md` §5.6) | Arreglo de la librería, sin parche propio | Rama sin lanzar: puede romper votos, eventos de grupo o la bienvenida, que ya están probados en 2.3.8 |
| s1-c | **2.3.8 parchada** | Traer a Baileys rc.9 el arreglo de rc12 (descartar mensajes de protocolo «solo propios» que vienen de otro número) y quitar los disparadores `requestPlaceholder` y `onDemandHistSync`; historial apagado. Imagen propia (`n8n/conector/`) | Es el arreglo de la librería; cierra también historial y llaves falsas; no cambia nada de lo que ya pasó las pruebas | Imagen propia que hay que mantener hasta que salga s1-a |

**Decidido (equipo, José, 28/11): s1-c ahora y s1-a cuando salga.** Falta aplicarla (pasos 2–5 y pruebas de `n8n/conector/README.md` §3). Recomendación original (Claude): Es lo único que deja intacto lo que ya se verificó con WhatsApp real (votos descifrados, bienvenida, eventos de grupo) y cierra la vía concreta. s1-b cambia demasiadas piezas a la vez justo antes del grupo real.

## 2. El parche de s1-c

Vive en `n8n/conector/`: el parche (`sintonia-evolution-2.3.8.patch`), el script que construye y verifica la imagen (`construir.sh`), la prueba del arreglo (`prueba-cve.mjs`: 5 de 5 con el parche, 1 de 5 sin él) y los pasos para Hostinger, la vuelta atrás y las pruebas con WhatsApp real (`README.md`). Mientras esas pruebas no pasen, s1-c no está aplicado.

## 3. Controles que ya hay en el motor (no reemplazan el parche)

- `grupos_permitidos`: solo se atienden los grupos del Config (`entrada.js`). Un mensaje falso tendría que fingir el JID de un grupo permitido.
- Freno de corchetes (`n8n.N3`) y Revisor antes de enviar: limitan lo que sale, no lo que entra.
- Lo que cambia lugar, hora o precio pasa por una plantilla de la consola o por una persona (dec. equipo 27/11).

## 4. Riesgo (dimensión de seguridad y la segunda dimensión de E1.5)

Un voto o un HUMANO falsos son un error visible del motor en el grupo, que cuesta más confianza que uno del mago (instrucciones del Proyecto §5). Mientras no se aplique una opción de §1, E1.5 **no corre con personas reales**.
