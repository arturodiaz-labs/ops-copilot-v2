---
name: setup
description: Une esta máquina a una organización, o crea una, e instala y conecta solo las herramientas que usa
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[carpeta o url de git de la organización]`.

Prepara esta máquina para diagnósticos productivos. `cli` es `node "<raíz>/bin/cli.mjs"`.

Haz las preguntas una por una, con opciones. Si el usuario ya respondió algo, no lo repitas. Se puede repetir cuantas veces haga falta: solo hace lo que falta.

1. Si `node` no existe o es anterior a la versión 22, pide confirmación e instálalo: `brew install node@22` en Mac, `winget install --exact --id OpenJS.NodeJS.LTS` en Windows.
2. **Uso:** pregunta si lo usará para bugs productivos (`bugs`), ataques (`attacks`) o ambos. Quien solo tenga acceso a la herramienta de red, por ejemplo ciberseguridad, elige solo red (`network`): verá qué pasó en el borde, sin medir el impacto en los servicios. Para bugs, el acceso al código es obligatorio. Para ataques es opcional: sin él, la vulnerabilidad queda sin confirmar.
3. **Organización:** ejecuta `cli org list`. Si no hay ninguna o el usuario quiere otra:
   - **Desde un repositorio:** cada empresa tiene el suyo, privado, con su `org.yaml`, sus equipos y sus casos. Si ya existe, pide la URL, o usa `<argumentos>`, y ejecuta `cli org add <url>`. De ahí se leen la organización y los equipos, se actualiza al abrir cada sesión, y ahí se suben los casos. También acepta una carpeta. Las herramientas de telemetría y de código ya vienen elegidas ahí: no las preguntes.
   - **Nueva:** si no existe, sigue `$ops:org-new`, que pregunta por esas herramientas.
   - **Ya está en esta máquina:** ejecuta `cli org remote`. Si no tiene repositorio, pregunta si quiere enlazarla a uno privado y vacío, o seguir solo en local. Explica que al enlazarla se suben el manifiesto, los equipos y los casos con sus mediciones, que cualquiera con acceso al repo los verá, y que desde entonces cada diagnóstico sube el suyo. Con su confirmación, ejecuta `cli org remote <url>`. En local todo funciona igual.
4. Valida con `cli validate --use <usos>`. No sigas si hay errores.
5. **Equipo:** muestra `cli team list` y pregunta cuál es el suyo. Actívalo con `cli team use <equipo>`, o sigue `$ops:team-new`.
6. **Diagramas:** pregunta si quiere que cada diagnóstico cree un diagrama del problema.
   - Sí: usa `--diagrams yes` en los pasos siguientes. El setup revisa si el plugin de diagramas existe y lo instala solo si falta.
   - No: usa `--diagrams no`. No se instala nada, y puede pedir un diagrama cuando quiera con `$ops:diagram`.
7. **Red (opcional):** pregunta si quiere sumar la red para ver qué se bloqueó en el borde y qué llegó al origen. Los proveedores disponibles los muestra `cli modules`.
   - No: sigue sin pedir nada más. Todo funciona igual.
   - Sí: si `org.yaml` no tiene `modules.network`, pide el nombre y el id de cada zona, sus hosts y qué servicios reciben ese tráfico. Agrégalo con la skill `team-context` y valida. Agrega `network` a los usos en los pasos siguientes.
   - **El token lo escribe la persona en su propia terminal, nunca en el chat.** Dale este comando, con la ruta ya resuelta, y espera a que diga que terminó: `node "<ruta>/bin/cli.mjs" network login`. Ahí ve qué permisos elegir, se abre el navegador, se prueba el token y se guarda en el llavero.
   - Si falla, `cli network status` dice la causa por zona. Puede repetirlo u omitir la red: lo demás sigue listo.
   - Para apagarla, `cli network off`. Para borrar también el token, `cli network logout`.
8. **Revisión previa:** ejecuta `cli setup --use <usos> --diagrams <yes|no> --check`. No instala nada. Muestra qué se va a instalar, con qué comando, y si falta iniciar sesión. Avisa que instalar acepta la licencia de cada herramienta, y pide confirmación.
9. Avisa que se puede abrir el navegador y ejecuta `cli setup --use <usos> --diagrams <yes|no>` con timeout de 10 minutos. El inicio de sesión lo hace la persona. Nunca pidas credenciales ni tokens en el chat.
10. Si el inicio de sesión falla desde aquí, pide al usuario que ejecute él mismo el comando que imprime, y repite el paso 9 con `--skip-login`. Si dice que la terminal no ve la herramienta, hay que reiniciarla y repetir.
11. Pregunta si tiene post-mortem anteriores en Markdown o texto. Con cada uno sigue `$ops:postmortem-new`, para no empezar sin conocimiento. Es opcional.
12. **Codex:** ejecuta `cli agents`, que instala los agentes. Después pide a la persona que abra `/hooks` y apruebe los de `ops`; no los apruebes tú. Sin eso no se bloquea la lectura del token ni un modelo no permitido. Compruébalo con `cli hook check`: si lo bloquea, están activos. Al final, pídele abrir una sesión nueva.
13. Resume en pocas líneas: organización, equipo, herramientas conectadas, para qué quedó listo y para qué no. Con red, di también qué zonas quedaron limitadas, según `cli network status`. Un uso que no esté en `Listo para` no está listo: no digas lo contrario.
