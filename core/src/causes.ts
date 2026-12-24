import type { Failures } from "./language/port.ts";
import type { Row } from "./telemetry/port.ts";
import type { AttackSignal, SlowDependency } from "./triage.ts";

export type Cause = { type: string; role: "origen posible" | "evento previo" | "consecuencia probable"; where: string; since?: string; evidence: string; discard_if: string };
export type Measures = Record<"traffic" | "outbound" | "pool-wait" | "queues" | "runtime" | "network" | "nodes" | "resources" | "cluster-changes" | "deployments" | "error-signatures" | "exceptions", Row[]> & { dependencies: SlowDependency[]; attacks: AttackSignal[]; providers: Record<string, Row[]>; onset?: string };

const n = (value: unknown) => Number(value ?? 0);
const round = (value: unknown) => Math.round(n(value) * 10) / 10;
const cache = /redis|memcache|valkey|hazelcast/i;
const external = (host: string) => host.includes(".") && !/\.(local|internal|svc)(:\d+)?$|^\d+(\.\d+){3}/.test(host);
const ranks: Cause["role"][] = ["origen posible", "evento previo", "consecuencia probable"];
const minutes = (from: unknown, to: unknown) => (Date.parse(String(to)) - Date.parse(String(from))) / 60_000;

export function slowProviders(rows: Row[]): Row[] {
  return rows.filter((r) => n(r.total) >= 20 && ((n(r.p95_ms) >= 1000 && n(r.p95_ms) > n(r.base_p95_ms) * 2.5) || (n(r.failed) >= 10 && n(r.failed) > n(r.base_failed) * 3)));
}

export function providerOnset(rows: Row[]): { since: string; before: Row; during: Row } | undefined {
  const middle = (list: Row[], key: string) => list.map((r) => n(r[key])).sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
  const calm = rows.slice(0, Math.max(3, Math.floor(rows.length / 4)));
  const [p50, p95, total] = [middle(calm, "p50_ms"), middle(calm, "p95_ms"), middle(calm, "total")];
  const start = rows.findIndex((r) => n(r.total) >= 10 && ((n(r.p95_ms) >= 1000 && n(r.p95_ms) > p95 * 2) || n(r.failed) >= n(r.total) * 0.2));
  if (start < 0) return;
  const during = rows.slice(start, start + 3);
  return { since: String(rows[start].time), before: { p50, p95, total }, during: { p50: middle(during, "p50_ms"), p95: middle(during, "p95_ms"), total: middle(during, "total") } };
}

export function trafficDrop(rows: Row[]): { from: string; to: string; minutes: number; left_pct: number; received_left_pct: number; back_pct: number } | undefined {
  const middle = (key: string) => rows.map((r) => n(r[key])).sort((a, b) => a - b)[Math.floor(rows.length / 2)];
  const [usual, received] = [middle("total"), middle("received_mb")];
  const runs = rows.reduce<Row[][]>((all, r, i) => {
    if (n(r.total) < usual * 0.5) i > 0 && n(rows[i - 1].total) < usual * 0.5 ? all.at(-1)!.push(r) : all.push([r]);
    return all;
  }, []);
  const longest = runs.sort((a, b) => b.length - a.length)[0];
  if (!longest || longest.length < 2 || !usual) return;
  const mean = (list: Row[], key: string) => list.reduce((sum, r) => sum + n(r[key]), 0) / list.length;
  const after = rows.slice(rows.indexOf(longest.at(-1)!) + 1, rows.indexOf(longest.at(-1)!) + 4);
  const pct = (value: number, of: number) => Math.round((100 * value) / (of || 1));
  return { from: String(longest[0].time), to: String(longest.at(-1)!.time), minutes: longest.length, left_pct: pct(mean(longest, "total"), usual), received_left_pct: pct(mean(longest, "received_mb"), received), back_pct: after.length ? pct(Math.max(...after.map((r) => n(r.total))), usual) : 0 };
}

export function causes(m: Measures, failures: Failures): Cause[] {
  const found: Cause[] = [];
  const add = (type: string, role: Cause["role"], where: unknown, evidence: string, discard_if: string, since?: unknown) => found.push({ type, role, where: String(where), ...(since ? { since: String(since) } : {}), evidence, discard_if });
  const origin = "origen posible";
  const effect = "consecuencia probable";

  for (const a of m.attacks) add("ataque", origin, `${a.service}, ${a.endpoint}`, a.reasons.join("; "), "el tráfico es legítimo: está en known_normal o viene de clientes habituales");

  const drop = trafficDrop(m.traffic);
  const past = drop && m.onset && drop.to < m.onset ? minutes(drop.to, m.onset) : 0;
  if (drop && drop.received_left_pct < 60) add("entrada o red del ambiente", past ? "evento previo" : origin, "todo el ambiente", `el tráfico bajó a ${drop.left_pct}% de lo habitual y los bytes de red a ${drop.received_left_pct}% durante ${drop.minutes} min; al volver llegó a ${drop.back_pct}%${past ? `. Terminó ${Math.round(past)} min antes de la primera degradación` : ""}`, past ? "es un incidente aparte. Solo sería el origen si el rebote saturó al servicio: su CPU pasó el 85% antes de los errores" : "los pods estaban caídos o hubo errores masivos al empezar el corte: entonces la falla es interna. Si no, revisa balanceador, WAF, DNS y proveedor de red, que no salen en la telemetría", drop.from);
  else if (drop) add("hueco de telemetría", origin, "todo el ambiente", `los requests medidos bajaron a ${drop.left_pct}% pero los bytes de red siguieron en ${drop.received_left_pct}%`, "los clientes reportaron un corte a esa hora", drop.from);

  const slow = slowProviders(m.outbound);
  for (const r of slow.filter((r) => external(String(r.destination)))) {
    const began = providerOnset(m.providers[`${r.service} ${r.destination}`] ?? []);
    const cpu = m.resources.find((c) => c.service === r.service);
    const detail = began ? `. Al empezar, la mediana pasó de ${round(began.before.p50)} a ${round(began.during.p50)} ms con ${n(began.before.total)} a ${n(began.during.total)} llamadas cada 2 min` : "";
    const own = cpu ? `. CPU máxima de quien llama: ${round(cpu.cpu_pct)}%` : "";
    add("proveedor externo", origin, `${r.destination}, llamado por ${r.service}`, `p95 de ${round(r.base_p95_ms)} a ${round(r.p95_ms)} ms, fallos de ${n(r.base_failed)} a ${n(r.failed)} en ${n(r.total)} llamadas${detail}${own}`, "otros destinos externos del mismo servicio también empeoraron (sería red o el propio servicio), o las llamadas al proveedor se dispararon", began?.since);
  }
  const externals = m.outbound.filter((r) => external(String(r.destination)) && n(r.total) >= 20);
  if (slow.filter((r) => external(String(r.destination))).length >= 3 && slow.length >= externals.length * 0.6) add("red de salida", origin, "varios destinos externos", `${slow.length} de ${externals.length} destinos empeoraron a la vez`, "todos comparten un solo servicio lento");

  for (const d of m.dependencies) {
    const loaded = d.loaded_by.map((l) => `${l.service} (${l.base} a ${l.total})`).join(", ");
    add(cache.test(d.kind) ? "caché" : "base de datos", d.loaded_by.some((l) => m.attacks.some((a) => a.service === l.service)) ? effect : origin, `${d.kind} ${d.instance}`, `latencia media de ${d.base_ms} a ${d.ms} ms. ${loaded ? `Quien aumentó la carga: ${loaded}` : "Nadie aumentó su carga: apunta a la propia instancia, a bloqueos o a una consulta lenta"}`, loaded ? "la carga subió después de la lentitud" : "la lentitud es solo de un servicio: revisa sus consultas y su CPU");
  }
  for (const r of m["pool-wait"].filter((r) => n(r.total) >= 10 && n(r.total) > n(r.base) * 3)) add("pool de conexiones agotado", effect, `${r.service} hacia ${r.instance}`, `${n(r.total)} esperas de más de 1 s por una conexión libre, base ${n(r.base)}`, "ninguna otra causa empezó antes: revisa el tamaño del pool y conexiones que no se devuelven");
  for (const r of m.queues) {
    if (n(r.base) >= 50 && n(r.total) < n(r.base) * 0.3) add("cola", origin, `${r.queue || r.system} en ${r.service}`, `${r.role === "consumer" ? "consumo" : "envío"} de ${n(r.base)} a ${n(r.total)} mensajes`, "todo el tráfico bajó igual");
    else if (n(r.failed) >= 10 || (n(r.ms) >= 1000 && n(r.ms) > n(r.base_ms) * 3)) add("cola", origin, `${r.queue || r.system} en ${r.service}`, `${n(r.failed)} fallos, ${round(r.base_ms)} a ${round(r.ms)} ms por mensaje`, "el consumidor espera a otro servicio lento");
  }

  const probes = new Map(m["cluster-changes"].filter((r) => String(r.event).includes("failed liveness probe")).map((r) => [r.service, r]));
  for (const r of m.resources) {
    if (n(r.oom_kills) > 0) add("memoria del contenedor", origin, r.service, `${n(r.oom_kills)} muertes por memoria, uso máximo ${round(r.memory_pct)}% del límite`, "la memoria subió porque se acumularon requests en espera de otra falla");
    else if (n(r.memory_pct) >= 90) add("memoria del contenedor", origin, r.service, `memoria en ${round(r.memory_pct)}% del límite, sin muertes`, "ese porcentaje es habitual en el servicio");
    if (n(r.cpu_pct) >= 90 && n(r.throttled_pct) >= 25) add("CPU del contenedor", n(r.restarts) || m.attacks.some((a) => a.service === r.service) ? effect : origin, r.service, `CPU en ${round(r.cpu_pct)}% del límite y frenada ${round(r.throttled_pct)}%`, "empezó antes que los reinicios y que los errores", r.saturated_since);
    if (n(r.restarts) > 0 && !n(r.oom_kills)) add("reinicios de pods", effect, r.service, `${n(r.restarts)} reinicios${probes.has(r.service) ? ", porque falló la comprobación de salud" : ", motivo sin confirmar"}`, "empezaron antes que los errores: revisa arranque, configuración y la comprobación de salud", probes.get(r.service)?.first);
  }
  for (const r of m.nodes) add("nodo", origin, r.node, `condición ${r.condition}`, "los pods afectados están en otros nodos", r.first);
  for (const r of m["cluster-changes"].filter((r) => /ImagePull|Error creating|FailedScheduling|Insufficient|Back-off/.test(String(r.event)))) add("Kubernetes", origin, r.service, `${r.event} (${n(r.total)} veces)`, "el servicio conserva réplicas sanas suficientes", r.first);
  const fewer = m["cluster-changes"].flatMap((r) => {
    const [, before, after] = /'replicas'.*from '(\d+)' to '(\d+)'/.exec(String(r.event)) ?? [];
    return Number(after) < Number(before) ? [{ text: `${r.service} de ${before} a ${after}`, first: String(r.first) }] : [];
  });
  if (fewer.length) {
    const first = fewer.map((f) => f.first).sort()[0];
    add("menos réplicas", drop && first >= drop.from ? effect : origin, fewer.map((f) => f.text).join(", "), "el autoescalado o un cambio manual quitó capacidad", "los servicios no perdieron capacidad útil: CPU baja y sin espera", first);
  }

  for (const r of m.runtime) {
    if (n(r.heap_pct) >= 90) add("máquina virtual", origin, r.service, `memoria interna en ${round(r.heap_pct)}% de su máximo, pausas de ${round(r.pause_pct)}%`, "ese porcentaje es habitual y las pausas no subieron");
    else if (n(r.pause_pct) >= 20 && n(r.pause_pct) > n(r.base_pause_pct) * 3) add("máquina virtual", origin, r.service, `pausas por limpieza de memoria de ${round(r.base_pause_pct)}% a ${round(r.pause_pct)}% del tiempo`, "coincide con el arranque de los pods o con la CPU frenada");
    if (n(r.threads) >= 200 && n(r.threads) > n(r.base_threads) * 2) add("hilos acumulados", effect, r.service, `hilos de ${n(r.base_threads)} a ${n(r.threads)}`, "no hay ninguna dependencia lenta: puede ser una fuga o un bloqueo entre hilos");
  }
  for (const r of m.network) if ((n(r.resent_pct) >= 2 && n(r.resent_pct) > n(r.base_resent_pct) * 3) || n(r.timeouts) >= 20 || n(r.resets) >= 50) add("red", origin, r.service, `${round(r.resent_pct)}% de paquetes reenviados (base ${round(r.base_resent_pct)}%), ${n(r.resets)} conexiones cortadas, ${n(r.timeouts)} vencidas`, "solo afecta a un destino: es ese destino, no la red");

  for (const r of m.deployments.filter((r) => m.deployments.some((o) => o.service === r.service && o.version !== r.version && String(o.first) < String(r.first)))) {
    const gap = m.onset ? minutes(r.first, m.onset) : NaN;
    if (gap >= -5 && gap <= 120) add("despliegue", origin, r.service, `versión ${r.version}, ${Math.round(gap)} min antes de la primera degradación`, "los errores existían con la versión anterior, o ese servicio no está en la cadena que falla", r.first);
  }
  const errors = [...m["error-signatures"].filter((r) => r.state !== "habitual").map((r) => ({ service: r.service, text: `${r.logger} ${r.signature}`, total: r.total, first: r.first })), ...m.exceptions.map((r) => ({ service: r.service, text: `${r.type} ${r.message ?? ""}`, total: r.total, first: undefined }))];
  for (const { type, pattern, discard_if } of failures) {
    const hits = errors.filter((e) => pattern.test(e.text));
    for (const e of hits.slice(0, 2)) add(type, origin, e.service, `${n(e.total)} veces: ${e.text.trim().slice(0, 140)}`, discard_if, e.first);
  }
  for (const c of found) if (c.role === origin && c.since && m.onset && minutes(m.onset, c.since) > 5) c.role = effect;
  return found.sort((a, b) => ranks.indexOf(a.role) - ranks.indexOf(b.role) || Number(b.type === "ataque") - Number(a.type === "ataque") || (a.since ?? "9").localeCompare(b.since ?? "9"));
}
