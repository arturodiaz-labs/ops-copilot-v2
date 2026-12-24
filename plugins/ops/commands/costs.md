---
description: Muestra los tokens que usó un diagnóstico, o resume el consumo por periodo, tipo, equipo o modelo
argument-hint: "[caso | por tipo | por equipo | por modelo | por mes] [periodo]"
---

Muestra el consumo de tokens de los diagnósticos: `$ARGUMENTS`. `cli` es `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs"`.

- **Un caso:** `cli cost show <caso>`. Sin caso, `cli cost last`.
- **Resumen:** `cli cost summary --by <tipo|equipo|modelo|mes|entorno>`, con `--from` y `--to` en ISO-8601 si piden un periodo.

Muestra los números tal como salen. No los conviertas a dinero: si lo piden, dales `cli cost summary --by modelo`, que trae los tokens de cada modelo, para que apliquen los precios de su proveedor. `no disponible` no es cero.
