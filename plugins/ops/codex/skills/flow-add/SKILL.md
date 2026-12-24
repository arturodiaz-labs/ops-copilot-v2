---
name: flow-add
description: Agrega o edita un flujo del equipo activo
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `<flujo> [descripción]`.

Agrega o actualiza el flujo `<argumentos>` en la configuración del equipo activo. Sigue la skill `team-context`.

1. Obtén el archivo con `node "<raíz>/bin/cli.mjs" team path`.
2. Pide lo que falte: descripción, entrypoints, hops en orden, señal de éxito y notas.
3. Si un hop no está en `services`, ofrece agregarlo con los datos de `$ops:service-add`.
4. Después de editar, valida con `node "<raíz>/bin/cli.mjs" validate --live`. Avisa si no existe.
5. Edita solo la sección del flujo, antes de validar. Muestra el bloque final.
