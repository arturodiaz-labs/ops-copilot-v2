---
name: diagram
description: Dibuja el problema diagnosticado en esta conversación, o cambia si el diagrama se crea solo
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[auto | manual | detallado | qué mostrar]`.
- Esta skill te pide lanzar agentes: usa `spawn_agent` con su nombre en `agent_type`, sin copiarle la conversación. Si `cli context` trae `agents`, no los lances: haz tú su trabajo, uno después de otro.

`cli` es `node "<raíz>/bin/cli.mjs"`.

- Si `<argumentos>` es `auto` o `manual`, o pide activar o apagar los diagramas automáticos, ejecuta `cli diagrams <auto|manual>`, confirma el modo y termina. `auto` crea el diagrama después de cada diagnóstico. `manual` solo cuando alguien lo pide, y así cada diagnóstico cuesta menos.
- Si pide `detallado`, otro tipo de diagrama u otro estilo, avisa que tarda varios minutos y cuesta más, y lanza el agente `ops-incident-diagrammer` con el veredicto técnico, su cadena de impacto y `<argumentos>`. Cuando termine, guárdalo en el caso con `cli case --evidence <id> --attach <archivo>`.
- Si no, repite `cli diagnosis --evidence <id>` con el mismo diagnóstico y su campo `diagram`, con el formato de la sección "Diagrama" de la skill `flow-diagnosis` y lo que ya se midió. Actualiza el mismo caso.

Si no hay un diagnóstico, dilo y sugiere `$ops:diagnose`: no dibujes un problema sin medir.

Muestra al usuario el enlace al archivo y ábrelo si la aplicación lo permite.
