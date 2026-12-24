---
name: diagnose
description: Diagnostica un problema productivo en un flujo del equipo activo, clasificando primero si es un ataque o un bug
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `<flujo> <síntoma> [ventana, ej. 'desde 10:30' o '2h']`.

Diagnostica: `<argumentos>`

Sigue la skill `flow-diagnosis` paso a paso. Empieza siempre por el triage de ataque o bug y haz el análisis que corresponda a su resultado. Usa solo los servicios del equipo activo, salvo para el triage y para seguir a un atacante. Si falta el flujo, el síntoma o la ventana, pregunta una sola vez y luego continúa.
