import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { causes, slowProviders, trafficDrop, type Measures } from "../src/causes.ts";
import { draw, readSpec } from "../src/diagram.ts";
import { activity, aligned, firstSeen, onsets, slices, status } from "../src/evidence.ts";
import { excerpt, knobs, linked } from "../src/facts.ts";
import { generic } from "../src/language/generic.ts";
import { javaSpring } from "../src/language/java-spring.ts";
import { patterns } from "../src/patterns.ts";
import { authChanges, covering, merged, suspects, verdict } from "../src/scan.ts";
import { cached } from "../src/telemetry/cache.ts";
import { acceptedCredential, type Query, type Row, type Telemetry } from "../src/telemetry/port.ts";
import type { AttackSignal } from "../src/triage.ts";

const empty: Measures = { traffic: [], outbound: [], "pool-wait": [], queues: [], runtime: [], network: [], nodes: [], resources: [], "cluster-changes": [], deployments: [], "error-signatures": [], exceptions: [], dependencies: [], attacks: [], providers: {} };
const types = (measures: Partial<Measures>, failures = javaSpring.failures) => causes({ ...empty, ...measures }, failures).map((c) => `${c.type} | ${c.role}`);
const at = (minute: number) => `2026-01-02T10:${String(minute).padStart(2, "0")}:00-05:00`;
const provider = { service: "api-pagos", destination: "api.banco.example", total: 900, base: 950, failed: 170, base_failed: 0, p95_ms: 44000, base_p95_ms: 12000 };
const calm = { service: "api-pagos", memory_pct: 60, cpu_pct: 30, throttled_pct: 2, oom_kills: 0, restarts: 0 };

test("sin anomalías no inventa una causa", () => {
  assert.deepEqual(types({ outbound: [{ ...provider, failed: 0, p95_ms: 12500 }], resources: [calm], traffic: Array.from({ length: 30 }, (_, i) => ({ time: at(i), total: 1000, received_mb: 50 })) }), []);
});

test("un proveedor lento es el origen y el pool agotado y los reinicios su efecto", () => {
  const found = types({
    outbound: [provider],
    "pool-wait": [{ service: "api-pagos", instance: "db-1", total: 1800, base: 0, ms: 3100, base_ms: 1 }],
    resources: [{ ...calm, restarts: 12 }],
    "cluster-changes": [{ service: "api-pagos", event: "Container api failed liveness probe, will be restarted", total: 12, first: at(9) }],
  });
  assert.deepEqual(found, ["proveedor externo | origen posible", "reinicios de pods | consecuencia probable", "pool de conexiones agotado | consecuencia probable"]);
});

test("distingue base de datos, caché, cola, memoria, máquina virtual, red y nodo", () => {
  const slow = (kind: string) => ({ kind, instance: "x-1", ms: 40, base_ms: 2, loaded_by: [], victims: ["api-pagos"] });
  assert.deepEqual(types({ dependencies: [slow("mysql")] }), ["base de datos | origen posible"]);
  assert.deepEqual(types({ dependencies: [slow("redis")] }), ["caché | origen posible"]);
  assert.deepEqual(types({ queues: [{ service: "api-pagos", system: "kafka", queue: "pagos", role: "consumer", total: 10, base: 900, failed: 0, ms: 5, base_ms: 5 }] }), ["cola | origen posible"]);
  assert.deepEqual(types({ resources: [{ ...calm, oom_kills: 3, restarts: 3, memory_pct: 99 }] }), ["memoria del contenedor | origen posible"]);
  assert.deepEqual(types({ runtime: [{ service: "api-pagos", heap_pct: 97, pause_pct: 45, base_pause_pct: 2, threads: 90, base_threads: 80 }] }), ["máquina virtual | origen posible"]);
  assert.deepEqual(types({ network: [{ service: "api-pagos", resent_pct: 6, base_resent_pct: 0.1, resets: 0, timeouts: 0 }] }), ["red | origen posible"]);
  assert.deepEqual(types({ nodes: [{ node: "n-1", condition: "MemoryPressure", first: at(1) }] }), ["nodo | origen posible"]);
});

test("un ataque medido va primero y la CPU del servicio atacado es su efecto", () => {
  const attack: AttackSignal = { service: "api-pagos", endpoint: "buscar", samples: 90, total: 9000, base: 0, ok: 6000, s4xx: 3000, s5xx: 0, ips: 90, agents: 1, confidence: "alta", reasons: ["pasó de 0 a 9000"] };
  const fewer = { service: "api-pagos", event: "Scaled 'replicas' from '6' to '5'", total: 1, first: at(3) };
  assert.deepEqual(types({ attacks: [attack], resources: [{ ...calm, cpu_pct: 99, throttled_pct: 70 }], "cluster-changes": [fewer] }), ["ataque | origen posible", "menos réplicas | origen posible", "CPU del contenedor | consecuencia probable"]);
});

test("un despliegue solo cuenta si precede a la degradación", () => {
  const deployments = [{ service: "api-pagos", version: "1", first: at(0), last: at(9) }, { service: "api-pagos", version: "2", first: at(10), last: at(59) }];
  assert.deepEqual(types({ deployments, onset: at(14) }), ["despliegue | origen posible"]);
  assert.deepEqual(types({ deployments, onset: at(2) }), []);
  assert.deepEqual(types({ nodes: [{ node: "n-1", condition: "MemoryPressure", first: at(20) }], onset: at(2) }), ["nodo | consecuencia probable"]);
});

test("los errores propios de cada lenguaje señalan código, red o configuración", () => {
  const thrown = (type: string): Partial<Measures> => ({ exceptions: [{ service: "api-pagos", type, message: "", total: 40 }] });
  assert.deepEqual(types(thrown("java.lang.NullPointerException")), ["código | origen posible"]);
  assert.deepEqual(types(thrown("java.net.UnknownHostException")), ["red | origen posible"]);
  assert.deepEqual(types(thrown("TypeError: x is undefined"), generic.failures), ["código | origen posible"]);
  assert.deepEqual(types({ "error-signatures": [{ service: "api-pagos", logger: "A", signature: "NullPointerException", total: 9, state: "habitual" }] }), []);
});

test("la caché que carga un servicio atacado es efecto del ataque", () => {
  const attack = { service: "api-pagos", endpoint: "consultar", samples: 300, total: 300, base: 0, ok: 140, s4xx: 150, s5xx: 5, ips: 200, agents: 1, confidence: "alta" as const, reasons: ["el tráfico pasó de 0 a 300"] };
  const cache = { kind: "redis", instance: "cache-1", ms: 24, base_ms: 1, loaded_by: [{ service: "api-pagos", total: 900, base: 200 }], victims: ["motor-cobros"] };
  assert.deepEqual(types({ attacks: [attack], dependencies: [cache] }), ["ataque | origen posible", "caché | consecuencia probable"]);
});

test("separa un corte de tráfico de un hueco de telemetría", () => {
  const minutes = (received: number): Row[] => Array.from({ length: 30 }, (_, i) => ({ time: at(i), total: i >= 10 && i < 17 ? 100 : 1000, received_mb: i >= 10 && i < 17 ? received : 50 }));
  assert.deepEqual(trafficDrop(minutes(4)), { from: at(10), to: at(16), minutes: 7, left_pct: 10, received_left_pct: 8, back_pct: 100 });
  assert.deepEqual(types({ traffic: minutes(4) }), ["entrada o red del ambiente | origen posible"]);
  assert.deepEqual(types({ traffic: minutes(48) }), ["hueco de telemetría | origen posible"]);
});

test("un corte que terminó antes de la falla es un evento previo, y el proveedor trae su hora", () => {
  const traffic: Row[] = Array.from({ length: 30 }, (_, i) => ({ time: at(i), total: i >= 10 && i < 17 ? 100 : 1000, received_mb: i >= 10 && i < 17 ? 4 : 50 }));
  const minutes = Array.from({ length: 12 }, (_, i) => ({ time: at(i * 2), total: 250, failed: 0, p50_ms: i > 9 ? 8300 : 2000, p95_ms: i > 9 ? 30000 : 11500 }));
  const found = causes({ ...empty, traffic, outbound: [provider], providers: { "api-pagos api.banco.example": minutes }, onset: at(20) }, javaSpring.failures);
  assert.deepEqual(found.map((c) => [c.type, c.role, c.since]), [["proveedor externo", "origen posible", at(20)], ["entrada o red del ambiente", "evento previo", at(10)]]);
});

test("dibuja el problema con un solo origen y recorta lo que no cabe", () => {
  const spec = `type: falla
title: El banco dejó de responder <hoy>
window: 18:56 a 19:08
cause: El proveedor tardó 100 s
confidence: alta
app | App | cliente
api | api-pagos | servicio | 33 reinicios
banco | api.banco.example | proveedor externo | | origen
app -> api | error 500
api -> banco | espera 100 s
app ..> banco`;
  const html = draw(readSpec(spec));
  assert.match(html, /El banco dejó de responder &#60;hoy&#62;/);
  assert.equal(html.match(/marker-end/g)!.length, 4);
  assert.doesNotMatch(html, /NaN|undefined|https?:\/\/(?!www\.w3\.org)/);
  assert.throws(() => readSpec(spec.replace("| origen", "| sano")), /un solo nodo/);
  assert.throws(() => readSpec(spec.replace("app -> api", "app -> otro")), /no une dos nodos/);
  assert.match(draw(readSpec(spec.replace("error 500", "x".repeat(60)))), /…/);
  const header = spec.split("\n").slice(0, 5).join("\n");
  assert.equal(readSpec(`${header}\norigin: api-pagos`).origin, "api-pagos");
  assert.throws(() => readSpec(header), /Falta origin/);
  assert.throws(() => readSpec(`${header}\nx | Bot | atacante | 5 IP | origen\ny | api | servicio | 9 | afectado\nx -> y`), /rol atacante/);
});

test("ordena los servicios por el momento en que se degradaron", () => {
  const line = (service: string, bad: number): Row[] => Array.from({ length: 10 }, (_, i) => ({ time: at(i), service, total: 100, failed: i >= bad ? 40 : 0, p95_ms: 200 }));
  assert.deepEqual(onsets([...line("ux-pagos", 6), ...line("api-pagos", 3), ...line("sano", 99)]).map((r) => r.service), ["api-pagos", "ux-pagos"]);
  assert.deepEqual(slowProviders([{ ...provider, total: 5 }]), []);
});

test("solo entrega las fichas de ataque pedidas", () => {
  const index = patterns([]);
  assert.match(index, /Índice por señal/);
  assert.ok(index.length < 9000);
  const [, name] = /^\| \*{0,2}([^|*]+?)\*{0,2} \|/m.exec(readFileSync(join(import.meta.dirname, "..", "..", "plugins", "ops", "skills", "flow-diagnosis", "references", "attack-patterns.md"), "utf8").split(/^## /m)[2].split("\n").slice(4).join("\n"))!;
  assert.ok(patterns([name]).includes(name));
  assert.match(patterns(["no existe"]), /Ningún patrón[^]*Índice por señal/);
});

test("guarda enmascaradas las ventanas cerradas y no las vuelve a pagar", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cache-"));
  let calls = 0;
  const live = { name: "x", supports: () => true, run: async () => ({ rows: [{ service: "a", trace: "t", content: "correo ana@example.com" }], scanned_gb: ++calls, incomplete: false }) } as unknown as Telemetry;
  const query = { from: at(0), to: at(30), workloads: ["a"] } as unknown as Query;
  const later = cached(live, dir, () => Date.parse(at(59)));
  await later.run("log-samples", query);
  assert.equal((await later.run("log-samples", query)).scanned_gb, 0);
  assert.equal(calls, 1);
  assert.doesNotMatch(readFileSync(join(dir, readdirSync(dir)[0]), "utf8"), /ana@example/);
  await cached(live, dir, () => Date.parse(at(31))).run("log-samples", { ...query, to: at(29) });
  assert.equal(calls, 2);
});

const minute = (m: number) => new Date(Date.UTC(2026, 0, 2, 0, m)).toISOString();

test("dice cuándo empezó, paró y volvió el atacante, y qué no se alcanzó a ver", () => {
  const line = (...minutes: number[]): Row[] => minutes.map((m) => ({ time: minute(m), total: 100 }));
  const [seen] = activity(line(20, 25, 60, 65), minute(0), minute(120), "UTC");
  assert.equal(seen.total, 400);
  assert.match(String(seen.start), /^confirmado/);
  assert.match(String(seen.end), /^se detuvo/);
  assert.match(status([["cliente nuevo en api", []], ["actividad real de ese cliente en api", [seen]]]).join(), /^estado del ataque api: SE DETUVO/);
  const pair: [string, Row[]][] = [["actividad real de ese cliente en api", [{ ...seen, client: "A/1", first: "2026-01-15T11:00:00-05:00" }]], ["actividad real de ese cliente en api", [{ ...seen, client: "B/1", first: "2026-01-15T09:00:00-05:00" }]]];
  assert.deepEqual(status(pair).map((line) => line.split(":")[0]), ["estado del ataque api, cliente A/1", "estado del ataque api, cliente B/1"]);
  assert.equal(firstSeen(pair), "2026-01-15T14:00:00.000Z");
  assert.match(String(seen.pauses), /00:25:00.* a .*01:00:00/);
  const [cut] = activity(line(0, 5, 10), minute(0), minute(12), "UTC");
  assert.match(String(cut.start), /antes/);
  assert.match(String(cut.end), /no se vio el final/);
  assert.equal(cut.pauses, "ninguna");
  assert.deepEqual(activity([], minute(0), minute(10), "UTC"), []);
});

test("saca del código solo tiempos, pools y las líneas señaladas", () => {
  assert.equal(knobs("server.port=80\napi.read-timeout=100\n# pool viejo\ndb.maximum-pool-size=10"), "2\tapi.read-timeout=100\n4\tdb.maximum-pool-size=10");
  assert.equal(excerpt("a\nb\nc\nd\ne", 3, 1), "2\tb\n3\tc\n4\td");
  assert.equal(excerpt("a\nb", 1, 5), "1\ta\n2\tb");
  const files = ["src/ChargeService.java", "src/ChargeServiceImpl.java", "src/PaymentResult.java", "test/PaymentResultTest.java", "src/Otro.java"];
  assert.deepEqual(linked("PaymentResult validate() { return chargeService.generate(); }", files), ["src/PaymentResult.java", "src/ChargeServiceImpl.java", "src/ChargeService.java"]);
});

test("la revisión de ataques parte la ventana y no da por sano lo que no midió", () => {
  const day = (time: string) => `2026-01-15T${time}:00.000Z`;
  const cuts = (from: string, to: string) => aligned({ from: day(from), to: day(to) }, 60).map((w) => `${w.from.slice(11, 16)}-${w.to.slice(11, 16)}`);
  assert.deepEqual(cuts("10:28", "13:00"), ["10:28-11:00", "11:00-12:00", "12:00-13:00"]);
  assert.deepEqual(cuts("10:55", "12:05"), ["10:55-12:05"]);
  const client = (name: string, total: number, base: number, s4xx: number) => ({ client: name, total, base, s4xx });
  const crowd = Array.from({ length: 9 }, (_, i) => client(`celular-${i}`, 1000 + i, 180, 200));
  assert.deepEqual(suspects([...crowd, client("escaner", 116, 0, 105), client("atacante", 501, 6, 379), client("extractor", 90, 0, 0)]).slice(0, 4).map((r) => r.client), ["atacante", "escaner", "extractor", "celular-8"]);
  const parts = [[{ k: "a", total: 9 }, { k: "b", total: 5 }], [{ k: "a", total: 10 }], [{ k: "c", total: 3 }]];
  assert.deepEqual(covering([{ k: "a" }, { k: "b" }, { k: "c" }], parts, ["k"], 2), [0, 0, 2]);
  assert.deepEqual(covering([{ k: "a" }, { k: "b" }, { k: "c" }], parts, ["k"], 1), [0, 0, undefined]);
  assert.deepEqual(merged([{ route: "/a", total: 3, ips: 2, examples: "/x /y" }, { route: "/b", total: 9, ips: 1, examples: "" }, { route: "/a", total: 4, ips: 5, examples: "/y /z" }], ["route"]), [{ route: "/b", total: 9, ips: 1, examples: "" }, { route: "/a", total: 7, ips: 5, examples: "/x /y /z" }]);
  assert.deepEqual(slices({ from: minute(0), to: minute(70) }, 30).map((w) => (Date.parse(w.to) - Date.parse(w.from)) / 60_000), [30, 30, 10]);
  assert.match(verdict([], []), /^SIN SEÑALES/);
  assert.match(verdict([], ["probing: incompleta"]), /^NO REVISADO/);
  assert.equal(verdict([{} as AttackSignal], ["probing: incompleta"], undefined, ["credencial"]), "ATAQUE");
  assert.equal(verdict([], ["probing: incompleta"], "sin medir", ["credencial", "traversal"]), "SOSPECHOSO: credencial; traversal");
});

test("un error de autenticación raro se muestra, y una credencial aceptada va primero aunque ya estuviera en la línea base", () => {
  const error = (reason: string, total: number, base: number) => ({ type: "ERROR", client: "canal", reason, total, base, ips: 1 });
  const rows = [error("token vencido", 9000, 8000), error("cliente apagado", 500, 0), error("habitual", 4, 3), error("cliente inexistente", 2, 0), error(acceptedCredential, 3, 12)];
  assert.deepEqual(authChanges(rows).map((r) => r.reason), [acceptedCredential, "cliente apagado", "cliente inexistente"]);
});
