---
description: Muestra o cambia el equipo activo y resume sus flujos y servicios
argument-hint: "[equipo]"
---

1. Si `$ARGUMENTS` trae un equipo, ejecuta `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" team use $ARGUMENTS`.
2. Ejecuta `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" team list` y lee el archivo del equipo activo, que da `team path`.
3. Muestra: equipo activo, sus flujos con los hops en orden, la cantidad de servicios, las dependencias externas y la cantidad de known issues.
