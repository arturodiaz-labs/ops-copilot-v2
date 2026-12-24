# Borde de red

Léelo solo si la evidencia trae `borde de red` con una señal, o si te piden investigar el borde.

## Cómo leer el estado

| Estado | Qué significa | Qué decir |
|---|---|---|
| `contenido en el borde` | Hubo un pico, se detuvo y los servicios no se degradaron | Ataque contenido. Revisa que no haya bloqueado a clientes |
| `llegó al origen` | El pico pasó, y los servicios lo vieron o se degradaron | Contén en el borde y corrige el control que falta |
| `sin señal en el borde` | Los servicios vieron un ataque que el borde no | Puede ser acceso directo al origen o tráfico interno. Si ninguna zona declara ese servicio, puede entrar por otra |
| `posible falso positivo` | Subieron los bloqueos sin subir el tráfico | Revisa la regla y la ruta antes de llamarlo ataque |
| `borde normal` | Nada raro | Con errores en un servicio, es más probable una falla interna |
| `sin medir` | No se pudo consultar | No prueba nada. Va en `missing` |

Lo detenido en el borde no aparece en los servicios. No es una contradicción.

## Cruce con los servicios

| Cruce | Vale como |
|---|---|
| Por Ray ID | Prueba directa: es la misma petición |
| Por cliente, ruta y hora | Correlación indirecta. La confianza es media como máximo |
| Por ruta y hora, o solo hora | Correlación débil. No prueba la causa |

Si los logs no traen `cf-ray` ni `CF-Connecting-IP`, recomienda registrarlos en `recommendations`, con `kind: prevenir`.

## Costo

Sube de nivel solo si el anterior no responde.

1. **Triage:** ya viene en la evidencia.
2. **Detalle:** la hora, el host, la ruta o la IP sospechosa.

Si se agota el presupuesto, entrega el resultado parcial, di qué faltó y pregunta a la persona si autoriza seguir. Con su sí, repite con `--extra`.
