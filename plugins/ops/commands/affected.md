---
description: Genera el reporte de usuarios afectados (CSV segmentados y SQL de ajuste con guardas) para un incidente
argument-hint: "[flujo] [ventana] [firma o descripción del error]"
---

Genera el reporte de usuarios afectados para `$ARGUMENTS`, o para el incidente diagnosticado en esta conversación.

1. Reúne: flujo, servicios del equipo activo, ventana ISO-8601, la firma del error y la causa. Si falta la firma, obtenla con la skill `flow-diagnosis` o pregunta.
2. Lanza el agente `affected-users-reporter` con esos datos.
3. Muestra solo conteos por segmento, la ruta de la carpeta generada y los pasos para el equipo. No muestres listas de ids ni datos personales en el chat.
4. Recuerda que los SQL no llevan COMMIT y deben ejecutarse primero con su SELECT de verificación.
