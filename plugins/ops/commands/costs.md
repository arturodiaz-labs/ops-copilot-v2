---
description: Muestra cuánto costó un diagnóstico, o resume los costos por periodo, tipo, equipo o modelo
argument-hint: "[caso | por tipo | por equipo | por modelo | por mes] [periodo]"
---

Muestra el costo de los diagnósticos: `$ARGUMENTS`. `cli` es `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs"`.

- **Un caso:** `cli cost show <caso>`. Sin caso, `cli cost last`.
- **Resumen:** `cli cost summary --by <tipo|equipo|modelo|mes|entorno>`, con `--from` y `--to` en ISO-8601 si piden un periodo.
- **Precios:** `cli cost prices` dice qué tabla se usa. Si no hay, explica que el costo sale como no disponible y ofrece crearla con `cli cost prices new`. Los precios los da la persona desde la página oficial de su proveedor: no los escribas de memoria.

Muestra los números tal como salen. No calcules ni estimes un costo por tu cuenta. `no disponible` no es cero.
