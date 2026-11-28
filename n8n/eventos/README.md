# Servicio de eventos · v0.1 (28 nov 2026) · prueba, n = 0

Un servicio pequeño que **crea eventos de WhatsApp** («Adjuntar → Evento») en un grupo y **cuenta las respuestas** (voy, no voy, tal vez). Se vincula al número como **un dispositivo más**, aparte de Evolution: Evolution no se toca y sigue haciendo todo lo demás.

Por qué existe: Evolution 2.3.8 no tiene ruta para enviar eventos, pero Baileys (la librería que usa por debajo) sí. El tercer mensaje de `/confirmado` dice «En el evento del grupo marquen si van»; en E1 el evento lo crea el mago a mano y en E1.5 nadie lo crea. Este servicio prueba si el motor puede crearlo.

**Estado:** verificado sin WhatsApp (17 de 17 pruebas de unidad, arranque, clave, lista de grupos). **Falta el envío real.** No es para el grupo de E1 ni para el número de Sintonía.

## Qué hace y qué no

| Hace | No hace |
|---|---|
| `POST /evento`: crea un evento en un grupo de la lista `GRUPOS` | Mandar texto, encuestas ni respuestas |
| Lee las respuestas al evento y guarda solo un seudónimo y el tipo | Guardar nombres, números o mensajes del grupo |
| `GET /evento?id=…`: conteos (voy, no voy, tal vez, respondieron) | Leer otros grupos ni chats de personas (los descarta sin descifrarlos) |
| Si hay `WEBHOOK`, avisa a n8n cada respuesta con su conteo | Escuchar fuera de `127.0.0.1` |

Frenos: clave en el encabezado `x-clave`, lista de grupos (R2 de `../relay/SPEC.md`), nada con `[corchetes]` ni `{plantillas}` (`n8n.N3`), un evento por grupo cada 10 s (R6) y `PAUSA=1` para no enviar (R7).

## Cómo probarlo (en el computador, con un número de repuesto)

Requisitos: Node 20 o más y un teléfono con WhatsApp de **un número de repuesto**, que no sea el de prueba de Evolution, el de Sintonía ni el de una persona del grupo. Ese número tiene que estar en un grupo de prueba con al menos 2 personas más.

```bash
cd n8n/eventos
npm install
npm run prueba                     # 17 de 17 ✓
npm run grupos                     # muestra un QR: escanéalo (WhatsApp → Dispositivos vinculados)
                                   # imprime el id (termina en @g.us) y el nombre de cada grupo, y sale
```

Copia el id del grupo de prueba (en los ejemplos va `120363000000000000@g.us`; cámbialo por el tuyo) y arranca el servicio. La clave la inventas tú y no va al repo:

```bash
CLAVE='una-clave-larga-de-prueba' GRUPOS='120363000000000000@g.us' SAL='otra-cosa' npm run inicio
```

En otra terminal:

```bash
curl -s -H "x-clave: una-clave-larga-de-prueba" http://127.0.0.1:8787/estado

curl -s -X POST http://127.0.0.1:8787/evento \
  -H "x-clave: una-clave-larga-de-prueba" -H "content-type: application/json" \
  -d '{"grupo":"120363000000000000@g.us","plan_id":"prueba","titulo":"Plan de prueba",
       "descripcion":"Salida sugerida 6:45 p. m.","inicio":"2026-11-30 19:30","fin":"2026-11-30 22:00",
       "lugar":{"nombre":"Lugar de prueba","direccion":"Cali"}}'
# → {"ok":true,"evento_id":"…"}

curl -s -H "x-clave: una-clave-larga-de-prueba" "http://127.0.0.1:8787/evento?id=EL_EVENTO_ID"
```

`inicio` y `fin` van en hora de Cali, `YYYY-MM-DD HH:mm`. `lugar.lat` y `lugar.lng` son opcionales.

## Qué revisar (prueba.E1 · n = 0)

| # | Qué | Cómo se ve |
|---|---|---|
| 1 | El evento aparece en el grupo con título, fecha, hora y lugar correctos | En Android **y** en iPhone |
| 2 | La hora es la de Cali | Si sale 5 h corrida, falla la zona |
| 3 | Tres personas responden «Voy», «No voy» y «Tal vez» | La terminal muestra cada respuesta y `GET /evento` da 1, 1 y 1 |
| 4 | Una persona cambia su respuesta | El conteo cambia y `respondieron` no sube |
| 5 | Reiniciar el servicio y responder otra vez | Sigue contando (el evento queda en `sesion/eventos.json`) |
| 6 | Un mensaje de texto en el grupo | El servicio no hace nada |
| 7 | Evolution, si está vinculado al mismo número | Sigue recibiendo y enviando normal |

Al terminar: desvincular el dispositivo desde el teléfono y borrar la carpeta `sesion/`.

## Riesgos y pendientes

- **Dos conectores no oficiales en un número.** No sé si eso sube el riesgo de bloqueo [Pendiente]. Por eso la prueba va con un número de repuesto.
- **Seguridad:** Baileys antes de 7.0.0-rc12 tiene una falla crítica que permite suplantar mensajes (CVE-2026-48063, publicada el 20/05/2026). Este servicio usa rc14. **Evolution 2.3.8 trae rc.9**, así que el conector actual está expuesto. Ver el CHANGELOG de `n8n/`.
- **El seudónimo puede no coincidir con el de `entrada.js`** cuando WhatsApp entrega el identificador LID en vez del número. Para contar no importa; para cruzar con la consola sí.
- **La sesión se guarda en archivos** (`useMultiFileAuthState`). Baileys lo desaconseja para producción: sirve para la prueba, no para E1.5.
- **Privacidad:** si pasa a E1.5, el aviso v3 tiene que nombrarlo. Guarda `messageSecret` (la llave del evento) y seudónimos, nunca nombres ni textos.
- **Comparabilidad:** el evento copia lo que hace el mago en E1, así que **no** cambia los textos de `/confirmado`.
