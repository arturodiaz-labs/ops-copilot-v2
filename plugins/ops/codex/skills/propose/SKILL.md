---
name: propose
description: Propone la solución (código, infra o configuración) para el incidente diagnosticado en esta conversación
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[contexto adicional]`.
- Esta skill te pide lanzar agentes: usa `spawn_agent` con su nombre en `agent_type`, sin copiarle la conversación. Si `cli context` trae `agents`, no los lances: haz tú su trabajo, uno después de otro.

Lanza el agente `ops-solution-proposer` con el veredicto de esta conversación, el servicio origen, la versión desplegada (repo, tag y commit) si se resolvió, la salida de `node "<raíz>/bin/cli.mjs" context <flujo>` y `<argumentos>`.

Si en la conversación no hay diagnóstico, ejecuta primero la skill `flow-diagnosis`.

Muestra su propuesta. No apliques diffs ni comandos de infra: los aplica una persona.
