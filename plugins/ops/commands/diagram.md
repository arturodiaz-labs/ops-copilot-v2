---
description: Dibuja el problema diagnosticado en esta conversación, o cambia si el diagrama se crea solo
argument-hint: "[auto | manual | detallado | qué mostrar]"
---

`cli` es `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs"`.

- Si `$ARGUMENTS` es `auto` o `manual`, o pide activar o apagar los diagramas automáticos, ejecuta `cli diagrams <auto|manual>`, confirma el modo y termina. `auto` crea el diagrama después de cada diagnóstico. `manual` solo cuando alguien lo pide, y así cada diagnóstico cuesta menos.
- Si pide `detallado`, otro tipo de diagrama u otro estilo, avisa que tarda varios minutos y cuesta más, y lanza el agente `incident-diagrammer` con el veredicto técnico, su cadena de impacto y `$ARGUMENTS`. Cuando termine, guárdalo en el caso con `cli case --evidence <id> --attach <archivo>`.
- Si no, dibújalo con `cli case --evidence <id>`, con el formato de la sección "Caso y diagrama" de la skill `flow-diagnosis` y lo que ya se midió en esta conversación. Queda en la carpeta del caso.

Si no hay un diagnóstico, dilo y sugiere `/ops:diagnose`: no dibujes un problema sin medir.

Muestra al usuario el enlace al archivo y ábrelo si la aplicación lo permite.
