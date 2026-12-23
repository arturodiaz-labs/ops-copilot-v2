---
description: Agrega o edita un flujo del equipo activo
argument-hint: "<flujo> [descripción]"
---

Agrega o actualiza el flujo `$ARGUMENTS` en la configuración del equipo activo. Sigue la skill `team-context`.

1. Obtén el archivo con `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" team path`.
2. Pide lo que falte: descripción, entrypoints, hops en orden, señal de éxito y notas.
3. Si un hop no está en `services`, ofrece agregarlo con los datos de `/ops:service-add`.
4. Después de editar, valida con `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" validate --live`. Avisa si no existe.
5. Edita solo la sección del flujo, antes de validar. Muestra el bloque final.
