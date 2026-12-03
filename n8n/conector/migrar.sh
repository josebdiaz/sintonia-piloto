#!/usr/bin/env bash
# Sintonía · migración al número de Sintonía (v0.1, 3/12/2026). Corre migrar.cjs en un contenedor en la red de Docker de Evolution,
# con las variables del relay de salida (EVOLUTION_URL interna y EVOLUTION_KEY), sin mostrarlas. Protocolo: ../PROTOCOLO-migracion-numero.md §4.1.
# Uso: bash n8n/conector/migrar.sh <estado|crear|webhook|conexion|historial|salir-prueba|borrar-prueba> [--si]
set -euo pipefail
ENV_FILE="${ENV_FILE:-/root/sintonia-relay/salida/.env}"
RED="${RED:-evolution-api-iyhs_default}"
AQUI="$(cd "$(dirname "$0")" && pwd)"
[ -r "$ENV_FILE" ] || { echo "✗ no encuentro $ENV_FILE (ENV_FILE=... para otra ruta)"; exit 2; }
exec docker run --rm --network "$RED" --env-file "$ENV_FILE" \
  -e INSTANCIA_PRUEBA="${INSTANCIA_PRUEBA:-sintonia-prueba}" -e INSTANCIA_NUEVA="${INSTANCIA_NUEVA:-sintonia}" \
  -e MSG_LLAMADA="${MSG_LLAMADA:-}" -e CONFIRMO_510="${CONFIRMO_510:-}" \
  -v "$AQUI/migrar.cjs:/m/migrar.cjs:ro" node:20-alpine node /m/migrar.cjs "$@"
