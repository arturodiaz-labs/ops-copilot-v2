---
description: Agrega un servicio al equipo activo y lo valida en la telemetría
argument-hint: "<servicio>"
---

Agrega el servicio `$ARGUMENTS` al equipo activo. Sigue la skill `team-context`.

1. Obtén el archivo con `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" team path`.
2. Agrega `name`, `layer` (una de las `layers` de la organización) y `stack` si difiere del valor por defecto. Escribe `workload`, `telemetry_service` o `repo` solo si no siguen la convención.
3. Valida con `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" validate --live`. Si no aparece, busca nombres parecidos con `telemetry find --text <parte>` y pregunta.
4. Si hay módulo de código, lee `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" code config --service <servicio>` para completar `notes` con sus dependencias.
5. Pregunta si el servicio debe entrar en algún flujo y en qué posición.
6. Si la validación dice que otro equipo ya lo declara, no lo agregues: va en `external_deps` con su dueño.
