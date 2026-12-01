# Plantillas de apertura y cierre (forma de trabajo 3.0, 30/11)

Copia el bloque que toca y llénalo. Nada más.

## Abrir una conversación

```
Frente: [Plataforma | Motor E1.5 | Operación | Investigación | Pitch | POP | Casa | Sync]
Traspaso: Quedó … · Falta … · Decidir …
Tarea: [una sola] → avanza «Ahora» #[n] (si no avanza ninguno, Claude la estaciona)
```

Claude lee solo el §0 de `ESTADO.md` (`sed -n '/^## 0\./,/^## 1\./p' ESTADO.md`) y lo que nombre la tarea.

## Cerrar: ¿liviano o completo?

| Cambió… | Cierre | Qué se toca |
|---|---|---|
| Nada (borrador, análisis, revisión) | Liviano | Solo el traspaso |
| Un pendiente o una decisión | Completo | Fila del §4 · línea en `estado/decisiones.md` · entrada en `CHANGELOG.md` · `bash tools/cierre.sh` |
| Una versión | Completo | Lo de arriba + §1 y la viñeta «Versiones» del §0 |
| El detalle de una pieza del motor | Completo | `estado/motor.md` o `n8n/CHANGELOG.md`; el §0 solo si cambia el camino crítico |

El §0 se toca solo si cambia el norte, el camino crítico, una versión o lo que hay que decidir.

## Entrada de `CHANGELOG.md` (sección «Repositorio», arriba)

```
### AAAA-MM-DD · Componente o frente: qué cambió (80 caracteres o menos)
- Qué cambió y dónde vive (archivo, versión, commit).
- Pendientes nuevos o cerrados: N, M. Decisiones: código (quién, fecha).
- Evidencia, si hay: n y estatus (verificación técnica, n = 0).
```

## Línea de `estado/decisiones.md` (arriba de «Desde el 30/11»)

```
- **dd/mm · quién:** qué se decidió (código si lo tiene). → dónde está el detalle
```

## Fila del §4 (40 palabras o menos)

```
| N | Qué falta, en una frase. Detalle en `archivo` §x | Qué bloquea | Quién | frente |
```

Conserva «Después de Cali» o «después de cerrar E1» si espera algo: `tools/tablero.py` lo lee. No escribas «Hecho» con mayúscula en una fila abierta.

## Traspaso (3 líneas)

```
- Quedó: … (archivo, versión o commit)
- Falta: … (quién)
- Decidir: … o «nada»
```
