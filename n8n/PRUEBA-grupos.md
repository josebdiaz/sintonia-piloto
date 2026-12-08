# Prueba de crear grupo · V1–V4 y G1–G8 (29/11/2026, n = 0)

> Dueño de `grp.V1–V4` y `grp.T1–T8` (antes en `PLAN-grupos.md` §7). Decidido (equipo, 29/11): **el flujo completo se prueba primero con el equipo**; cuando sea exitoso, se migra el número y va a una persona real. Las pruebas las corre el equipo (José y Kathe); si hacen falta más teléfonos, se suman Néstor y Juan José. Todo esto es verificación técnica (n = 1 por caso), no resultado.
> Construido (repo, 29/11, sin importar ni instalar): relay de salida v0.3 con `POST /grupo` y `/grupo/confirmar` (`relay/salida/grupo.mjs`, 19 ✓), filtro v0.4 con `GRUPOS_ARCHIVO`, `SW · Crear grupo` (`motor/crear-grupo.js`, 15 ✓), E15-00 con `grupos_motor` y el paso apagado en `SW · Reloj`.

## 0. Qué hace falta antes

| # | Qué | Quién |
|---|---|---|
| 0.1 | Un grupo de prueba en el backend: `experimento = E2`, `modo = prueba`, **3 personas del equipo** inscritas con su teléfono real, todas con consentimiento (o 2 aceptadas y 1 pendiente, para G2) | Equipo, por la landing con el enlace `exp=E2` |
| 0.2 | Teléfonos: (a) un Android y (b) un iPhone que **no** tengan guardado el número de prueba; (c) uno con la privacidad de grupos en «Mis contactos» (Ajustes → Privacidad → Grupos) | José y Kathe; Néstor o Juan José si faltan |
| 0.3 | Relay de salida v0.3 instalado **en pausa** con `GRUPOS_ARCHIVO`, `BACKEND_URL`, `RELAY_KEY`, `ENTREGADO_URL` y `ENTREGADO_TOKEN` (y el filtro v0.4 con el mismo `GRUPOS_ARCHIVO` en un volumen compartido) | Claude por la terminal de hPanel, con José |
| 0.4 | En n8n: `SW · Entregado` y `SW · Crear grupo` importados; columnas nuevas en `e15_grupos` (`origen`, `t_creado`, `n_agregados`, `n_por_enlace`, `n_sin_determinar`) y en `e15_encuestas` (`req_id`); credencial «Sintonia relay entregado (header)»; `solo_grupos` = el `g_…` de 0.1 | Gemini por MCP o el asistente de n8n (ver `IMPORTAR-resto.md`) |

## 1. V1–V4 · lo de Evolution 2.3.8 que no se ha visto

| Código | Qué se mira | Cómo | Qué se anota |
|---|---|---|---|
| `grp.V1` | Respuesta de `POST /group/create`: ¿trae `id` y `participants`? ¿Con número o con LID? ¿Cómo marca a quien no pudo agregar? ¿Llega `groups.upsert` al webhook con la descripción? | Formulario de `SW · Crear grupo` con el `g_…` de 0.1, con el relay **en registro** (`LOG=1`) | Forma de la respuesta (sin números). Si viene con LID y sin número, `n_sin_determinar` > 0: decidir si se corrige `agregadosDe` en `grupo.mjs` o se pregunta a `/group/participants` |
| `grp.V2` | Privacidad «Mis contactos» (teléfono c): ¿falla el agregado? ¿Evolution lo reporta por participante (403)? | Mismo grupo de 0.1, con el teléfono c adentro | Si sale `n_por_enlace = 1` y le llega el texto de E1 con su nombre y el enlace. Con esto se fija `relay.D3` (tope y pausa del respaldo) |
| `grp.V3` | **Decide si B sigue con gente real.** Cómo se ve, en (a) Android y (b) iPhone, que un número no guardado te agregue: aviso de número desconocido, botón de reportar, qué se lee primero. Y el mensaje privado del respaldo | Captura de pantalla en cada teléfono, apenas llega (antes y después de la bienvenida) | Si el aviso invita a reportar sin contexto, se vuelve al equipo con A («como E1») como alternativa |
| `grp.V4` | Ajustes: ¿`locked` deja solo a administradores cambiar datos? ¿Mensajes temporales apagados? ¿Existe «solo administradores agregan»? | Mirar la info del grupo en un teléfono | Si «solo administradores agregan» no se puede poner desde Evolution, se anota como diferencia con E1 |

## 2. G1–G8 · el flujo completo con el equipo

| # | Caso | Se espera |
|---|---|---|
| G1 | Parche completo (3 de 3) → formulario | Reclutamiento cerrado por el motor, grupo creado con los 3, fila en `e15_grupos` (origen motor), confirmado en el relay, `grupo_creado` en `eventos`, bienvenida **una sola vez**, aviso con «3 de 3 agregados, 0 por enlace» |
| G2 | Parche con 2 de 3 → formulario | Nada se crea; aviso «faltan_1»; el grupo sigue en `reclutando` (el backend nunca excluye por el motor) |
| G3 | El formulario otra vez con el mismo `g_…` | Nada nuevo: `ya_tiene_grupo` (no hay dos grupos de WhatsApp para un parche) |
| G4 | Un `g_…` que no está en `solo_grupos` | Nada se crea (`fuera_de_solo_grupos`) |
| G5 | Alguien escribe en el grupo nuevo | Llega a `e15_entrada` (con `grupos_motor = true` en E15-00); **sin** haberlo agregado a mano a `grupos_permitidos` ni a `GRUPOS` |
| G6 | Respaldo (teléfono c) | Texto de E1 por privado con nombre y enlace, después de la pausa al azar; entra con el enlace |
| G7 | SALIR por privado | Hoy llega al teléfono de prueba y lo atiende una persona (las respuestas privadas del respaldo todavía no pasan por el filtro: pendiente) |
| G8 | Reloj: `crear_grupo = true` en `SW · Reloj` con un parche que se completa | El grupo se crea solo en la siguiente vuelta (≤ 30 min) |

**Vuelta atrás:** `crear_grupo = false` y `activo = false` en `SW · Crear grupo`; borrar el grupo de WhatsApp a mano; quitar su entrada de `GRUPOS_ARCHIVO`.

## 3. Lo que falta después de este ensayo

- `relay.D3` con lo que muestren V1–V2 (`RESPALDO_MAX`, `RESPALDO_PAUSA_MIN_MS`, `RESPALDO_PAUSA_MAX_MS`; hoy 5 y 8–25 s, provisionales).
- Respuestas privadas del respaldo (SALIR o una pregunta) durante 72 h por el filtro, con `pid` (`PLAN-grupos.md` §8.2).
- Con gente real: el número dedicado (`PROTOCOLO-migracion-numero.md`), el aviso v3 con el texto de B (`PLAN-grupos.md` §4.1) y `todos = true` o el `g_…` del grupo real en `solo_grupos`.

## 4. Resultado del ensayo (7–8/12, verificación técnica, n = 1, teléfonos del equipo)

| Caso | Resultado |
|---|---|
| G1 | ✓ Grupo creado por el motor (21:50), `origen = motor`, bienvenida una sola vez |
| G2 | Omitido: los tres aceptaron antes del formulario (dec. José) |
| G3 · G4 | ✓ Nada nuevo con el mismo `g_…` ni con uno fuera de la lista |
| G5 | ✓ El «2» llegó a `e15_entrada` sin agregar el grupo a mano |
| G6 · grp.V2 | Sin probar: el teléfono C no tenía «Mis contactos». No bloquea el MVP (dec. José, 7/12) |
| G7 | SALIR por privado llegó al teléfono de Sintonía (lo atiende una persona) |
| grp.V1 | 1 agregado, 0 por enlace, 1 «sin determinar» de 2: Evolution no siempre devuelve el número; el respaldo podría no dispararse |
| grp.V3 | Android: «Sintonía added you · Group created today by Sintonía», sin aviso de número desconocido ni botón de reportar. iPhone sin captura |
| grp.V4 | Sintonía es el único administrador; temporales y quién agrega, sin anotar |
| relay.D4 | ✓ Sin pausa después de la bienvenida; ME APUNTO anotado |
| grp.G5 | ✓ (8/12) Parche de prueba completo → grupo creado por el motor en segundos, sin tocar n8n; el correo dijo «el motor ya está creando el grupo» |

| Respaldo v0.3.1 | ✓ (8/12) A Kathe no la agregaron; con la salida v0.3.1 Sintonía le mandó el enlace por privado y entró. El botón «Join group» de la vista previa no le funcionó; el enlace escrito sí. El nombre sale como lo escribió la persona («kathe») |

Hallazgo para decidir: la descripción del grupo muestra el `g_…` a los participantes (así lo pide `grp.G1`).

