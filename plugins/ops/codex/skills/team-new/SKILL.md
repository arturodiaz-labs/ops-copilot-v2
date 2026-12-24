---
name: team-new
description: Genera el manifiesto de un equipo nuevo en la organización activa y descubre sus servicios
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `<equipo>`.

Crea el equipo `<argumentos>`. Sigue la skill `team-context`. `cli` es `node "<raíz>/bin/cli.mjs"`.

1. Si no hay nombre de equipo, pídelo. Usa minúsculas y guiones.
2. Genera la plantilla con `cli team new <equipo>`. Si falla porque no hay organización, sigue `$ops:org-new`. Si el equipo ya existe, avisa y no lo sobrescribas.
3. Pregunta en un solo mensaje: descripción, quién aprueba los diagnósticos, proyecto de código, y los nombres o prefijos de sus servicios. Ofrece también descubrirlos.
4. Para descubrir servicios, con `cli telemetry` y una ventana de la última hora:
   - Por dueño: `owned` lista los dueños. Pregunta cuál es el del equipo, guárdalo en `owner_tag` y lista sus servicios con `owned --owner <dueño>`.
   - Por nombre: `find --text <prefijo>`.
   - En el código, si hay módulo: `cli code repos --project <proyecto>`, y `cli code config --service <servicio>` para ver a qué servicios llama.
   - Muestra la lista y deja que el usuario confirme cuáles son del equipo.
5. Arma los flujos con el usuario: nombre, qué hace el usuario final, entrypoints, hops en orden y señal de éxito. Los servicios llamados que no son del equipo van en `external_deps`.
6. Valida con `cli validate --live` y corrige hasta que no haya errores. El equipo queda activo.
7. Si `cli org remote` muestra un repositorio, pregunta si quiere compartir el equipo y, con su confirmación, ejecuta `cli org push`. Nunca lo subas al repo del plugin.
