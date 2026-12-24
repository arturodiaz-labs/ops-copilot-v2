#!/usr/bin/env bash
set -euo pipefail

node_ready() {
  command -v node >/dev/null 2>&1 && node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || (a === 22 && b >= 18) ? 0 : 1)'
}

main() {
  local ref="${OPS_COPILOT_REF:-main}" folder answer
  if ! node_ready; then
    if [ "$(uname)" != Darwin ] || ! command -v brew >/dev/null 2>&1; then
      echo "Falta Node 22.18 o superior. Instálalo desde https://nodejs.org y repite." >&2
      exit 1
    fi
    read -r -p "Falta Node 22.18 o superior. ¿Lo instalo con brew install node? [s/N]: " answer
    [[ "$answer" == [sS]* ]] || exit 1
    brew install node
    hash -r
    node_ready || { echo "Esta terminal todavía usa otra versión de Node. Ábrela de nuevo y repite." >&2; exit 1; }
  fi
  folder="$(mktemp -d)"
  curl -fsSL "https://raw.githubusercontent.com/arturodiaz-labs/ops-copilot-v2/$ref/plugins/ops/bin/cli.mjs" -o "$folder/cli.mjs"
  node "$folder/cli.mjs" install --ref "$ref"
}

main
