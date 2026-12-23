#!/usr/bin/env bash
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if command -v cygpath >/dev/null 2>&1; then
  ROOT="$(cygpath -m "$ROOT")"
fi

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  echo "ops: falta Node 22 o superior. Sugiere al usuario ejecutar /ops:setup."
  exit 0
fi

echo "ops: $(node "$ROOT/bin/cli.mjs" session 2>&1)"
