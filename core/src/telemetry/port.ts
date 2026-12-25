export type Window = { from: string; to: string };
export type Param = "services" | "route" | "client" | "text" | "trace" | "endpoint" | "owner" | "filter" | "success";
export type Kind = "text" | "exact" | "number" | "time" | "person";
export type Row = Record<string, unknown>;
export type Result = { rows: Row[]; scanned_gb: number; incomplete: boolean; window?: Window; cached?: boolean };
export type Security = { auth_workload?: string; auth_system?: string; trusted_images?: string[]; system_namespaces?: string[] };
export type Query = Window & Partial<Record<Exclude<Param, "services">, string>> & { base: Window; workloads: string[]; targets: string[]; gb: number; security: Security };
export type Operation = { about: string; needs?: Param[]; accepts?: Param[]; compares?: boolean; free?: boolean; current?: boolean; columns: Record<string, Kind> };

export type Telemetry = {
  language: string;
  supports(operation: OperationName): boolean;
  run(operation: OperationName, query: Query): Promise<Result>;
  raw(text: string, window: Window, gb: number, rows: number): Promise<Result>;
  workloads(): Promise<string[]>;
};

const statuses = { total: "number", base: "number", ok: "number", s4xx: "number", s5xx: "number", ips: "number" } as const;

const define = <T extends Record<string, Operation>>(operations: T) => operations;

export const operations = define({
  endpoints: { about: "Todos los endpoints que reciben clientes, frente a la línea base. La usa triage.", compares: true, columns: { service: "exact", endpoint: "text", samples: "number", ...statuses, agents: "number" } },
  dependencies: { about: "Llamadas y latencia de cada dependencia compartida, por servicio, sin contar la espera de una conexión libre. La usa triage.", accepts: ["services"], compares: true, columns: { kind: "exact", instance: "exact", service: "exact", samples: "number", total: "number", base: "number", ms: "number", base_ms: "number" } },
  volume: { about: "Requests exactos de un endpoint por código de respuesta.", needs: ["endpoint"], free: true, columns: { service: "exact", endpoint: "exact", status: "exact", total: "number" } },
  "flow-services": { about: "Servicios que participan en las trazas que entran por un servicio. Usa 15 minutos: escanea mucho.", needs: ["services"], columns: { service: "exact", traces: "number", failed: "number" } },
  health: { about: "Requests, fallidos y p95 por servicio.", needs: ["services"], columns: { service: "exact", total: "number", failed: "number", p95_ms: "number" } },
  timeline: { about: "Requests, fallidos y p95 en el tiempo. Por minuto si la ventana es de 30 minutos o menos.", needs: ["services"], accepts: ["client"], columns: { time: "time", service: "exact", total: "number", failed: "number", p95_ms: "number" } },
  "failed-endpoints": { about: "Endpoints con requests fallidos y su código.", needs: ["services"], columns: { service: "exact", endpoint: "text", status: "exact", total: "number" } },
  exceptions: { about: "Excepciones en las trazas fallidas.", needs: ["services"], columns: { service: "exact", type: "exact", message: "text", total: "number" } },
  "error-signatures": { about: "Errores de los logs agrupados por firma, frente a la línea base.", needs: ["services"], compares: true, columns: { service: "exact", logger: "exact", signature: "text", total: "number", base: "number", state: "exact", first: "time", last: "time" } },
  "log-samples": { about: "Hasta 3 líneas de log que contienen un texto, con su traza y su stacktrace.", needs: ["services", "text"], columns: { time: "time", service: "exact", trace: "exact", content: "text" } },
  "log-matches": { about: "Cuenta las líneas de log que cumplen un filtro propio de la telemetría. Sirve para probar una firma. El filtro va en la misma forma que error_filter del contexto.", needs: ["services", "filter"], columns: { service: "exact", total: "number", first: "time", last: "time" } },
  affected: { about: "Personas con el error que contiene --text (varios textos separados con ||): cuántas se recuperaron, volvieron o no. --success es el texto del log que prueba que el flujo terminó bien. Usa una ventana que llegue hasta la recuperación, y suma los servicios donde sí aparece la persona. Con --out <carpeta nueva> guarda un CSV por estado, con la lista completa.", needs: ["services", "text"], accepts: ["success"], columns: { person: "person", total: "number", first: "time", last: "time", later: "time", done: "time" } },
  trace: { about: "Una traza completa, en orden.", needs: ["trace"], columns: { time: "time", service: "exact", span: "text", endpoint: "text", status: "exact", failed: "exact", ms: "number" } },
  events: { about: "Alertas de la plataforma sobre los servicios: recursos, reinicios, disponibilidad, errores y lentitud.", needs: ["services"], columns: { service: "exact", type: "exact", name: "text", status: "exact", total: "number", first: "time" } },
  problems: { about: "Problemas abiertos ahora en toda la plataforma.", current: true, columns: { id: "exact", name: "text", first: "time" } },
  traffic: { about: "Tráfico de todo el ambiente por minuto y datos de red recibidos. Muestra cortes generales y rebotes.", free: true, columns: { time: "time", total: "number", received_mb: "number" } },
  outbound: { about: "Llamadas HTTP salientes por destino, con p95 y fallos frente a la línea base. Delata a un proveedor externo o servicio lento.", needs: ["services"], compares: true, columns: { service: "exact", destination: "exact", total: "number", base: "number", failed: "number", base_failed: "number", p95_ms: "number", base_p95_ms: "number" } },
  "outbound-timeline": { about: "Llamadas HTTP salientes a un destino (--text), en el tiempo: cuándo se puso lento y si subió el volumen.", needs: ["services", "text"], columns: { time: "time", total: "number", failed: "number", p50_ms: "number", p95_ms: "number" } },
  "pool-wait": { about: "Espera por una conexión libre a la base de datos. Es un síntoma: algo retiene las conexiones.", needs: ["services"], compares: true, columns: { service: "exact", instance: "exact", total: "number", base: "number", ms: "number", base_ms: "number" } },
  queues: { about: "Mensajes por cola y sentido, con tiempo y fallos frente a la línea base.", needs: ["services"], compares: true, columns: { service: "exact", system: "exact", queue: "exact", role: "exact", total: "number", base: "number", failed: "number", ms: "number", base_ms: "number" } },
  runtime: { about: "Máquina virtual del lenguaje: memoria usada frente a su máximo, % del tiempo en pausa por limpieza de memoria e hilos.", needs: ["services"], compares: true, free: true, columns: { service: "exact", heap_pct: "number", pause_pct: "number", base_pause_pct: "number", threads: "number", base_threads: "number" } },
  network: { about: "Red de cada servicio: % de paquetes reenviados, conexiones cortadas o vencidas y tiempo de ida y vuelta.", needs: ["services"], compares: true, free: true, columns: { service: "exact", resent_pct: "number", base_resent_pct: "number", resets: "number", timeouts: "number", round_trip_ms: "number", base_round_trip_ms: "number" } },
  nodes: { about: "Nodos del cluster con problemas de memoria, disco, procesos, red o disponibilidad.", free: true, columns: { node: "exact", condition: "exact", first: "time" } },
  resources: { about: "Memoria y CPU máximas frente al límite, desde cuándo la CPU pasa del 85 %, CPU frenada, muertes por memoria y reinicios.", needs: ["services"], free: true, columns: { service: "exact", memory_pct: "number", cpu_millicores: "number", cpu_pct: "number", throttled_pct: "number", oom_kills: "number", restarts: "number", saturated_since: "time" } },
  pods: { about: "Estado actual de cada instancia y por qué terminó la anterior.", needs: ["services"], free: true, current: true, columns: { service: "exact", pod: "exact", phase: "exact", restarts: "number", last_exit: "exact", started: "time" } },
  deployments: { about: "Versiones que atendieron tráfico en las 24 horas previas al final de la ventana.", needs: ["services"], columns: { service: "exact", version: "exact", first: "time", last: "time" } },
  owner: { about: "Equipo dueño de cada servicio, según su etiqueta.", needs: ["services"], free: true, columns: { service: "exact", owner: "exact" } },
  owned: { about: "Servicios de un equipo dueño. Sin --owner, lista los dueños.", accepts: ["owner"], free: true, columns: { owner: "exact", service: "exact" } },
  find: { about: "Servicios cuyo nombre contiene un texto.", needs: ["text"], free: true, current: true, columns: { service: "exact" } },
  routes: { about: "Rutas anómalas: suben de volumen, de 4xx o de 5xx frente a la línea base.", needs: ["services"], compares: true, columns: { service: "exact", method: "exact", route: "text", samples: "number", ...statuses, base4xx: "number", base5xx: "number" } },
  clients: { about: "Clientes nuevos: User-Agents casi ausentes en la línea base. Úsala en servicios de entrada.", needs: ["services"], compares: true, columns: { client: "exact", samples: "number", ...statuses, routes: "number", route: "text" } },
  probing: { about: "Sondeo, bypass por ruta, payloads y escáneres en todos los servicios. Usa tramos de 1 hora: escanea mucho.", accepts: ["services"], columns: { service: "exact", kind: "exact", status: "exact", samples: "number", total: "number", routes: "number", ips: "number", client: "exact", examples: "text" } },
  "ip-concentration": { about: "Reparto de los requests de una ruta entre IPs.", needs: ["services", "route"], columns: { service: "exact", ips: "number", total: "number", p50: "number", max: "number" } },
  "legit-impact": { about: "Tráfico de un cliente sospechoso frente al resto, en el tiempo.", needs: ["services", "client"], columns: { time: "time", suspect: "number", suspect_ok: "number", rest: "number", rest_5xx: "number", rest_p95_ms: "number" } },
  trail: { about: "Todo lo que tocó un cliente, en cualquier servicio.", needs: ["client"], columns: { service: "exact", method: "exact", route: "text", total: "number", ok: "number", ips: "number", first: "time", last: "time" } },
  enumeration: { about: "Clientes que recorren muchos recursos distintos en una misma ruta.", needs: ["services"], columns: { service: "exact", route: "text", ip: "text", total: "number", resources: "number", ok: "number", s401_403: "number", s404: "number" } },
  "auth-errors": { about: "Errores de inicio de sesión frente a la línea base.", compares: true, columns: { type: "exact", client: "exact", reason: "text", total: "number", base: "number", ips: "number" } },
  destinations: { about: "Dominios externos a los que nadie llamaba en la línea base.", compares: true, columns: { destination: "exact", samples: "number", total: "number", services: "number", service: "exact" } },
  images: { about: "Contenedores con imágenes de registros no conocidos.", free: true, current: true, columns: { namespace: "exact", service: "exact", image: "exact", containers: "number", first: "time" } },
  "node-access": { about: "Pods con acceso al nodo, fuera de los namespaces de plataforma.", free: true, current: true, columns: { namespace: "exact", service: "exact", pods: "number", first: "time" } },
  "load-balancers": { about: "Balanceadores del cluster. internal=false es público.", free: true, current: true, columns: { namespace: "exact", name: "exact", internal: "exact", first: "time" } },
  "cluster-changes": { about: "Cambios de despliegue, reinicios por falla de la comprobación de salud o por memoria, pods que no arrancan, accesos denegados e imágenes que no bajan.", accepts: ["services"], columns: { namespace: "exact", service: "exact", event: "text", total: "number", first: "time" } },
  "network-spikes": { about: "Servicios que envían más del triple de datos que en la línea base.", compares: true, free: true, columns: { namespace: "exact", service: "exact", sent_mb: "number", base_mb: "number" } },
  "cpu-spikes": { about: "Servicios que usan más del triple de CPU que en la línea base.", compares: true, free: true, columns: { namespace: "exact", service: "exact", cpu_millicores: "number", base_millicores: "number" } },
});

export type OperationName = keyof typeof operations;

export const acceptedCredential = "credencial de cliente aceptada, sin permiso para usarla";

export function cast(rows: Row[], columns: Record<string, Kind>): Row[] {
  return rows.map((row) => Object.fromEntries(Object.entries(columns).map(([name, kind]) => {
    const value = row[name];
    if (value === null || value === undefined) return [name, undefined];
    return [name, kind === "number" ? Number(value) : Array.isArray(value) ? value.join(" ") : String(value)];
  })));
}

export function segments(rows: Row[]): (Row & { state: string })[] {
  const after = (time: unknown, last: unknown) => Boolean(time) && Date.parse(String(time)) > Date.parse(String(last));
  return rows.map((r) => ({ ...r, state: !r.person ? "sin identificar" : after(r.done, r.last) ? "recuperado" : after(r.later, r.last) ? "volvió sin ese error" : "no volvió" }));
}

export function signature(text: string): string {
  return text.replace(/[0-9a-f]{8}-[0-9a-f-]{27}|\b(?=[a-f]*\d)[0-9a-f]{12,}\b/gi, "#").replace(/\d+/g, "#").trim().slice(0, 120);
}

export function groupSignatures(rows: Row[]): Row[] {
  const groups = Object.values(Object.groupBy(rows, (r) => JSON.stringify([r.service, r.logger, signature(String(r.signature))])));
  return groups.map((group) => {
    const sum = (key: string) => group!.reduce((n, r) => n + Number(r[key] ?? 0), 0);
    const times = (key: string) => group!.map((r) => r[key]).filter((t) => t).map(String).sort();
    const [total, base] = [sum("total"), sum("base")];
    return {
      service: group![0].service, logger: group![0].logger, signature: signature(String(group![0].signature)), total, base,
      state: base === 0 ? "nueva" : total >= base * 3 ? "en alza" : "habitual", first: times("first")[0], last: times("last").at(-1),
    };
  }).filter((r) => r.total > 0).sort((a, b) => Number(a.state === "habitual") - Number(b.state === "habitual") || b.total - a.total).slice(0, 25);
}
