#!/usr/bin/env bash
# Cierre completo en un comando (forma de trabajo 3.0, 30/11).
# Regenera el home y el tablero y corre todos los chequeos. Muestra una línea por
# chequeo; si uno falla, muestra el final de su salida.
#   bash tools/cierre.sh            # antes de git add
#   bash tools/cierre.sh --staged   # después de git add: suma revisar-datos --staged
cd "$(dirname "$0")/.." || exit 1
fallas=0
# El remoto del repo se llama gh (no origin). Lección del 30/11: un main local
# separado de gh/main hizo que el estado se armara sobre una base vieja.
base() {
  git fetch gh main --quiet || { echo "No pude traer gh/main (¿sin red?)"; return 1; }
  if git merge-base --is-ancestor gh/main HEAD; then return 0; fi
  echo "Tu main no contiene gh/main ($(git rev-parse --short gh/main)); tienes $(git rev-list --count gh/main..HEAD) commit(s) propios y te faltan $(git rev-list --count HEAD..gh/main)."
  echo "Alinea antes de commitear: git rebase gh/main si los commits propios son tuyos; si no, pide a Claude el script de alineación."
  return 1
}
paso() {
  local nombre="$1"; shift
  local out; out="$("$@" 2>&1)"
  if [ $? -eq 0 ]; then echo "✓ $nombre"; else echo "✗ $nombre"; echo "$out" | tail -8 | sed 's/^/    /'; fallas=$((fallas+1)); fi
}
paso "Base al día con gh/main" base
paso "Estado liviano"  python3 tools/revisar-estado.py
paso "Home"            python3 tools/home.py
paso "Home --check"    python3 tools/home.py --check
paso "Tablero (JSON)"  python3 tools/tablero.py
paso "Tablero (HTML)"  python3 tools/tablero-html.py
paso "Códigos"         python3 tools/revisar-codigos.py --cambios
if [ "${1:-}" = "--staged" ]; then paso "Datos (staged)" python3 tools/revisar-datos.py --staged; fi
echo "---"
git status --short -- ESTADO.md CHANGELOG.md estado index.html tablero tools | sed 's/^/  /'
[ $fallas -eq 0 ] && echo "✓ Cierre listo · sube con: git -c push.negotiate=true push gh main" || { echo "$fallas chequeo(s) en ✗: no hagas push"; exit 1; }
