---
name: costs
description: Muestra cuánto costó un diagnóstico, o resume los costos por periodo, tipo, equipo o modelo
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si la persona no lo permite, detente y dilo.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill.

Muestra el costo de los diagnósticos: `<argumentos>`. `cli` es `node "<raíz>/bin/cli.mjs"`.

- **Un caso:** `cli cost show <caso>`. Sin caso, `cli cost last`.
- **Resumen:** `cli cost summary --by <tipo|equipo|modelo|mes|entorno>`, con `--from` y `--to` en ISO-8601 si piden un periodo.
- **Precios:** `cli cost prices` dice qué tabla se usa. Si no hay, explica que el costo sale como no disponible y ofrece crearla con `cli cost prices new`. Los precios los da la persona desde la página oficial de su proveedor: no los escribas de memoria.

Muestra los números tal como salen. No calcules ni estimes un costo por tu cuenta. `no disponible` no es cero.
