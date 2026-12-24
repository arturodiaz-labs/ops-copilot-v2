---
name: review
description: Aprueba, corrige o rechaza un diagnóstico guardado. Así aprende para los próximos incidentes
---

- `<raíz>` es la carpeta del plugin, tres niveles arriba de la carpeta de este archivo. Reemplázala por su ruta completa.
- Ejecuta `cli`, que es `node "<raíz>/bin/cli.mjs"`, fuera del sandbox desde el primer intento, porque usa la red y escribe en `~/.ops-copilot`: `sandbox_permissions` en `require_escalated` y `prefix_rule` en `["node", "<raíz>/bin/cli.mjs"]`. Si este entorno no deja pedir ese permiso, ejecútalo sin pedirlo. Detente y dilo solo si la persona lo niega o si el comando falla por red o por escritura.
- `<argumentos>` es lo que la persona escribió junto al nombre de esta skill, en este orden: `[caso] [aprobado | corregido | rechazado]`.

Revisa un diagnóstico: `<argumentos>`. `cli` es `node "<raíz>/bin/cli.mjs"`.

1. Si no hay caso, usa el de esta conversación. Si tampoco hay, muestra `cli case list --pending` y pregunta cuál.
2. Lee el caso con `cli case show <caso>` y muestra en pocas líneas la causa propuesta, el servicio origen, la confianza y la ventana.
3. La decisión es de la persona. No la supongas ni la recomiendes. Pregunta en un solo mensaje lo que falte:
   - **Aprobado:** la causa es la propuesta. Pregunta qué acción lo resolvió.
   - **Corregido:** cuál fue la causa real, en qué servicio, y qué acción lo resolvió.
   - **Rechazado:** por qué no era. También sirve para retirar un caso ya aprobado. En un incidente parecido se avisa que esa causa no era.
4. Muestra lo que se va a guardar y, con su confirmación, ejecuta `cli case review <caso> --verdict <decisión>`, con `--worked "<qué lo resolvió>"`. Al corregir agrega `--cause "<causa real>"`, y `--origin <servicio>` o `--type <bug|incidente|ataque>` si cambian. Al rechazar agrega `--note "<motivo>"`.
5. Si `cli network candidates <caso>` muestra consultas nuevas que funcionaron, pregunta por cada una si quiere guardarla para otros incidentes. Es una decisión aparte de aprobar el diagnóstico. Con su sí, ejecuta `cli network learn <caso> --query <consulta> --interpretation "<cómo se lee, según la persona>" --limits "<qué no prueba>"`. Sin IP, dominios ni datos de nadie. Para retirar una, `cli network forget <consulta>`.
6. Muestra lo que imprime. Si el incidente ya se resolvió, sugiere `$ops:postmortem-new <caso>`.

Escribe solo lo que dijo la persona. Sin nombres de clientes, documentos ni credenciales. Si el comando dice que no está en `approvers`, no lo intentes de otra forma: indica quién puede aprobar.
