#!/usr/bin/env bash
# Construye la imagen de Evolution 2.3.8 con el parche de Sintonía (s1-c, CVE-2026-48063).
# Uso, en el servidor (Hostinger) o en cualquier máquina con Docker y git:
#   bash construir.sh            → imagen sintonia/evolution-api:2.3.8-s1
# No usa ni pide claves. Ver n8n/conector/README.md.
set -euo pipefail

AQUI="$(cd "$(dirname "$0")" && pwd)"
ETIQUETA="2.3.8"
COMMIT="182c255ae351ff31043d7d6b872799b809338c42"   # etiqueta 2.3.8 de EvolutionAPI/evolution-api
IMAGEN="sintonia/evolution-api:2.3.8-s1"
TRABAJO="$(mktemp -d)"

echo "1/4 · Bajando Evolution $ETIQUETA…"
git clone -q --depth 1 --branch "$ETIQUETA" https://github.com/EvolutionAPI/evolution-api.git "$TRABAJO/evo"
cd "$TRABAJO/evo"
[ "$(git rev-parse HEAD)" = "$COMMIT" ] || { echo "✗ La etiqueta $ETIQUETA no apunta al commit esperado. No sigo."; exit 1; }

echo "2/4 · Aplicando el parche…"
git apply --check "$AQUI/sintonia-evolution-2.3.8.patch"
git apply "$AQUI/sintonia-evolution-2.3.8.patch"

echo "3/4 · Construyendo $IMAGEN (tarda varios minutos)…"
docker build -q -t "$IMAGEN" . >/dev/null

echo "4/4 · Verificando que el parche quedó dentro de la imagen…"
docker run --rm --entrypoint sh "$IMAGEN" -c \
  'grep -q "dropping spoofed self-only protocolMessage" node_modules/baileys/lib/Utils/process-message.js && \
   ! grep -rqs --include=*.js "fetchMessageHistory\|requestPlaceholderResend" dist' \
  && echo "✓ $IMAGEN lista: Baileys con el arreglo de rc12 y sin los disparadores de texto." \
  || { echo "✗ El parche no está en la imagen. No la uses."; exit 1; }

rm -rf "$TRABAJO"
