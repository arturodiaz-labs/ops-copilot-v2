---
name: affected
description: Genera el reporte de usuarios afectados (CSV segmentados y SQL de ajuste con guardas) para un incidente
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[flujo] [ventana] [firma o descripción del error]`.

Genera el reporte de usuarios afectados para `<argumentos>`, o para el incidente diagnosticado en esta conversación.

1. Reúne: flujo, servicios del equipo activo, ventana ISO-8601, la firma del error y la causa. Si falta la firma, obtenla con la skill `flow-diagnosis` o pregunta.
2. Lanza el agente `affected-users-reporter` con esos datos.
3. Muestra solo conteos por segmento, la ruta de la carpeta generada y los pasos para el equipo. No muestres listas de ids ni datos personales en el chat.
4. Recuerda que los SQL no llevan COMMIT y deben ejecutarse primero con su SELECT de verificación.
