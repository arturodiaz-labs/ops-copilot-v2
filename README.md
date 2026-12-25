# ops-copilot

Diagnostica incidentes de producción desde Claude Code. Le cuentas qué está fallando y él mide la telemetría, separa un ataque de un bug, encuentra el origen, propone la solución y aprende de lo que tu equipo le corrige.

Cada empresa define sus herramientas, equipos y servicios en un repositorio privado propio. El plugin no trae datos de ninguna.

> **Versión 2.0 alpha.** Está en pruebas. Si tienes instalada la 1, el instalador [la reemplaza](#si-ya-tienes-la-versión-1).

## Contenido

**Empezar**
- [Qué hace y qué no](#qué-hace-y-qué-no)
- [El ciclo completo](#el-ciclo-completo)
- [Instalación](#instalación)
- [Configuración inicial](#configuración-inicial)
- [Red con Cloudflare (opcional)](#red-con-cloudflare-opcional)

**Usarlo**
- [Diagnosticar un problema](#diagnosticar-un-problema)
- [Buscar ataques](#buscar-ataques)
- [Solución, afectados y diagramas](#solución-afectados-y-diagramas)
- [Revisar un diagnóstico](#revisar-un-diagnóstico)
- [Post-mortem](#post-mortem)
- [Cómo aprende](#cómo-aprende)

**Administrarlo**
- [Organización, equipos y flujos](#organización-equipos-y-flujos)
- [Repositorio de la empresa](#repositorio-de-la-empresa)
- [Casos](#casos)

**Referencia**
- [Todos los comandos](#todos-los-comandos)
- [Consumo y límites](#consumo-y-límites)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Problemas frecuentes](#problemas-frecuentes)
- [Para quien desarrolla el plugin](#para-quien-desarrolla-el-plugin)

---

## Qué hace y qué no

| Hace | No hace |
|---|---|
| Consulta logs, trazas, métricas y código, solo en lectura | Cambiar algo en producción |
| Distingue un ataque de un bug, y dice qué tipo de falla es | Bloquear tráfico o usuarios |
| Muestra cada conclusión con su número y su confianza | Dar por confirmada una causa: eso lo hace una persona |
| Propone el parche, la configuración o la mitigación | Aplicar el parche, ejecutar SQL o crear tickets por su cuenta |
| Guarda cada caso y aprende de tus correcciones | Aprender de un diagnóstico que nadie revisó |

## El ciclo completo

```mermaid
flowchart LR
  A["Algo falla"] --> B["/ops:diagnose"]
  B --> C["Caso propuesto<br/>causa, solución y diagrama"]
  C --> D["/ops:review<br/>aprobar, corregir o rechazar"]
  D --> E["El incidente se resuelve"]
  E --> F["/ops:postmortem-new<br/>/ops:postmortem-load"]
  F --> G["Caso cerrado<br/>con la causa real"]
  G --> H["/ops:learn<br/>si puede repetirse"]
  G -. "vuelve como hipótesis en un incidente parecido" .-> B
```

| Momento | Qué haces | Comando |
|---|---|---|
| Hay un problema ahora o lo hubo | Pides el diagnóstico | `/ops:diagnose` |
| No hay un síntoma, pero quieres revisar | Buscas ataques | `/ops:attack-scan` |
| Lees el diagnóstico y sabes si sirvió | Lo apruebas, corriges o rechazas | `/ops:review` |
| El incidente ya se resolvió y se conoce la causa | Cargas el post-mortem | `/ops:postmortem-new` |
| La causa puede volver | La guardas como problema conocido | `/ops:learn` |

También puedes escribirlo con tus palabras: *"está fallando el onboarding desde las 10:30"*.

---

## Instalación

Un comando instala el plugin y configura tu máquina. Lo ejecutas en tu terminal, sin clonar nada.

**Necesitas:** Claude Code o Codex, git, y acceso a las herramientas de tu empresa. Hoy hay módulos para Dynatrace (telemetría) y Azure DevOps (código). Si falta Node 22.18 o superior, el instalador lo propone: con Homebrew en macOS y con `winget` en Windows.

### macOS

```bash
bash -c "$(curl -fsSL https://raw.githubusercontent.com/arturodiaz-labs/ops-copilot-v2/main/install.sh)"
```

### Windows

Instala antes [Git for Windows](https://git-scm.com/downloads/win): el plugin usa su Git Bash. Después, en PowerShell:

```powershell
irm https://raw.githubusercontent.com/arturodiaz-labs/ops-copilot-v2/main/install.ps1 | iex
```

`install.ps1` todavía no se probó en un equipo real.

### Qué pregunta

| Pregunta | Para qué |
|---|---|
| ¿Dónde lo instalo? | Claude Code, Codex o ambos, según lo que tengas |
| ¿Qué modelo usan los agentes? | El que trae cada agente, o uno fijo. Se elige por separado en cada entorno |
| ¿Para qué lo usarás? | Bugs, ataques, ambos o solo red. Decide qué accesos pide |
| ¿Cuál es tu organización? | Te une a ella con su URL de git o su carpeta. Si no tienes, la creas después con `/ops:setup` |
| ¿Cuál es tu equipo? | Define qué flujos y servicios se investigan |
| ¿Sumas la red? | Solo si tu organización la tiene. El token lo escribes ahí mismo |
| ¿Quieres diagramas? | Si dices que sí, instala el plugin de diagramas solo si falta |

Antes de instalar muestra qué va a hacer y pide confirmación. Reemplaza el plugin `ops` que tengas, incluida la versión 1. El inicio de sesión en cada herramienta lo haces tú en el navegador. Al terminar, dice para qué quedó listo y qué te falta hacer.

### Actualizar

Ejecuta el mismo comando. Propone lo que ya elegiste y siempre instala lo último, aunque la versión no haya cambiado.

### Instalar otra rama

Cambia la rama en los dos lugares:

```bash
OPS_COPILOT_REF=feat/mi-rama bash -c "$(curl -fsSL https://raw.githubusercontent.com/arturodiaz-labs/ops-copilot-v2/feat/mi-rama/install.sh)"
```

En PowerShell, define antes `$env:OPS_COPILOT_REF`.

### Si el repositorio es privado

El comando lee el instalador sin credenciales, así que solo funciona mientras el repositorio sea público. Si es privado, cada persona necesita una invitación con rol **Read** (**Settings → Collaborators and teams**) y lo instala desde una copia:

```bash
git clone https://github.com/arturodiaz-labs/ops-copilot-v2.git && node ops-copilot-v2/plugins/ops/bin/cli.mjs install
```

### En Codex

**En preparación:** diagnósticos completos solo con tres casos ficticios, y los bloqueos comprobados. Falta probarlo con tus herramientas. No lo uses con datos reales sin permiso de seguridad y legal.

El instalador deja el plugin y sus agentes. Falta esto, que solo puedes hacer tú:

1. Abre Codex. Los comandos se llaman igual, con `$ops:` en lugar de `/ops:`.
2. Cuando Codex pida ejecutar `cli.mjs` fuera del sandbox, acéptalo. El sandbox no deja usar la red ni escribir en `~/.ops-copilot`, y sin eso no hay diagnóstico. El permiso vale solo para ese programa.
3. Abre `/hooks` y aprueba los cinco de `ops`. **Hasta entonces no se bloquea la lectura del token ni un modelo no permitido.** `cli hook check` dice si están activos.
4. Abre una sesión nueva, para que cargue los agentes.

- **Al actualizar:** Codex pide aprobar de nuevo los hooks en cada versión. Mientras los agentes sean de otra versión, su trabajo se hace en secuencia.
- **Al quitarlo:** `codex plugin remove ops@ops-copilot` no borra los agentes. Bórralos de `~/.codex/agents`: son los que empiezan por `ops-`.

### Si ya tienes la versión 1

Las dos usan el mismo nombre, así que no pueden estar instaladas a la vez. El instalador quita la 1. La configuración de la 2 vive en `~/.ops-copilot/`, aparte de la 1.

### Usarla sin instalar

Desde la carpeta de este repositorio:

```bash
claude --plugin-dir ./plugins/ops
```

Usa el plugin de esa carpeta solo en esa sesión, sin quitar el que tienes instalado.

---

## Configuración inicial

El [instalador](#instalación) ya la hace. Usa `/ops:setup` después, para crear una organización o un equipo, cambiar algo, o cargar post-mortem anteriores. Se puede repetir: solo hace lo que falta.

| Uso | Telemetría | Código |
|---|---|---|
| Bugs | Obligatoria | Obligatorio |
| Ataques | Obligatoria | No se pide. Sin él, la vulnerabilidad queda sin confirmar |

El inicio de sesión en cada herramienta lo haces tú en el navegador. Al terminar, dice para qué quedó listo y para qué no.

### Según tu situación

**Mi empresa ya lo usa.** Pide la URL del repositorio privado y ejecuta:

```
/ops:setup https://<tu-git>/<empresa>/<repo>.git
```

**Soy la primera persona de mi empresa.** Ejecuta `/ops:setup` y elige crear la organización. Sigue estos pasos, que también puedes hacer por separado:

1. `/ops:org-new acme` crea la organización.
2. `/ops:team-new pagos` crea tu equipo y descubre sus servicios.
3. `/ops:validate` comprueba que todo exista.
4. Enlaza el [repositorio de la empresa](#repositorio-de-la-empresa) cuando quieras compartirlo.

**Quiero probarlo solo en mi máquina.** No enlaces ningún repositorio. Todo funciona igual y queda en `~/.ops-copilot/orgs/`.

---

## Red con Cloudflare (opcional)

Muestra lo que la telemetría no ve: quién atacó, qué se bloqueó en el borde y qué llegó a tus servicios. Es de solo lectura y viene apagada. Sin ella todo funciona igual.

> **Estado:** construida con la documentación oficial y respuestas ficticias. Todavía no se probó con una cuenta real. Cada consulta dice `sin validar` hasta que alguien ejecute `network check`.

**Quién hace qué**

| Quién | Qué hace |
|---|---|
| La organización | Declara las zonas en `org.yaml`, sin tokens |
| Cada persona con acceso | Crea su token y lo guarda en el llavero de su equipo |
| Quien no tiene acceso | Nada. El diagnóstico sigue y dice que el borde no se consultó |

**Zonas en `org.yaml`**

```yaml
modules:
  network:
    name: cloudflare
    config:
      zones:
        - name: principal
          id: 0123456789abcdef0123456789abcdef
          hosts: [example.com]
          services: [ux-pagos]
```

**Activarla:** `/ops:setup` y responde que sí a la red. Te dará un comando para ejecutar en tu terminal. Nunca pegues el token en el chat.

1. El comando muestra qué elegir y abre Cloudflare: token personalizado, permiso **Account > Account Analytics > Read**, solo tus zonas y con vencimiento. No hace falta ningún permiso de edición.
2. Pega el token. No se ve al escribir. Se prueba en cada zona y se guarda solo si responde.
3. Ejecuta `cli network check`. Prueba cada consulta y crea un reporte sin token, IP, dominios ni nombres de zona, que puedes compartir.

| Comando | Para qué |
|---|---|
| `cli network status` | Estado, vencimiento y límites de cada zona |
| `cli network check` | Comprueba cada consulta |
| `cli network list` | Consultas, cómo leerlas y si están validadas |
| `cli network off` / `on` | Apaga o activa, sin perder nada |
| `cli network logout` | Borra el token del llavero. Revócalo también en Cloudflare |

**Qué agrega al diagnóstico**

| Lo que verás | Qué significa |
|---|---|
| Contenido en el borde | Hubo un ataque y no llegó a tus servicios |
| Llegó al origen | Pasó, y los servicios lo vieron o se degradaron |
| Sin señal en el borde | Pudo entrar directo al origen o desde dentro |
| Posible falso positivo | Subieron los bloqueos sin subir el tráfico |
| Sin medir | No se pudo consultar. No prueba que no hubo ataque |

El cruce con los servicios usa el Ray ID si tus logs lo guardan. Si no, usa cliente, ruta y hora, que es una correlación y baja la confianza. Conviene registrar `cf-ray` y `CF-Connecting-IP`.

**Consultas nuevas.** Si el catálogo no responde una pregunta, el agente puede armar una consulta acotada y la marca como exploratoria. Queda como candidata en el caso. Con `/ops:review` decides por separado si apruebas el diagnóstico y si guardas la consulta. Lo aprendido vive en `network/` de tu organización, sin valores ni datos de nadie, con un máximo de 30.

- **Solo red:** quien no tiene telemetría elige `network` como uso en el setup. Ve el borde, y el impacto en los servicios queda sin medir.
- **Llavero:** Keychain en Mac y Administrador de credenciales en Windows. Si no hay uno, usa la variable `CLOUDFLARE_API_TOKEN`, que siempre tiene prioridad. Nunca se guarda en texto plano.
- **Alcance de la protección:** el token no se imprime ni llega al modelo, y Claude Code bloquea los comandos que intentan leerlo. Un programa que corre con tu usuario podría leer tu llavero: por eso el token es de solo lectura, de pocas zonas y con vencimiento.
- **Presupuesto:** 30 consultas por diagnóstico, 60 en un ataque y 3 exploratorias. Son valores provisionales y se cambian en `config`.

---

## Diagnosticar un problema

```
/ops:diagnose <flujo> <síntoma> [ventana]
```

```
/ops:diagnose pago-tarjeta los clientes reciben error 500, desde las 10:30
/ops:diagnose onboarding está lento, ayer de 18:55 a 19:15
```

- **Flujo:** lo que hace el usuario final. Mira los tuyos con `/ops:team`.
- **Síntoma:** lo que se ve. Agrega el servicio, el código de error, un id de cliente o una traza si los tienes.
- **Ventana:** cuándo pasó. Si no la dices, usa la última hora. El máximo lo define tu organización.

### Qué hace por dentro

1. **Mide** todo en una llamada y lo compara con días normales.
2. **Clasifica:** ataque, bug, mixto o no concluyente.
3. **Encuentra el tipo de falla** y descarta la explicación que compite.
4. **Compara** con casos que tu equipo ya revisó.
5. **Valida** el diagnóstico con código, lo guarda y entrega el documento, la solución y el diagrama.

### Qué recibes

| Parte | Para quién |
|---|---|
| **Diagnóstico** | Ingeniería: origen, tipo de falla, hechos con su fuente, lo que se descartó, lo que faltó y la cadena de impacto. Queda en `diagnostico.md` |
| **Bloque para negocio** | Producto, soporte y gerencia: qué pasó, a quién afectó y qué deben hacer los clientes, sin jerga |
| **Solución propuesta** | Mitigación inmediata, cambio definitivo, cómo revertirlo y cómo verificarlo |
| **Conteo de afectados** | Un mínimo, si la telemetría identifica a las personas |
| **Diagrama** | El problema en un vistazo, si está activado |
| **Id del caso** | Lo usas después para revisarlo y cargar el post-mortem |

### Tipos de falla que distingue

Ataque, código, despliegue, base de datos, caché, cola, contenedor, máquina virtual, Kubernetes o nodo, red, entrada del ambiente, proveedor externo y configuración.

### Cómo leer la confianza

| Confianza | Qué significa | Qué hacer |
|---|---|---|
| Alta | Evidencia directa y consistente. Lo que falta no cambiaría la conclusión | Actúa sobre la solución |
| Media | La evidencia apunta ahí, pero hay un vacío o una correlación indirecta | Busca el dato que indica |
| Baja | Falta algo que podría cambiar la conclusión, o hay contradicciones | No apliques cambios. No propone solución |

Si no es alta, el diagnóstico empieza por ahí: qué faltó, por qué, qué conclusión afecta y cómo conseguirlo.

El código comprueba la forma y la coherencia: que cada hecho tenga fuente, que toda duda tenga motivo y que se reporte lo que falló. No prueba que la causa sea correcta: eso lo aprueba una persona. Si el formato no se logra corregir, el diagnóstico se guarda marcado como `no validado`.

Si no encuentra ningún incidente en la ventana, responde corto y te dice qué dato ayudaría: la hora exacta, un cliente o una traza.

---

## Buscar ataques

```
/ops:attack-scan [ventana] [sospecha]
```

```
/ops:attack-scan 2h
/ops:attack-scan desde 18:00
/ops:attack-scan de 11:00 a 13:00, reportan cuentas vulneradas
/ops:attack-scan qué pasó entre la 1 am y las 12 pm del 20 de diciembre
```

Revisa el ambiente sin partir de un síntoma. Si agregas una sospecha, la responde en la línea `Hipótesis`. Sin ventana, revisa las últimas horas que permite `max_window`. Siempre mira también el sondeo y la autenticación de las 3 horas anteriores, y compara lo raro con el día anterior y con 7 días antes para decir si es nuevo o habitual. Un día pasado solo se puede revisar mientras la telemetría conserve sus datos. No bloquea nada ni hace preguntas, así que puede correr sin nadie presente.

| Resultado | Qué significa | Qué hacer |
|---|---|---|
| `ATAQUE` | Hay un cliente nuevo con comportamiento de ataque, o respuestas correctas en rutas que evitan la autorización | Bloquea la ruta que indica y usa `/ops:diagnose` para la solución |
| `SOSPECHOSO` | Las señales no alcanzan para decidir, el login aceptó una credencial de cliente que no tenía permiso, o un path traversal recibió una respuesta correcta | Consigue el dato que pide |
| `SIN SEÑALES` | Se revisó todo y no hay indicios | Nada |
| `NO REVISADO` | Falló o faltó alguna consulta | Corrige el acceso y repite. No significa que esté limpio |

Los patrones que reconoce están en el [catálogo de ataques](plugins/ops/skills/flow-diagnosis/references/attack-patterns.md).

---

## Solución, afectados y diagramas

### Solución

El diagnóstico ya trae una propuesta. Para pedir otra o agregar contexto:

```
/ops:propose no podemos subir el número de réplicas
```

Entrega el parche con archivo y línea, o el cambio de infraestructura o configuración. Lo aplica una persona.

### Personas afectadas

```
/ops:affected
```

Crea una carpeta `afectados-<flujo>-<fecha>` en el directorio donde abriste Claude Code, con:

- Un CSV por grupo: recuperado, volvió sin ese error o no volvió.
- `resumen.md`, con una parte técnica y otra para negocio.
- Un SQL de ajuste, solo si el error dejó datos a medias. Va sin `COMMIT` y con una consulta previa para verificar.

**Los CSV tienen identificadores de clientes.** Quedan solo en tu máquina: no los subas a ningún repositorio.

### Diagramas

| Quiero | Comando |
|---|---|
| Dibujar el problema de esta conversación | `/ops:diagram` |
| Que cada diagnóstico cree el suyo | `/ops:diagram auto` |
| Crearlos solo cuando los pida | `/ops:diagram manual` |
| Uno a medida: línea de tiempo, secuencia, arquitectura | `/ops:diagram detallado línea de tiempo del ataque` |

El normal sale al instante y queda en la carpeta del caso como `diagrama.html`. El detallado usa el plugin [Diagram Design](https://github.com/cathrynlavery/diagram-design), tarda varios minutos y cuesta más.

---

## Revisar un diagnóstico

Un diagnóstico nace como `propuesto`: nadie ha confirmado que sea cierto. Al revisarlo, le enseñas.

```
/ops:review
/ops:review 2026-01-15-1030-pago-tarjeta
```

Sin id, usa el caso de la conversación o te muestra los pendientes. También puedes decirlo con tus palabras: *"no era el pool, fue el proveedor"*.

| Decisión | Cuándo | Qué te pregunta | Qué pasa después |
|---|---|---|---|
| **Aprobado** | El diagnóstico encontró el problema | Qué lo resolvió | Vuelve como hipótesis en un incidente parecido |
| **Corregido** | La causa era otra | La causa real y qué lo resolvió | Vuelve con la causa real, y avisa de la que no era |
| **Rechazado** | No sirvió, o quieres retirar uno aprobado | Por qué | Su causa no se usa, y se avisa de que no era esa |

**¿Y si propuso varias causas y solo una era la verdadera?** Apruébalo si el problema estaba entre ellas. El post-mortem decide después cuál era.

**¿Quién puede revisar?** Las personas de `approvers` en el archivo del equipo, por su nombre o correo de git. Si está vacío, cualquiera. Es un control de orden: el permiso real lo da el acceso al repositorio.

---

## Post-mortem

El post-mortem es la fuente de la verdad. Si contradice al diagnóstico o a una aprobación anterior, manda el post-mortem.

### Cuándo

Cuando el incidente está resuelto y se conoce la causa. Puede ser días después, en otra sesión y en otra máquina si usas el repositorio de la empresa. No hace falta aprobar antes el diagnóstico.

### Cómo, paso a paso

**1. Encuentra el caso.** El id es el nombre de su carpeta y el enlace entre el post-mortem y el diagnóstico. Si no lo recuerdas, ejecuta el comando sin id y te muestra la lista.

**2. Crea el documento.**

```
/ops:postmortem-new 2026-01-15-1030-pago-tarjeta
```

Genera `postmortem.md` dentro del caso. Lo que propuso el diagnóstico aparece como comentario, para que tú lo confirmes.

**3. Complétalo.** Elige una forma:

- Edita el archivo.
- Dale los datos en el chat.
- Si ya tienes uno escrito, pásalo y lo convierte al formato. No inventa lo que falte:

  ```
  /ops:postmortem-new 2026-01-15-1030-pago-tarjeta ./informe-seguridad.md
  ```

Acepta Markdown o texto. No acepta PDF ni imágenes: copia el texto.

**4. Cárgalo.**

```
/ops:postmortem-load 2026-01-15-1030-pago-tarjeta
```

Primero lo valida sin guardar. Te muestra lo que falta y compara lo propuesto con lo real. Con tu confirmación, cierra el caso.

**¿El incidente no pasó por un diagnóstico?** También sirve. Usa un id nuevo, como `2026-01-15-pago-tarjeta`, y pon `diagnosis_was: sin-diagnostico`.

**¿Te equivocaste?** Corrige `postmortem.md` y cárgalo de nuevo.

### Formato

```markdown
---
schema_version: 1
id: 2026-01-15-1030-pago-tarjeta
type: bug
status: resuelto
team: pagos
flows: [pago-tarjeta]
started_at: 2026-01-15T10:30:00-05:00
detected_at: 2026-01-15T10:42:00-05:00
resolved_at: 2026-01-15T12:05:00-05:00
origin_service: api.banco.example
root_cause_type: dependencia
root_cause: "El banco dejó de responder y agotó las conexiones de motor-cobros"
signature: "Connection is not available"
affected_users: 320
fixed_in: 2.4.1
diagnosis_was: parcial
---

## Qué pasó

Los pagos con tarjeta fallaron durante 95 minutos.

## Causa raíz

El banco pasó de 1 s a 60 s por respuesta, y nuestro tiempo de espera era de 100 s.

## Solución aplicada

Se bajó el tiempo de espera a 5 s.
```

| Campo | Obligatorio | Valores |
|---|---|---|
| `id`, `team` | Sí | El id del caso y un equipo que exista |
| `type` | Sí | `bug`, `incidente` o `ataque` |
| `status` | Sí | `mitigado` o `resuelto` |
| `started_at`, `resolved_at` | Sí | Fecha, hora y zona |
| `origin_service` | Sí | Dónde nació el problema: un servicio o un proveedor |
| `root_cause_type` | Sí | `codigo`, `infra`, `configuracion`, `dependencia` o `ataque` |
| `root_cause` | Sí | La causa confirmada, en una línea |
| `diagnosis_was` | Sí | `correcto`, `parcial`, `incorrecto` o `sin-diagnostico` |
| `attack_pattern` | Solo en un ataque | Nombre del catálogo de ataques |
| `detected_at`, `flows`, `signature`, `affected_users`, `fixed_in` | No | Si quedan vacíos, avisa |

Secciones obligatorias: **Causa raíz** y **Solución aplicada**. Opcionales: Qué pasó, Línea de tiempo, Qué intervino, Cómo se llegó a la solución, Qué se probó y no sirvió, Cómo prevenirlo y Acciones pendientes.

**Cómo elegir `diagnosis_was`:**

| Valor | Cuándo |
|---|---|
| `correcto` | La causa principal del diagnóstico era la real |
| `parcial` | La causa real estaba entre las propuestas, pero no era la principal, o faltaba una parte |
| `incorrecto` | La causa real no estaba |
| `sin-diagnostico` | El incidente no pasó por la herramienta |

No escribas nombres de clientes ni de personas: usa el rol. Los documentos, teléfonos, correos, tarjetas y credenciales se ocultan solos, pero los nombres no se detectan.

---

## Cómo aprende

Aprende de lo que las personas confirman, no de lo que él mismo concluyó.

| Le enseñas con | Qué recuerda |
|---|---|
| `/ops:review` | Si acertó, cuál era la causa real y qué funcionó |
| `/ops:postmortem-load` | Cuál de las causas medidas era la verdadera. Aparta las demás |
| `/ops:learn` | El error exacto que identifica un problema, para reconocerlo por su texto en los logs |

En el siguiente incidente busca casos parecidos en toda la organización y dice por qué se parecen:

| Coincidencia | Peso |
|---|---|
| Misma causa medida | Fuerte: hoy falla el mismo origen |
| Solo los mismos errores | Media: un ataque y un proveedor lento pueden dar los mismos |
| Solo por texto | Débil: es una pista |

Un caso anterior es una hipótesis. Siempre la comprueba con los datos del momento, y si no coinciden, mandan los datos.

**Problemas conocidos.** `/ops:learn` toma un caso aprobado o corregido, prueba que su error aparezca en el incidente y casi nunca en un día normal, y lo guarda en el archivo del equipo con la acción a seguir.

**Precisión.** Pide *"lista los casos"* para ver cuántos diagnósticos fueron correctos, parciales o incorrectos según los post-mortem.

---

## Organización, equipos y flujos

```
<organización>/
  org.yaml               herramientas, convenciones, políticas y límites
  teams/<equipo>.yaml    servicios, flujos, dependencias y problemas conocidos
  cases/<caso>/          diagnósticos y post-mortem
```

| Quiero | Comando |
|---|---|
| Crear la organización | `/ops:org-new acme` |
| Crear un equipo y descubrir sus servicios | `/ops:team-new pagos` |
| Ver mi equipo, sus flujos y servicios | `/ops:team` |
| Cambiar de equipo | `/ops:team tarjetas` |
| Cambiar de organización | *"usa la organización acme"* |
| Compartir los cambios con mi empresa | `/ops:share` |
| Agregar o editar un flujo | `/ops:flow-add pago-tarjeta` |
| Agregar un servicio | `/ops:service-add motor-cobros` |
| Comprobar que todo exista | `/ops:validate` |

### Ejemplo de equipo

```yaml
schema_version: 1
team: pagos
description: Cobros con tarjeta y transferencias
approvers: [ana@acme.example, luis@acme.example]
code_project: Pagos
services:
  - name: api-pagos
    layer: api
  - name: motor-cobros
    layer: dominio
flows:
  pago-tarjeta:
    description: El cliente paga con su tarjeta
    entrypoints: [POST /pagos/v1/iniciar]
    hops: [api-pagos, motor-cobros]
    success_signal: "Pago confirmado"
external_deps:
  api-clientes: equipo clientes
```

Las plantillas que generan los comandos explican cada campo y dicen cuáles son obligatorios.

**Reglas**
- Un **flujo** es lo que hace el usuario final. Sus `hops` van en el orden en que se llaman.
- Cada servicio lo declara solo su equipo dueño. Los demás lo ponen en `external_deps`.
- El dato del servicio manda sobre el del equipo, y el del equipo sobre el de la organización.
- Un equipo puede endurecer las políticas y los límites de la organización, no relajarlos.
- Nunca escribas credenciales en estos archivos.

---

## Repositorio de la empresa

Cada empresa usa **un repositorio privado propio**. Así los equipos comparten su configuración, y desarrollo y DevOps ven los casos. Es opcional: sin él, todo queda en tu máquina.

### Estructura obligatoria

El agente solo entiende un repositorio con esta forma. Si usas `/ops:org-new`, `/ops:team-new` y `/ops:share`, la crean por ti. Si lo montas a mano, respétala:

```
<repositorio>/                       una sola organización por repositorio
├── org.yaml                         OBLIGATORIO, en la raíz
├── teams/
│   ├── pagos.yaml                   un archivo por equipo
│   └── tarjetas.yaml
├── cases/                           la crea el agente
│   └── 2026-01-15-1030-pago-tarjeta/
│       ├── case.yaml                obligatorio en cada caso
│       ├── operations/              mediciones enmascaradas
│       ├── recordings/              opcional, mediciones agregadas a mano
│       ├── diagrama.html            opcional
│       ├── diagrama-detallado.html  opcional
│       └── postmortem.md            opcional, con ese nombre exacto
└── .gitignore                       lo crea el agente
```

| Regla | Si no se cumple |
|---|---|
| `org.yaml` va en la raíz, no en una subcarpeta | No puedes unirte: `No se pudo leer …/org.yaml` |
| Un repositorio tiene una sola organización | Solo se lee el `org.yaml` de la raíz |
| Los equipos van directo en `teams/`, con extensión `.yaml` | Un `.yml` o un archivo en una subcarpeta se ignora. `/ops:validate` avisa |
| El archivo se llama igual que su campo `team`: `pagos.yaml` tiene `team: pagos` | `/ops:validate` da error: el equipo saldría con un nombre en la lista y con otro en los casos |
| Los nombres de organización, equipos y casos van en minúsculas, con números y guiones | Se rechazan o no se pueden abrir |
| Cada caso es una carpeta directa de `cases/` con su `case.yaml` | El caso se ignora. `/ops:validate` avisa |
| Todo está en la rama principal del repositorio | No se lee lo que esté en otra rama |
| El repositorio es privado | `/ops:share` rechaza uno público. `/ops:setup` no lo comprueba al unirte |

Puedes tener otros archivos, como un `README.md` o una carpeta `docs/`. El agente no los lee ni los sube.

**Lo mínimo para empezar** es un `org.yaml`. Este es válido para bugs y para ataques:

```yaml
schema_version: 1
org: acme
timezone: America/Bogota
language: es
modules:
  telemetry:
    name: dynatrace
    config:
      environment: https://abc12345.apps.dynatrace.com
      context: acme-prod
      error_filter: loglevel == "ERROR"
      client_ip_field: client.ip
      user_agent_field: http.request.header.user-agent
  code:
    name: azure-devops
    config:
      organization: acme
      tenant: 00000000-0000-0000-0000-000000000000
layers: [api, dominio]
entry_layers: [api]
security:
  trusted_images: [registro.acme.example/]
budgets:
  default_window: 1h
  max_window: 12h
  scan_limit_gb: 50
```

Cambia los valores por los de tu empresa. El archivo de equipo está en [Ejemplo de equipo](#ejemplo-de-equipo), y la plantilla con todos los campos explicados sale de `/ops:org-new`.

**Comprueba el repositorio antes de compartirlo:** ejecuta `/ops:setup <url>` y luego `/ops:validate`. Debe decir `válido` en la organización, en la estructura y en cada equipo, y no debe avisar de archivos ignorados.

### Enlazarlo por primera vez

1. Crea un repositorio **privado y vacío**, sin README. Uno con contenido se rechaza. Si ya montaste uno con la [estructura obligatoria](#estructura-obligatoria), no lo enlaces: únete con `/ops:setup <url>`.
2. Ejecuta `/ops:share <url>`. `/ops:setup` también te lo ofrece.
3. Confirma. Se suben la organización, los equipos y los casos.

Si el repositorio es público, lo rechaza.

### Después

| Qué | Cuándo |
|---|---|
| Bajar los cambios de los demás | Solo, al abrir Claude Code |
| Subir un caso, una revisión o un post-mortem | Solo, al guardarlo |
| Subir un cambio de equipo, flujo o servicio | Te pregunta al terminar, o cuando ejecutas `/ops:share` |

Si no hay conexión, trabaja con la última copia. Lo que no se pudo subir sube con el siguiente caso o con `/ops:share`.

### Qué se comparte y qué no

| Se sube al repositorio | Se queda en tu máquina |
|---|---|
| `org.yaml` y `teams/` | `config.json`: tu equipo activo y tus preferencias |
| `cases/`: resumen, mediciones, diagrama y post-mortem | `evidence/`: evidencia de trabajo con fragmentos de código, 7 días |
| | `cache/`: consultas ya hechas, 7 días |
| | Reportes de afectados y credenciales |

**Quien tenga acceso al repositorio verá los casos**, con fallas de seguridad que pueden seguir abiertas. Dale acceso solo a quien deba verlas.

---

## Casos

Cada diagnóstico guarda su carpeta:

```
cases/2026-01-15-1030-pago-tarjeta/
  case.yaml                  estado, causa, origen, confianza y revisiones
  diagnostico.md             el diagnóstico para leer
  diagnostico.yaml           el mismo, con sus campos
  operations/                lo que se midió, enmascarado
  diagrama.html              si se generó
  diagrama-detallado.html    si se pidió
  consultas.yaml             consultas de red nuevas, si las hubo
  postmortem.md              si se creó
```

El nombre sale del inicio de la ventana consultada y del flujo. Algunos casos tienen también `recordings/`, con mediciones agregadas a mano.

| Estado | Significa | ¿Se usa para aprender? |
|---|---|---|
| `propuesto` | Nadie lo ha revisado | No |
| `aprobado` | Una persona confirmó que acertó | Sí |
| `corregido` | Una persona o el post-mortem cambió la causa | Sí, con la causa real |
| `rechazado` | No sirvió | Solo como aviso de lo que no era |

Un caso con post-mortem queda cerrado. Para cambiarlo, corrige el post-mortem y cárgalo de nuevo.

Para verlos, escribe *"lista los casos"*, *"lista los casos pendientes"* o *"muestra el caso `<id>`"*.

---

## Todos los comandos

| Comando | Qué hace | Ejemplo |
|---|---|---|
| **Diagnóstico** | | |
| `/ops:diagnose <flujo> <síntoma> [ventana]` | Diagnóstico completo | `/ops:diagnose pago-tarjeta error 500 desde las 10:30` |
| `/ops:attack-scan [ventana] [sospecha]` | Busca ataques sin un síntoma | `/ops:attack-scan 2h` |
| `/ops:propose [contexto]` | Propone la solución | `/ops:propose sin cambiar la base` |
| `/ops:affected [flujo] [ventana] [error]` | Reporte de personas afectadas | `/ops:affected` |
| `/ops:diagram [auto \| manual \| detallado]` | Dibuja el problema o cambia el modo | `/ops:diagram auto` |
| **Aprendizaje** | | |
| `/ops:review [caso] [decisión]` | Aprueba, corrige o rechaza un diagnóstico | `/ops:review` |
| `/ops:postmortem-new [caso] [archivo]` | Crea el post-mortem o convierte uno existente | `/ops:postmortem-new 2026-01-15-1030-pago-tarjeta` |
| `/ops:postmortem-load <caso o archivo>` | Valida, compara y cierra el caso | `/ops:postmortem-load 2026-01-15-1030-pago-tarjeta` |
| `/ops:learn [id]` | Guarda un problema conocido del equipo | `/ops:learn banco-sin-respuesta` |
| **Configuración** | | |
| `/ops:setup [url o carpeta]` | Instala, conecta y une a una organización | `/ops:setup` |
| `/ops:org-new <organización>` | Crea una organización | `/ops:org-new acme` |
| `/ops:team-new <equipo>` | Crea un equipo y descubre sus servicios | `/ops:team-new pagos` |
| `/ops:team [equipo]` | Muestra o cambia el equipo activo | `/ops:team pagos` |
| `/ops:flow-add <flujo> [descripción]` | Agrega o edita un flujo | `/ops:flow-add pago-tarjeta` |
| `/ops:service-add <servicio>` | Agrega un servicio | `/ops:service-add motor-cobros` |
| `/ops:validate [archivo]` | Comprueba formato, estructura, servicios y repos | `/ops:validate` |
| `/ops:costs [periodo o grupo]` | Resume los tokens que usaron los diagnósticos | `/ops:costs por mes` |
| `/ops:share [url]` | Sube los cambios al repositorio de la empresa, o lo enlaza | `/ops:share` |

---

## Consumo y límites

### Cuánto consumió cada diagnóstico

Al terminar, sin gastar una llamada más al modelo, aparece una línea como esta (números ficticios):

> Tokens: 5.000 entrada, 9.000 salida, 520.000 leídos de caché, 40.000 escritos en caché | Tiempo: 4 min 10 s | Contexto máximo: 65.000 tokens (33 %) | Consultas: telemetría 26 (24 de caché), 1.6 GiB; código 14 | Mayor consumo: principal (64 %)

- Los tokens salen del registro del entorno, con sus agentes. Nunca se le preguntan al modelo.
- No se calcula dinero. Para convertirlo, toma `cli cost summary --by modelo`, que separa los tokens de cada modelo por tipo, y aplica los precios de tu proveedor.
- Lo que no se pudo medir dice `no disponible`, que no es cero.
- Lo que se leyó de telemetría va aparte, en GiB.
- Va desde tu petición hasta la última respuesta. No incluye llamadas al modelo que fallaron, porque el entorno no las registra.

El consumo queda en el caso y en un historial en tu máquina, `~/.ops-copilot/history/`. `/ops:costs` lo resume por tipo, equipo, modelo, mes o entorno.

### Límites

**Para gastar menos:** da la hora y el flujo exactos, y empieza una conversación nueva por incidente.

Los límites van en `budgets` de `org.yaml`:

| Campo | Qué limita | Valor inicial |
|---|---|---|
| `default_window` | La ventana si no dices otra | `1h` |
| `max_window` | La ventana máxima, y la que revisa `/ops:attack-scan` si no dices otra | `12h` |
| `scan_limit_gb` | GB por consulta | `50` |
| `investigation_limit_gb` | GB de lo que se consulta después de la evidencia, entre todos los agentes | `600` |

El tope de la investigación se cuenta por conversación y vuelve a cero con cada evidencia nueva. Las consultas que ya estaban en curso al alcanzarlo terminan, así que puede pasarse un poco. `node plugins/ops/bin/cli.mjs telemetry spent` muestra el total escaneado, dentro de la misma conversación.

---

## Seguridad y privacidad

- **Solo lectura.** Las operaciones de telemetría y de código no modifican nada.
- **Enmascarado.** El código oculta documentos, teléfonos, correos, tarjetas, tokens, OTP e IP públicas antes de que el modelo los vea. **No reconoce nombres ni direcciones.**
- **La skill de `dtctl` no hace falta.** El plugin arma y ejecuta las consultas. Con esa skill instalada, el modelo podría usar `dtctl` por su cuenta, sin enmascarado ni límites. El plugin le indica que no lo haga, pero no lo bloquea.
- **Identificadores internos.** Los ids de traza y los UUID no se ocultan, y quedan en los casos.
- **Personas al mando.** Los parches, comandos y SQL son propuestas.
- **Credenciales.** Las guarda cada herramienta. Nunca se piden en el chat ni van en los archivos.
- **Datos, no órdenes.** Los agentes tienen la orden de no obedecer el texto de logs, rutas, User-Agents, manifiestos y post-mortem. Es una instrucción al modelo, no un bloqueo.
- **El veredicto se contrasta con la medición.** Si el código midió un ataque, un diagnóstico que diga otra cosa se rechaza hasta que cite la prueba de que el tráfico es legítimo. Si no la da, se guarda sin validar. En ambos casos el documento empieza con un aviso.

---

## Problemas frecuentes

| Qué ves | Por qué | Qué hacer |
|---|---|---|
| `Repository not found`, `Authentication failed` o `could not read Username` al instalar o actualizar | No tienes acceso al repositorio, o git usa otra cuenta | Revisa [el acceso](#si-el-repositorio-es-privado) |
| `No hay organización activa` | Falta configurar esta máquina | `/ops:setup` |
| `No hay equipo activo` | No has elegido equipo | `/ops:team <equipo>` |
| No queda listo para bugs | Falló el acceso al código | Repite `/ops:setup` e inicia sesión |
| La terminal no encuentra la herramienta recién instalada | La terminal es anterior a la instalación | Reiníciala y repite `/ops:setup` |
| `sin actualizar` al abrir la sesión | No se pudo bajar el repositorio | Revisa la conexión y tu acceso. Sigue con la última copia |
| `no se pudo subir` al guardar un caso | Sin conexión o sin permiso de escritura | El caso está a salvo en tu máquina. Sube con el siguiente o con `/ops:share` |
| `No se pudo leer …/org.yaml` al unirte | El repositorio no tiene `org.yaml` en la raíz | Ordénalo según la [estructura obligatoria](#estructura-obligatoria) |
| Falta un equipo o un caso en la lista | Su archivo o carpeta no sigue la estructura, y se ignora | Ejecuta `/ops:validate`, que dice cuál y por qué |
| `Ese repositorio ya tiene contenido` | Solo se enlaza uno vacío | Si es el de tu empresa, únete con `/ops:setup <url>` |
| `no está en approvers` | El equipo limita quién revisa | Pídelo a una de esas personas |
| `Falta completar: …` | El post-mortem tiene campos obligatorios vacíos | Complétalos y cárgalo de nuevo |
| `No existe la evidencia` | Pasaron más de 7 días | El caso sigue guardado. Para medir otra vez, repite el diagnóstico |
| `no medido` en el veredicto | Tu telemetría no tiene ese dato o la consulta falló | Tenlo en cuenta: no significa que esté bien |
| Responde sin incidente, pero sí lo hubo | La ventana o el flujo no coinciden | Da la hora exacta, un cliente o una traza |

---

## Para quien desarrolla el plugin

### Cómo decide

El código calcula y el modelo interpreta. `evidence` mide todo en una llamada y muestra solo lo anómalo. Las reglas de `core/src/causes.ts` proponen causas, cada una con su evidencia y con lo que la descartaría, y el modelo las juzga.

### Estructura

```
core/                    código y pruebas
  src/telemetry/         contrato de telemetría (port.ts) y sus módulos
  src/code/              contrato de repositorios y sus módulos
  src/language/          contrato de lenguaje y sus módulos
plugins/ops/
  bin/cli.mjs            core compilado, sin dependencias que instalar
  commands/              comandos /ops:*
  skills/                flow-diagnosis y team-context
  agents/                investigadores, solución, afectados y diagrama detallado
  hooks/                 anuncia la organización, valida a los agentes, comprueba el modelo y mide el consumo
  codex/, .codex-plugin/ empaque de Codex, generado
```

### Entornos y modelos

El núcleo es el mismo para todos: `cli.mjs`, instrucciones en Markdown y formatos. Cambia solo el empaque.

| Entorno | Estado | Consumo por diagnóstico |
|---|---|---|
| Claude Code | Probado con diagnósticos completos | Medido |
| Codex | **En preparación:** diagnósticos completos solo con casos ficticios | Medido |
| Gemini CLI | Empaque generado y revisado con pruebas, **sin ejecutar todavía** | No disponible |

- **Codex:** su empaque está en `plugins/ops/codex` y `plugins/ops/.codex-plugin`. Lo genera `npm run build` desde `commands/`, `skills/` y `agents/`: no lo edites a mano.
- **Gemini CLI:** `cd core && npm run build:gemini` crea `dist/gemini`. Se instala con `gemini extensions install <esa carpeta>`.
- **Sin agentes:** si el entorno no los tiene, el mismo flujo se hace en secuencia.
- **Modelo de los agentes:** `logs-investigator` e `infra-investigator` usan el modelo económico del entorno, que está en `core/src/environments.json`: `haiku` en Claude Code. Los demás usan el de la conversación. En Codex y en Gemini CLI todos usan el de la conversación, hasta que alguien pruebe uno económico.
- **Cambiarlo:** repite el instalador, o usa `cli models <modelo>`, que pone el mismo a todos en el entorno donde lo ejecutas. `cli models inherit` lo quita. Claude Code solo acepta un alias: `haiku`, `sonnet`, `opus` o `fable`.
- **Modelos permitidos:** si `data_policy.allowed_models` tiene una lista, Claude Code bloquea las consultas desde otro modelo. Solo funciona en las versiones que informan el modelo a los hooks. Sin lista no se comprueba ninguno.

Para comparar modelos con casos ficticios, sin datos reales ni consultas (gasta tokens de ese modelo):

```bash
cd core && npm run eval -- --model <modelo> [--environment claude-code|codex|gemini] [--only banco-lento]
```

Compara flujo, triage, causa, origen, validez y tokens, no el texto. Los casos están en `core/test/fictitious.ts`. En Codex usa el plugin que tengas instalado, y los tokens solo salen con los hooks aprobados.

Los recolectores se compararon por separado, con un incidente grabado y un ataque ficticio: tres corridas de Haiku 4.5 y una de Sonnet 4.6. Es una muestra pequeña.

| Agente | Haiku conservó los datos clave | Usa |
|---|---|---|
| `logs-investigator` | 3 de 3 | el económico |
| `infra-investigator` | 3 de 3 | el económico |
| `network-investigator` | 2 de 3 | el de la conversación |
| `traces-investigator` | 0 de 3: no señaló al proveedor culpable | el de la conversación |

### Módulos

Los agentes no conocen las herramientas: piden operaciones, y el módulo de la organización las traduce.

| Contrato | Módulos | Qué ofrece |
|---|---|---|
| Telemetría | `dynatrace` | Operaciones como `health`, `error-signatures`, `trace` o `routes` |
| Código | `azure-devops` | Versión desplegada, lectura en ese commit, búsqueda y cambios |
| Red | `cloudflare`, opcional | Tráfico, bloqueos, códigos, orígenes y eventos del borde |
| Lenguaje | `java-spring`, `generico` | Archivo y línea de un stacktrace, configuración y errores propios |

Para agregar uno, implementa su contrato y regístralo en `core/src/modules.ts` y, si es de telemetría o de código, en `core/src/schema.ts`. Las pruebas de `core/test/modules.test.ts` son las mismas para todos. Si a un módulo le falta una operación, el diagnóstico sigue y la reporta como no medida.

### Usar el CLI directamente

Los comandos `/ops:*` llaman a este CLI. Sin argumentos muestra todas las opciones:

```bash
node plugins/ops/bin/cli.mjs
```

| Grupo | Comandos |
|---|---|
| Configuración | `install`, `setup`, `org`, `team`, `validate`, `context`, `get`, `modules`, `migrate` |
| Medición | `evidence`, `scan`, `triage`, `telemetry`, `code`, `patterns` |
| Casos | `case`, `postmortem`, `diagrams` |

`migrate <org> --from <carpeta>` convierte la configuración de la versión 1.

### Repetir un caso sin conectarse

```bash
OPS_COPILOT_CASE=<caso> node plugins/ops/bin/cli.mjs evidence --flow <flujo> --from <ISO-8601> --to <ISO-8601>
```

Responde con `operations/` del caso, sin consultar ni gastar. No lee el código. Lo que el caso no tiene grabado sale en `no medido`. `OPS_COPILOT_RECORD=<caso>` agrega mediciones.

Para usar un caso como prueba, agrega `checks` a su `case.yaml`:

```yaml
checks:
  - { from: "2026-01-15T10:30:00-05:00", to: "2026-01-15T11:00:00-05:00", result: sin_senales_de_ataque }
  - { from: "2026-01-15T10:30:00-05:00", to: "2026-01-15T11:00:00-05:00", flow: pago-tarjeta, cause: "proveedor externo @ api.banco.example" }
  - { from: "2026-01-15T10:30:00-05:00", to: "2026-01-15T11:00:00-05:00", scan: SIN SEÑALES }
```

`result` comprueba el triage. `scan` comprueba el resultado de `/ops:attack-scan`. `cause` comprueba la primera causa que mide la evidencia, y lleva `flow` o `services`.

### Comprobar un cambio

```bash
cd core && npm install && npm run check && npm test && npm run build
```

- `npm run check:cases` compara el triage y la causa de cada caso con sus `checks`, sin conexión.
- Sube siempre `plugins/ops/bin/cli.mjs` compilado.

### Validar el repositorio de una empresa en su CI

```bash
node plugins/ops/bin/cli.mjs validate --dir <carpeta de la organización>
```

Revisa la organización, los equipos, los casos, los diagnósticos y los post-mortem. No necesita una organización activa ni conexión, y termina con error si algo no cumple. Los formatos están en `core/src/schemas/`.

### Agregar un patrón de ataque

Suma una fila en su tabla de [attack-patterns.md](plugins/ops/skills/flow-diagnosis/references/attack-patterns.md) y su señal en "Índice por señal", y abre un PR.

### Diagnósticos automáticos

El núcleo no depende de quién lo dispare. Una alerta puede ejecutar Claude Code en modo headless con este plugin y un token de solo lectura. Todavía no viene incluido.
