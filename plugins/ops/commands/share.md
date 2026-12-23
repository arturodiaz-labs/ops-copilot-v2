---
description: Sube los cambios de la organización y sus equipos al repositorio privado de la empresa, o la enlaza a uno
argument-hint: "[url de un repositorio privado y vacío]"
---

Comparte la organización activa: `$ARGUMENTS`. `cli` es `node "${CLAUDE_PLUGIN_ROOT}/bin/cli.mjs"`. No uses git en el directorio actual: es otro proyecto.

1. Ejecuta `cli org remote`.
2. **Sin repositorio:** si no hay una url, pídela. Explica que se suben la organización, los equipos y los casos con sus mediciones, y que los verá cualquiera con acceso al repo. Con su confirmación, ejecuta `cli org remote <url>`.
3. **Con repositorio:** valida con `cli validate`. Sin errores, di qué repositorio es y, con su confirmación, ejecuta `cli org push`. Si trajeron otra url, avisa que ya está enlazada y no la cambies.
4. Muestra lo que imprime. Si no se pudo subir, los cambios siguen en esta máquina: revisa el acceso y repite.
