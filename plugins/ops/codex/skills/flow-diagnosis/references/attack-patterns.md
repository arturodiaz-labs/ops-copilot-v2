# Catálogo de patrones de ataque

Sirve para poner nombre a una señal, saber con qué operación de telemetría confirmarla y qué control falta. Cómo leer cada operación está en [attack-playbook.md](attack-playbook.md). Los nombres de los errores que delatan una inyección dependen del lenguaje: los da `code language --service <servicio>`.

Cómo usarlo:
1. Busca la señal en "Índice por señal" y toma los patrones candidatos.
2. Corre la operación de cada candidato. Un patrón se confirma con números medidos, no por parecido.
3. Descarta con "Lecturas engañosas" del playbook y con la columna "Se confunde con".
4. Revisa "Cadenas": un patrón confirmado suele ser un paso de un ataque más largo.
5. Si ningún patrón encaja, describe la señal igual. Que no esté en el catálogo no la descarta.

La columna "Visible" dice qué se puede ver con trazas, logs y métricas: `sí`, `parcial` (solo efectos indirectos) o `no`. Un patrón `no`, o cuya operación no está disponible en la organización, se reporta como "no medible", nunca como descartado.

## Índice por señal

| Señal | Patrones candidatos |
|---|---|
| Suben los 401 o los `LOGIN_ERROR` | Credential stuffing, password spraying, fuerza bruta |
| Suben `user_temporarily_disabled` o `account_temporarily_locked` | Fuerza bruta, bloqueo masivo de cuentas |
| Sube la ruta que envía OTP | Bombeo de SMS, bombardeo de OTP |
| Muchos 4xx en la ruta que valida OTP | Fuerza bruta de OTP |
| Mezcla sostenida de 200 y 404 en una ruta con identificador | Enumeración de usuarios, BOLA |
| Muchos recursos distintos desde un mismo cliente, casi todo 200 | BOLA, scraping |
| 403 repetidos en rutas de backoffice o administración | BFLA, escalada de privilegios |
| 200 en rutas internas (`actuator`, `swagger`, `.env`) | Configuración expuesta |
| `;`, `..` o `%2e` en la ruta con respuesta 200 | Bypass de autorización por ruta, path traversal |
| Payload en la ruta o en el User-Agent | Inyección SQL, XSS, SSTI, Log4Shell, SSRF |
| Muchas rutas inexistentes, casi todo 404 | Escaneo |
| Excepciones nuevas de SQL, SpEL, XML o deserialización | Inyección, deserialización insegura, XXE |
| 5xx y p95 suben al ritmo de un solo cliente | DoS de aplicación |
| Suben los requests de miles de IPs a la vez | DDoS, botnet, o campaña legítima |
| Montos pequeños y muchos rechazos en tarjetas | Prueba de tarjetas |
| Muchas altas con device o IP repetidos | Fraude de onboarding, abuso de promociones |
| Destino saliente nuevo | Exfiltración, SSRF, C2, dependencia comprometida |
| Sube el tráfico de salida sin subir los requests | Exfiltración |
| CPU alta y sostenida sin subir los requests | Criptominería |
| Imagen de un registro desconocido | Contenedor malicioso, cadena de suministro |
| Pod con `privileged`, `hostPath` o `hostNetwork` | Escape de contenedor |
| `LoadBalancer` público nuevo | Exposición accidental, persistencia |
| Archivo `.php` nuevo que responde 200 en WordPress | Webshell |

## Identidad y cuentas

| Patrón | Señales | Operación | Se confunde con | Control que falta | Visible |
|---|---|---|---|---|---|
| **Credential stuffing** (T1110.004) | Muchos usuarios con 1 o 2 intentos cada uno, IPs rotando, pocos éxitos | `auth-errors`, `ip-concentration` | Caída del login con reintentos | Límite por device e IP, detección de bots, MFA | parcial |
| **Password spraying** (T1110.003) | Fallos parejos y lentos sobre muchos usuarios, pocas IPs | `auth-errors` | Cambio forzado de contraseñas | Límite global por origen, contraseñas filtradas prohibidas | parcial |
| **Fuerza bruta** (T1110.001) | Muchos fallos sobre pocas cuentas, seguidos de bloqueos | `auth-errors` | Cliente que olvidó su clave, app que reintenta con clave guardada | Bloqueo progresivo por cuenta | parcial |
| **Bloqueo masivo de cuentas** (T1531) | Suben los bloqueos sin que haya logins exitosos después | `auth-errors` | Fuerza bruta: la diferencia es el objetivo | Bloqueo por cuenta y origen, no solo por cuenta | parcial |
| **Fuerza bruta de OTP** | Muchos intentos por minuto en la ruta que valida, mismo usuario o device | `routes`, `enumeration` | SMS que llegan tarde | Máximo de intentos por OTP, expiración corta | sí |
| **Bombeo de SMS** | Sube el envío de OTP sin subir las validaciones. Números consecutivos o de otro país | `routes` | Campaña, caída del proveedor de SMS | Límite por número, device e IP. Países permitidos | sí |
| **Bombardeo de OTP** (T1621) | Muchos OTP al mismo usuario y luego una validación exitosa | `trail` | Usuario que reintenta | Espera creciente entre envíos | parcial |
| **Enumeración de usuarios** | 200 y 404 mezclados, o tiempos distintos, en registro, login o recuperación | `enumeration` | Validación normal de altas | Respuesta y tiempo iguales exista o no el usuario | sí |
| **Toma de cuenta** (T1078, T1098) | Mismo usuario: recuperación de contraseña, cambio de device o teléfono y transferencia en minutos | `trail`, `trace` del usuario | Cliente que cambió de teléfono | Validación biométrica y espera antes de operar tras un cambio sensible | parcial |
| **Robo o repetición de sesión** (T1539, T1550) | Un token usado desde dos devices o países. Tokens válidos después del logout | `trail` | IP móvil que cambia | Token ligado al device, rotación y revocación | parcial |
| **JWT manipulado** | `alg=none`, firma inválida, 401 seguidos de un 200 con el mismo cliente | `exceptions` | Rotación de llaves mal desplegada | Validar firma, `iss`, `aud`, `exp` y algoritmo fijo | parcial |

## APIs y lógica de negocio

| Patrón | Señales | Operación | Se confunde con | Control que falta | Visible |
|---|---|---|---|---|---|
| **BOLA o IDOR** (API1:2023) | Un cliente recorre muchos identificadores ajenos y recibe 200 | `enumeration` | IP de un proxy que agrupa a muchos clientes | Comprobar que el recurso pertenece al usuario del token | sí |
| **BFLA** (API5:2023) | Usuario de la app llega a rutas de backoffice o administración | `trail` | Operador con permisos nuevos | Autorización por rol en cada endpoint | sí |
| **Asignación masiva** (API3:2023) | Campos no previstos en el cuerpo (`role`, `balance`, `status`) | No hay: el cuerpo no se captura. Confirmar en código | — | Lista de campos permitidos en la entrada | no |
| **Exposición excesiva de datos** (API3:2023) | La respuesta trae más campos de los que usa la app | Confirmar en código | — | Lista de campos permitidos en la respuesta | no |
| **Scraping** (API6:2023) | Ritmo constante sobre catálogos o perfiles, sin el resto de rutas de la app | `clients`, `enumeration` | Monitoreo sintético, buscadores | Límite por cliente, detección de bots | sí |
| **Condición de carrera** | Varios requests iguales en el mismo segundo sobre pagos, cupones o retiros | `trail` | Doble clic, reintento sin idempotencia | Idempotencia y bloqueo en base de datos | parcial |
| **Repetición de transacción** | La misma operación enviada otra vez minutos u horas después | `trace` de la operación | Reintento del cliente | Nonce o clave de idempotencia con expiración | parcial |
| **Prueba de tarjetas** | Muchas tarjetas distintas por device, montos pequeños, alto rechazo | `routes`, `enumeration` | Falla del procesador | Límite por device y BIN, 3DS | parcial |
| **Fraude de onboarding** | Altas en ráfaga, device, IP o documento repetidos, saltos entre pasos | `routes`, `trail` | Campaña comercial | Unicidad por device, prueba de vida, orden de pasos validado en el servidor | parcial |
| **Evasión de biometría** | Se llega al paso siguiente sin la llamada de validación, o muchos intentos con éxito al final | `trace` del flujo | Reintento por mala foto | El servidor exige el resultado del proveedor, no el de la app | parcial |
| **Abuso de promociones o referidos** | Muchas cuentas nuevas que solo usan el beneficio | `routes` | Campaña viral | Límite por persona y device | parcial |
| **Abuso de URLs firmadas** | Muchas URLs de carga o descarga por cliente, identificadores ajenos | `enumeration` | Carga de varios documentos | Expiración corta, dueño y tipo de archivo validados | parcial |
| **Abuso de webhooks y APIs externas** (API10:2023) | Llamadas a rutas de notificación desde un origen que no es el proveedor | `clients`, `ip-concentration` | Proveedor que cambió de IP | Firma del webhook, mTLS o lista de IPs | sí |
| **API olvidada** (API9:2023) | Tráfico en versiones antiguas o rutas que la app ya no usa | `routes` | Versión antigua de la app | Retirar versiones, inventario de APIs | sí |

## Inyección y explotación

La query string y el cuerpo no se capturan. Una inyección por esos medios solo se ve por sus efectos: excepciones, 5xx, latencia o destinos salientes.

| Patrón | Señales | Operación | Se confunde con | Control que falta | Visible |
|---|---|---|---|---|---|
| **Inyección SQL** (T1190) | `%27`, `union`, `select` o `sleep(` en la ruta. Errores de sintaxis SQL. Latencias de segundos exactos | `probing`, `exceptions` | Consulta rota tras un despliegue | Consultas parametrizadas | parcial |
| **Inyección NoSQL** | `$ne`, `$gt` o `$regex`. Login exitoso sin clave válida | Confirmar en código | — | Tipar la entrada | no |
| **Inyección de comandos** (T1059) | `%0a`, `;` o `$(`. Destino saliente nuevo después | `probing`, `destinations` | — | No invocar la shell con entrada del usuario | parcial |
| **SSTI o SpEL** | `${` o `#{` codificados. Errores de plantilla o de expresiones | `probing`, `exceptions` | Plantilla rota | No evaluar entrada del usuario | parcial |
| **Log4Shell y JNDI** (CVE-2021-44228) | `jndi` en ruta, User-Agent o logs. Salida LDAP o RMI | `probing`, `destinations` | Escáner masivo sin éxito | Log4j actualizado, salida restringida | parcial |
| **Spring4Shell** (CVE-2022-22965) | `class.module` en parámetros. JSP nuevo que responde 200 | `routes` | — | Spring actualizado | parcial |
| **SSRF** (API7:2023) | `169.254.169.254`, el servicio de metadatos de la nube o `localhost` como parámetro. Destino saliente nuevo | `probing`, `destinations` | Las librerías de la nube llaman a su servicio de metadatos a diario | Lista de destinos permitidos | parcial |
| **Path traversal** | `..`, `%2e%2e` o `etc/passwd` con respuesta 200 | `probing` | Ruta mal construida por la app | Normalizar y validar la ruta | sí |
| **Bypass de autorización por ruta** | `;`, `//`, `%2f` o mayúsculas en una ruta protegida, con respuesta 200 | `probing` | — | Regla sobre la ruta normalizada, denegar por defecto | sí |
| **XXE** | Errores al leer XML, destino saliente nuevo | `exceptions` | XML mal formado de un proveedor | Desactivar entidades externas | parcial |
| **Deserialización insegura** | Errores al deserializar tipos ajenos a la aplicación | `exceptions` | Versiones distintas entre servicios | Lista de clases permitidas | parcial |
| **XSS** | `%3c` o `<script` en ruta o campos guardados | `probing` | — | Escapar la salida, CSP | parcial |
| **Carga de archivo malicioso** (T1505.003) | Carga y luego un GET a un `.php` o `.jsp` nuevo con 200 | `routes`, `trail` | — | Validar tipo real, almacenar fuera del servidor web | parcial |
| **HTTP request smuggling** | 400 y 502 intermitentes, respuestas de otro usuario | No hay: ocurre en el balanceador | Balanceador mal configurado | HTTP/2 de extremo a extremo | no |

## WordPress y web pública

| Patrón | Señales | Operación | Se confunde con | Control que falta | Visible |
|---|---|---|---|---|---|
| **Fuerza bruta por `xmlrpc.php`** | Ráfagas de `POST /xmlrpc.php`. Responde 200 aunque falle | `probing`, `routes` | Jetpack o la app de WordPress | Bloquear `xmlrpc.php` | sí |
| **Fuerza bruta en `wp-login.php`** | Muchos `POST /wp-login.php`. Un 302 indica éxito, un 200 indica fallo | `routes` | — | MFA, límite, acceso por VPN | sí |
| **Plugin vulnerable** | Rutas en `/wp-content/plugins/` o `admin-ajax.php` que nadie usaba | `routes` | Plugin recién instalado | Actualizar, quitar los que no se usan | sí |
| **Webshell** (T1505.003) | `.php` desconocido en `wp-admin/css`, `uploads` o temas, con 200 y `POST` | `probing`, `trail` | Escáner que busca webshells ajenas: recibe 404 | Sistema de archivos de solo lectura | sí |

## Disponibilidad

| Patrón | Señales | Operación | Se confunde con | Control que falta | Visible |
|---|---|---|---|---|---|
| **DDoS HTTP** (T1498, T1499) | Muchas IPs, pocas rutas, User-Agents repetidos o vacíos | `routes`, `legit-impact` | Campaña, push masivo, rebote tras una caída | WAF y límite en el borde | sí |
| **DoS de aplicación** (API4:2023) | Pocos requests a rutas caras (reportes, búsquedas, PDF) y p95 que sube | `legit-impact` | Consulta lenta tras un despliegue | Paginación máxima, límite por usuario, timeout | sí |
| **Conexiones lentas (slowloris)** | Pocas trazas y muchos timeouts, hilos agotados | `resources` | Dependencia lenta | Timeouts en el balanceador | parcial |
| **DDoS de red** (T1498) | El tráfico de la app cae a cero sin errores en los servicios | No hay: se ve en el balanceador | Caída de DNS o del proveedor | Protección en el borde | no |

## Kubernetes y contenedores

| Patrón | Señales | Operación | Se confunde con | Control que falta | Visible |
|---|---|---|---|---|---|
| **Contenedor malicioso** (T1610) | Imagen de un registro no habitual, workload sin dueño | `images`, `node-access`, `load-balancers` | Herramienta instalada por plataforma | Admitir solo registros propios | sí |
| **Criptominería** (T1496) | CPU al límite y sostenida, sin más requests | `cpu-spikes`, `network-spikes`, `images`, `node-access`, `load-balancers` | Bucle infinito tras un despliegue | Registros permitidos, límites de CPU, salida restringida | parcial |
| **Escape de contenedor** (T1611) | `privileged`, `hostPath`, `hostPID` o `hostNetwork` fuera de `system_namespaces` | `images`, `node-access`, `load-balancers` | DaemonSet de plataforma | Pod Security `restricted` | parcial |
| **Servicio expuesto** (T1133) | `LoadBalancer` público nuevo | `images`, `node-access`, `load-balancers` | Publicación autorizada | Revisión de red, balanceador interno por defecto | sí |
| **Cambio no autorizado** (T1578) | `Deployment spec change` sin pipeline que lo explique | `cluster-changes` | Autoescalado, despliegue normal | Despliegue solo por pipeline | parcial |
| **Robo del token de la cuenta de servicio** (T1552.007) | Un pod consulta la API de Kubernetes sin necesitarla | `destinations` | Operadores | `automountServiceAccountToken: false` | parcial |
| **Permisos excesivos (RBAC)** (T1098.006) | Rol o vínculo nuevo con `*` o `cluster-admin` | No hay: requiere revisar los permisos del cluster | — | Mínimo privilegio | no |
| **Shell en un pod** (T1609) | Sesión interactiva en un pod productivo | No hay: requiere la auditoría del cluster | Soporte autorizado | Bloquear `exec` en producción | no |
| **Movimiento lateral** (T1210) | Un servicio llama a otros que nunca llamó | `destinations` | Funcionalidad nueva | NetworkPolicy, identidad entre servicios | parcial |

## Nube, secretos y cadena de suministro

| Patrón | Señales | Operación | Se confunde con | Control que falta | Visible |
|---|---|---|---|---|---|
| **Credencial de nube robada** (T1078.004) | Uso de una cuenta de servicio desde fuera del proyecto, llaves nuevas | No hay: requiere la auditoría de la nube | — | Identidad de carga de trabajo, sin llaves descargables | no |
| **Escalada de IAM** (T1098.003) | Rol `owner` o `editor` nuevo, suplantación de cuentas de servicio | No hay: requiere la auditoría de la nube | — | Mínimo privilegio, alertas de IAM | no |
| **Bucket público** (T1530) | Objetos leídos por usuarios anónimos | No hay: requiere la auditoría de la nube | Bucket web intencional | Prevención de acceso público | no |
| **Exfiltración** (T1041, T1567) | Sube el tráfico de salida sin más requests, o hay un destino desconocido | `cpu-spikes`, `network-spikes`, `destinations` | Reporte masivo, respaldo | Salida restringida por destino | parcial |
| **Volcado de base de datos** (T1213) | Consultas sin filtro o tablas que ese servicio no usa | Confirmar con `trace` y el código | Proceso batch | Usuario de base de datos por servicio | parcial |
| **Ransomware o destrucción** (T1485, T1486) | `drop`, `truncate` o `delete` masivos, volúmenes y workloads borrados | `cluster-changes` y `trace` | Limpieza programada | Respaldos aislados, borrado protegido | parcial |
| **Secreto expuesto** (T1552) | Llaves o tokens en repos, logs o rutas de diagnóstico | `probing`, `code search` | Valores de ejemplo | Gestor de secretos, rotación, escaneo en el pipeline | parcial |
| **Dependencia comprometida** (T1195) | Destino saliente nuevo justo después de un despliegue | `destinations`, `deployments` | Integración nueva | Versiones fijas, análisis de dependencias | parcial |
| **Pipeline comprometido** (T1195.002) | Versión en producción sin build que la respalde | `deployments` y `code version` | Despliegue manual de emergencia | Imágenes firmadas, aprobaciones | parcial |
| **Subdominio tomado** (T1584.001) | Un subdominio propio responde contenido ajeno | No hay: requiere revisar DNS | — | Borrar DNS al retirar servicios | no |

## Cadenas

Si confirmas un paso, busca el anterior y el siguiente con `trail`.

| Cadena | Pasos |
|---|---|
| Toma de cuenta | Enumeración de usuarios → credential stuffing o robo de OTP → cambio de device, contraseña o teléfono → transferencia |
| Extracción de datos por API | Escaneo → `swagger` o `actuator` expuesto → BOLA → descarga masiva |
| Explotación de servidor | Escaneo → inyección o plugin vulnerable → webshell → destino saliente nuevo → movimiento lateral |
| De pod a nube | SSRF → token de metadatos → acceso a buckets o secretos → exfiltración |
| Cadena de suministro | Dependencia o pipeline comprometido → despliegue normal → destino saliente nuevo → robo de secretos |
| Distracción | DDoS visible → fraude o toma de cuentas en paralelo. Revisa siempre login, OTP y transferencias durante un DDoS |

## Puntos ciegos

Estos datos no suelen llegar a la telemetría. Si un patrón depende de ellos, pon en "Falta" o "Sin resolver" la fuente que hay que revisar.

| Dato | Dónde revisarlo |
|---|---|
| Query string y cuerpo de los requests | Código, o los logs del balanceador para la query string |
| Bloqueos de WAF y tráfico que no llegó al cluster | Logs del WAF y del balanceador |
| Cambios de permisos, llaves, buckets y sesiones en pods | Auditoría de la nube y del cluster |
| Procesos ejecutados dentro de un contenedor | La herramienta de seguridad de la nube o el nodo |
| Inicios de sesión exitosos, si el sistema de identidad solo registra errores | Consola del sistema de identidad, o la ruta de inicio de sesión con `routes` |
| IP real en los errores de inicio de sesión: suele aparecer la interna | `routes` y `ip-concentration` en el servicio de entrada |
| Filas devueltas por cada consulta SQL | Estadísticas de consultas de la base de datos |
