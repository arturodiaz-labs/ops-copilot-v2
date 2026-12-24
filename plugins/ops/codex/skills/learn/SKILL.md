---
name: learn
description: Registra la firma y la causa de un caso ya revisado como known issue del equipo
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[id del known issue]`.

Convierte un caso ya revisado en un known issue del equipo activo. Sigue la skill `team-context`.

Usa el caso de esta conversación, o elige uno con `case list`. Léelo con `case show <caso>`. Si su `status` no es `aprobado` ni `corregido`, detente y sugiere `$ops:review`.

1. Extrae del caso: flujos afectados, firma que lo identifica en los logs, causa y acción.
2. Prueba la firma con `node "<raíz>/bin/cli.mjs" telemetry log-matches --services <servicios> --filter <firma>` en la ventana del incidente y en la del día anterior. Debe encontrar los casos y casi nada el día normal.
3. Muestra el bloque YAML propuesto, con el id `<argumentos>` si vino, y pide confirmación antes de escribir.
4. Escribe en el archivo que da `node "<raíz>/bin/cli.mjs" team path` y valida con `validate`.
5. Recuerda que, para que el resto del equipo lo tenga, se sube con `org push`, con su confirmación. Si `org remote` dice que no hay repositorio, queda solo en esta máquina.
