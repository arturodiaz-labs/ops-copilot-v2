---
description: Diagnostica un problema productivo en un flujo del equipo activo, clasificando primero si es un ataque o un bug
argument-hint: "<flujo> <síntoma> [ventana, ej. 'desde 10:30' o '2h']"
---

Diagnostica: `$ARGUMENTS`

Sigue la skill `flow-diagnosis` paso a paso. Empieza siempre por el triage de ataque o bug y haz el análisis que corresponda a su resultado. Usa solo los servicios del equipo activo, salvo para el triage y para seguir a un atacante. Si falta el flujo, el síntoma o la ventana, pregunta una sola vez y luego continúa.
