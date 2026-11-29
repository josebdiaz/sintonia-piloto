# Backend · Google Apps Script

`Codigo_Piloto.gs` es el código completo del backend del piloto (E1 y E2). La versión está en el encabezado del archivo y en el tag `backend/vX.Y.Z`.

## Publicar una versión nueva

1. Abrir el proyecto de Apps Script del piloto y reemplazar todo el contenido de `Código.gs` por este archivo.
2. Guardar y correr **una vez** `probarMontaje` con ▶ Ejecutar (no con Depurar).
3. Implementar → Administrar implementaciones → editar (lápiz) la implementación actual → Versión: **Nueva versión** → Implementar.
   Así la URL `/exec` no cambia y no hay que tocar `piloto/assets/sintonia.js`.
4. Anotar en `CHANGELOG.md` la versión del código y el número de versión de la implementación.
5. Verificar: una acción nueva de esta versión no debe responder `accion_desconocida`.

## Propiedades del script

`SHEET_ID`, `ADMIN_KEY`, `MOTOR_KEY` (motor de E1.5), `RELAY_KEY` (relay de E1.5, desde la 2.11.0; distinta de las otras dos), `GEMINI_API_KEY`, `GEMINI_MODEL`, `PRICE_IN_PER_M`, `PRICE_OUT_PER_M`, `COSTO_HORA_HUMANA_COP` (opcional), `AVISO_VERSION`, `TOLERANCIA_MIN`.
Nunca se escriben en el código ni en este repositorio.

### Avisos por correo al equipo (`NOTIFICAR_A`)

- `NOTIFICAR_A`: uno o varios correos del equipo, **separados por coma** (por ejemplo `correo1@…,correo2@…`). Para que el monitor reciba los avisos, agrega su correo **aquí, en las propiedades del script** (Configuración del proyecto → Propiedades del script), no en el código: el repositorio es público.
- Qué llega: un correo cuando se inscribe un grupo, uno por cada aceptación nueva («Aceptó 1 persona más en «…»: 2 de 3», desde la 2.8.0) y uno cuando aceptan todos. Ninguno lleva nombres ni números de participantes.
- `AVISO_POR_ACEPTACION` (opcional, 2.8.0): `no` apaga el aviso por cada aceptación; los de inscripción y «ya aceptaron todos» siguen.
- Para probarlo: `probarMontaje()` manda un correo de prueba a `NOTIFICAR_A`.

## Motor de E1.5 (2.11.0, pendiente 37)

Construida en la rama `claude/backend-motor-2.11` (28/11, noche) y **desplegada el 29/11** por el equipo, con `RELAY_KEY` en las propiedades y `probarMontaje()` corrido (lo informa José; pendiente 37). Fusionada a `main` el 29/11. QA: `node backend/qa/qa_backend.js` (147 de 147, casos `2.11.0`). La consola sigue congelada en 2.16.0.

| Qué | Llave | Hace |
|---|---|---|
| `view=motor` (`n8n.N27`) | `MOTOR_KEY` (o `ADMIN_KEY`) | Solo grupos E1.5. Por grupo: estado, modo, `tipo_grupo`, `n_invitados`, `n_consentidos`, hora de la última aceptación, código de invitación mientras recluta, disponibilidad del grupo y de cada `pid`. Por plan: estado, opciones, elegida, horas, conteos (`n_apuntados`, `n_llegaron`, `n_en_casa`), votos y estado por `pid`, mensajes marcados, quién respondió retro y usabilidad, pulso del mago. **Sin nombres, números, preferencias ni nombre del grupo.** `?grupo_id=` limita a un grupo |
| `crear_plan` | `MOTOR_KEY` | Igual que en la consola; el motor solo en grupos E1.5 (`solo_e15`). Con `req_id`, un reintento no duplica |
| `cerrar_reclutamiento` | `MOTOR_KEY` | `grp.G2`: el motor solo cierra un grupo E1.5 **completo**. Si faltan personas responde `faltan_personas` y **no excluye** (solo una persona puede excluir). Repetir sobre un grupo activo responde `ya_estaba` |
| `view=miembros_relay` | `RELAY_KEY` | `grp.G3` y `grp.G4`: para crear el grupo de WhatsApp. Grupo E1.5 activo: nombre del grupo y, por persona, `pid`, rol, WhatsApp y nombre de pila. No responde con `MOTOR_KEY` ni si `RELAY_KEY` coincide con otra llave |
| Eventos `grupo_creado`, `invitacion_enviada`, `recordatorio_org` | `MOTOR_KEY` | Sin `pid` ni números; canal `E2`. El motor no registra eventos en grupos de E1 |

Al publicarla: agregar `RELAY_KEY` en las propiedades, correr `probarMontaje()` (no hay hojas nuevas) y «Nueva versión». El flujo W1 apaga su formulario «Plan creado» solo después de probar que da lo mismo por las dos entradas (pendiente 49).

## Historial

`git log --follow backend/Codigo_Piloto.gs` muestra cada versión. Las versiones 2.1.0 y 2.2.1 se reconstruyeron desde las copias de respaldo del equipo; la 2.2.0 no tiene copia propia (sus cambios están en 2.2.1).
