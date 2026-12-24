---
name: validate
description: Valida los manifiestos de la organización y de sus equipos, y comprueba que los servicios y repos existan
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[archivo]`.

1. Ejecuta `node "<raíz>/bin/cli.mjs" validate <argumentos>`.
2. Si no hay errores, repite con `--live`. Solo hace consultas de lectura.
3. Muestra los errores con el campo exacto y propón la corrección de cada uno. Muestra los avisos aparte.
4. No edites sin confirmación.
