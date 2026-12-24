---
name: costs
description: Muestra los tokens que usó un diagnóstico, o resume el consumo por periodo, tipo, equipo o modelo
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[caso | por tipo | por equipo | por modelo | por mes] [periodo]`.

Muestra el consumo de tokens de los diagnósticos: `<argumentos>`. `cli` es `node "<raíz>/bin/cli.mjs"`.

- **Un caso:** `cli cost show <caso>`. Sin caso, `cli cost last`.
- **Resumen:** `cli cost summary --by <tipo|equipo|modelo|mes|entorno>`, con `--from` y `--to` en ISO-8601 si piden un periodo.

Muestra los números tal como salen. No los conviertas a dinero: si lo piden, dales `cli cost summary --by modelo`, que trae los tokens de cada modelo, para que apliquen los precios de su proveedor. `no disponible` no es cero.
