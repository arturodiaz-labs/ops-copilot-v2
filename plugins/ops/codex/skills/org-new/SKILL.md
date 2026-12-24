---
name: org-new
description: Genera el manifiesto de una organización nueva, fuera del plugin, y ayuda a completarlo
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `<organización>`.

Crea la organización `<argumentos>`. Sigue la skill `team-context`.

1. Si no hay nombre, pídelo. Usa minúsculas y guiones.
2. Ejecuta `node "<raíz>/bin/cli.mjs" modules` y pregunta qué herramienta de telemetría usa, si va a diagnosticar bugs, ataques o ambos, y dónde está su código. Para bugs, el módulo de código es obligatorio.
3. Genera la plantilla con `org new <organización> --telemetry <módulo> --code <módulo>`. Omite `--code` si no aplica. Agrega `--dir <carpeta>` si la quiere en otra carpeta.
4. Pregunta en un solo mensaje los campos obligatorios que falten. Ofrece descubrir los que se puedan comprobar en la telemetría, y confirma cada valor antes de escribirlo.
5. Valida con `validate --use <usos>` y corrige hasta que no haya errores. Muestra los avisos.
6. Sigue con `$ops:team-new`.
7. Pregunta si quiere enlazar la organización a un repositorio privado y vacío, o dejarla solo en esta máquina. Con su confirmación, ejecuta `org remote <url>`: sube el manifiesto, los equipos y los casos, y desde entonces cada diagnóstico sube el suyo. Otra persona se une con `$ops:setup <url>`.
