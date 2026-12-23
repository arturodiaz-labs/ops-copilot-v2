---
description: Propone la solución (código, infra o configuración) para el incidente diagnosticado en esta conversación
argument-hint: "[contexto adicional]"
---

Lanza el agente `solution-proposer` con el veredicto de esta conversación, el servicio origen, la versión desplegada (repo, tag y commit) si se resolvió, la salida de `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs" context <flujo>` y `$ARGUMENTS`.

Si en la conversación no hay diagnóstico, ejecuta primero la skill `flow-diagnosis`.

Muestra su propuesta. No apliques diffs ni comandos de infra: los aplica una persona.
