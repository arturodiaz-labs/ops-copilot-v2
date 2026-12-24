---
name: service-add
description: Agrega un servicio al equipo activo y lo valida en la telemetría
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `<servicio>`.

Agrega el servicio `<argumentos>` al equipo activo. Sigue la skill `team-context`.

1. Obtén el archivo con `node "<raíz>/bin/cli.mjs" team path`.
2. Agrega `name`, `layer` (una de las `layers` de la organización) y `stack` si difiere del valor por defecto. Escribe `workload`, `telemetry_service` o `repo` solo si no siguen la convención.
3. Valida con `node "<raíz>/bin/cli.mjs" validate --live`. Si no aparece, busca nombres parecidos con `telemetry find --text <parte>` y pregunta.
4. Si hay módulo de código, lee `node "<raíz>/bin/cli.mjs" code config --service <servicio>` para completar `notes` con sus dependencias.
5. Pregunta si el servicio debe entrar en algún flujo y en qué posición.
6. Si la validación dice que otro equipo ya lo declara, no lo agregues: va en `external_deps` con su dueño.
