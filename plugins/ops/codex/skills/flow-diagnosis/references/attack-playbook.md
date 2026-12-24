# Playbook de ataque

Cómo leer las operaciones de telemetría que distinguen un ataque de un bug. Para saber qué patrón explica una señal, usa [attack-patterns.md](attack-patterns.md). Antes de concluir, lee `known_normal` en el contexto: lista lo que parece un ataque y no lo es.

Los conteos ya están ponderados por el muestreo. `samples` son las trazas reales detrás del número. Los conteos distintos, como `ips` o `routes`, son un mínimo. No busques ataques entre los requests fallidos: un ataque exitoso responde 200.

| Operación | Cómo leerla |
|---|---|
| `routes` | Rutas que suben frente a la línea base. Mira volumen, mezcla de 200 y 4xx, e IPs. |
| `clients` | Clientes que casi no existían. Un cliente nuevo que se concentra en una ruta es sospechoso. Más adentro de la entrada solo se ven clientes internos. |
| `probing` | Lo que importa es lo que respondió 200. |
| `ip-concentration` | Muchas IPs con pocos requests cada una son compatibles con rotación, pero también con clientes reales: compara con `clients` y la línea base. Pocas IPs con muchos requests indican un origen único. |
| `legit-impact` | Si el tráfico legítimo se degradó al ritmo del ataque. |
| `trail` | Todo lo que tocó ese cliente, en cualquier servicio. |
| `enumeration` | Si las primeras filas son pocas IPs con volúmenes parecidos y casi todo 200, son proxies que agrupan a muchos clientes. |
| `auth-errors` | Los tokens vencidos suelen ser muchos en un día normal: solo importan si crecen. Si suben los fallos, busca los éxitos en la ruta de inicio de sesión del servicio de entrada. |
| `destinations` | Usa una muestra: confirma un destino con pocos requests repitiendo con `--days 7`. Un proceso ajeno a la aplicación no aparece aquí, pero sí en `network-spikes`. |
| `images`, `node-access`, `load-balancers` | `first` indica cuándo apareció: lo reciente es lo primero que hay que revisar. |
| `cluster-changes` | Un cambio sin una versión nueva ni un build que lo explique merece revisión. |
| `network-spikes`, `cpu-spikes` | Si la base sale vacía, el servicio es nuevo: revisa su imagen con `images`. |

## Lecturas engañosas

- **Rebote tras una caída:** al recuperarse un servicio, el volumen sube porque los clientes reintentan. Compara con ayer, no con la media hora previa.
- **Versión nueva de la app:** es un User-Agent nuevo, pero recorre muchas rutas. Un atacante suele concentrarse en pocas.
- **IP compartida:** los operadores móviles agrupan a muchos clientes en una IP. Una IP del ataque con tráfico normal de la app no prueba nada.
- **User-Agent común:** si también lo usan clientes reales, no alcanza para atribuir.
- **Imitación de la app:** un atacante con el User-Agent de la app no aparece en `clients`. Mira volumen, 4xx y concentración en `routes`.
- **Ataque de varios días:** si ya ocurría ayer, la línea base está contaminada. Compara con 7 días antes.
- **Pausa:** que el tráfico caiga a cero no prueba un bloqueo. Revisa si el servicio estaba en 0 réplicas o si alguien aplicó una regla.
- **200 de una web estática:** algunas páginas responden 200 con el inicio a cualquier ruta. Un 200 en `/.env` se confirma por el tamaño o el tipo de la respuesta, no por el código.
