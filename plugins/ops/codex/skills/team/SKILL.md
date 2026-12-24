---
name: team
description: Muestra o cambia el equipo activo y resume sus flujos y servicios
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[equipo]`.

1. Si `<argumentos>` trae un equipo, ejecuta `node "<raíz>/bin/cli.mjs" team use <argumentos>`.
2. Ejecuta `node "<raíz>/bin/cli.mjs" team list` y lee el archivo del equipo activo, que da `team path`.
3. Muestra: equipo activo, sus flujos con los hops en orden, la cantidad de servicios, las dependencias externas y la cantidad de known issues.
