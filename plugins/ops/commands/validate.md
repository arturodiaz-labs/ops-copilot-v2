---
description: Valida los manifiestos de la organización y de sus equipos, y comprueba que los servicios y repos existan
argument-hint: "[archivo]"
---

1. Ejecuta `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" validate $ARGUMENTS`.
2. Si no hay errores, repite con `--live`. Solo hace consultas de lectura.
3. Muestra los errores con el campo exacto y propón la corrección de cada uno. Muestra los avisos aparte.
4. No edites sin confirmación.
