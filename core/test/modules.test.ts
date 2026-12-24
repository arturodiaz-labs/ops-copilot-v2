import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { csv, local, readWindow, shift } from "../src/ask.ts";
import { mask, maskRows, maskSecrets } from "../src/mask.ts";
import { azureDevops } from "../src/code/azure-devops.ts";
import { access, codeModules, language, telemetryModules } from "../src/modules.ts";
import { moduleSchemas } from "../src/schema.ts";
import { cast, groupSignatures, operations, segments, type Operation, type OperationName, type Query, type Telemetry } from "../src/telemetry/port.ts";
import { dynatrace, podState } from "../src/telemetry/dynatrace.ts";
import type { Run } from "../src/setup.ts";
import { recorded, recorder } from "../src/telemetry/recorded.ts";

const names = Object.keys(operations) as OperationName[];
const columnsOf = (name: OperationName) => (operations as Record<string, Operation>)[name].columns;
const window = { from: "2026-01-02T10:00:00.000Z", to: "2026-01-02T10:30:00.000Z" };
const query: Query = {
  ...window, base: shift(window, 1), workloads: ["api-svc"], targets: ["api-svc-*"], gb: 50, route: "/a", client: "UA", text: "falla", trace: "t1", endpoint: "pagar", owner: "pagos", filter: "true", success: "listo",
  security: { auth_workload: "login", auth_system: "keycloak", trusted_images: ["registry.example/"] },
};

const object = JSON.stringify({ status: { phase: "Running", startTime: window.from, containerStatuses: [{ restartCount: 2, state: {}, lastState: { terminated: { reason: "OOMKilled", exitCode: 137, finishedAt: window.from } } }] } });
const row = { ...Object.fromEntries(names.flatMap((n) => Object.entries(columnsOf(n))).sort(([, a], [, b]) => Number(a === "number") - Number(b === "number")).map(([c, kind]) => [c, kind === "number" ? 5 : kind === "time" ? window.from : "x"])), service: "api-svc", object };
let sent: string[] = [];
const dtctl: Run = async (command, args) => {
  assert.equal(command, "dtctl");
  sent = args;
  return { stdout: JSON.stringify({ records: [row], metadata: { scannedBytes: 2e9, notifications: [{ notificationType: "SCAN_LIMIT_GBYTES" }] } }) };
};

const config = { context: "acme", environment: "https://acme.example.com", error_filter: "true", client_ip_field: "ip", user_agent_field: "ua", owner_tag_prefix: "owner:", person_pattern: "LD:person" };
const live = dynatrace(config, query.security, dtctl);
const recordings = mkdtempSync(join(tmpdir(), "caso-"));

async function battery(source: Telemetry): Promise<void> {
  for (const name of names) {
    assert.equal(source.supports(name), true, name);
    const { rows, scanned_gb } = await source.run(name, query);
    assert.equal(typeof scanned_gb, "number");
    assert.ok(rows.length, name);
    for (const [column, kind] of Object.entries(columnsOf(name))) {
      assert.ok(rows[0][column] !== undefined, `${name} no entrega ${column}`);
      if (kind === "number") assert.ok(Number.isFinite(cast(rows, columnsOf(name))[0][column]), `${name}.${column} no es un número`);
      if (kind === "time") assert.ok(Date.parse(String(rows[0][column])), `${name}.${column} no es una hora`);
    }
  }
}

test("cada módulo registrado declara esquema, instalación y acceso", () => {
  for (const [kind, registry] of Object.entries({ telemetry: telemetryModules, code: codeModules })) {
    assert.deepEqual(Object.keys(registry), Object.keys(moduleSchemas[kind]));
    for (const name of Object.keys(registry)) assert.ok(access[name].tools.length && access[name].login({}).length && access[name].ready({}).length);
  }
});

test("el módulo en vivo cumple el contrato", () => battery(recorder(live, recordings)));

test("los casos grabados cumplen el mismo contrato", async () => {
  await battery(recorded(recordings));
  await assert.rejects(recorded(recordings).run("health", { ...query, workloads: ["otro"] }), /no tiene grabado/);
  await assert.rejects(recorded(recordings).run("health", { ...query, from: "2026-01-02T10:20:00Z", to: "2026-01-02T12:00:00Z" }), /no tiene grabado/);
});

test("la consulta pide todas las columnas del contrato, con tope y sin salir de las comillas", async () => {
  for (const name of names.filter((n) => n !== "pods" && n !== "error-signatures")) {
    await live.run(name, { ...query, workloads: ['a") | fields x //'] });
    const [, dql, ...rest] = sent;
    for (const column of Object.keys(columnsOf(name))) assert.match(dql, new RegExp(`\\b${column}\\b`), `${name} no pide ${column}`);
    assert.doesNotMatch(dql, /[^\\]"\) \| fields x/);
    if (name === "dependencies") assert.match(dql, /!= "CONNECT"/);
    assert.equal(rest[rest.indexOf("--default-scan-limit-gbytes") + 1], "50");
  }
});

test("un User-Agent de comprobación de salud no esconde un sondeo", async () => {
  await live.run("probing", query);
  const [, dql] = sent;
  assert.doesNotMatch(dql, /filterOut/);
  assert.match(dql, /health=\(contains\(ua, "GoogleHC"\) or contains\(ua, "kube-probe"\)\) and \(endsWith\(p, "\/health"\)/);
  assert.match(dql, /probe=[^\n]*xmlrpc"\) or \(contains\(p, "actuator"\)[^\n]*and not health\)\n/);
  assert.doesNotMatch(dql, /(payload|scanner)=[^\n]*health/);
  assert.match(dql, /bypass=contains\(replaceString\(p, ";jsessionid", ""\), ";"\)/);
  assert.match(dql, /client=substring\(ua, from:0, to:200\)/);
});

test("declara lo que no puede medir y avisa si quedó incompleta", async () => {
  const bare = telemetryModules.dynatrace({ ...config, client_ip_field: "", owner_tag_prefix: "", person_pattern: "" }, {});
  assert.deepEqual(names.filter((n) => !bare.supports(n)).sort(), ["affected", "auth-errors", "clients", "endpoints", "enumeration", "images", "ip-concentration", "legit-impact", "owned", "owner", "probing", "routes", "trail"]);
  assert.equal((await live.run("health", query)).incomplete, true);
  assert.throws(() => live.raw("fetch logs, scanLimitGBytes:-1", window, 50, 10), /tope/);
});

test("un código 137 solo es falta de memoria si la plataforma lo dice", async () => {
  assert.match(String((await live.run("pods", query)).rows[0].last_exit), /^OOMKilled/);
  assert.match(String(podState({ object: object.replace("OOMKilled", "Error") }).last_exit), /no por memoria/);
});

test("las grabaciones no guardan datos personales", async () => {
  const dir = mkdtempSync(join(tmpdir(), "privado-"));
  const source: Telemetry = { ...live, run: async () => ({ rows: [{ service: "a", content: "correo ana@example.com" }], scanned_gb: 0, incomplete: false }) };
  await recorder(source, dir).run("log-samples", query);
  assert.doesNotMatch(readFileSync(join(dir, readdirSync(dir)[0]), "utf8"), /ana@/);
});

test("separa afectados por lo que pasó después y no graba quiénes son", () => {
  const [first, last, later] = ["2026-01-02T10:00:00Z", "2026-01-02T10:05:00Z", "2026-01-02T10:09:00Z"];
  const rows = [{ person: "p1", last, later, done: later }, { person: "p2", last, later, done: first }, { person: "p3", last, later: first }, { last, later }];
  assert.deepEqual(segments(rows).map((r) => r.state), ["recuperado", "volvió sin ese error", "no volvió", "sin identificar"]);
  assert.match(String(maskRows([{ person: "p1" }], operations.affected.columns)[0].person), /^[0-9a-f]{12}$/);
});

test("agrupa firmas aunque cambien sus números", () => {
  const rows = [{ service: "a", logger: "L", signature: "falla id 123", total: 4, base: 0, first: "2026-01-02T10:05:00Z", last: "2026-01-02T10:06:00Z" }, { service: "a", logger: "L", signature: "falla id 9", total: 2, base: 1, first: "2026-01-02T10:01:00Z", last: "2026-01-02T10:02:00Z" }];
  assert.deepEqual(groupSignatures(rows), [{ service: "a", logger: "L", signature: "falla id #", total: 6, base: 1, state: "en alza", first: "2026-01-02T10:01:00Z", last: "2026-01-02T10:06:00Z" }]);
});

test("enmascara datos personales sin romper trazas, versiones ni conteos", () => {
  assert.equal(mask("ana.p@example.com doc 45678912 cel +51 987 654 321 tarjeta 4111 1111 1111 1111"), "***@example.com doc ***12 cel ***21 tarjeta ***11");
  assert.equal(mask("/clientes/45678912/saldo?mail=ana%40example.com"), "/clientes/***12/saldo?mail=***%40example.com");
  assert.equal(mask("Bearer abcdefghijkl otp: 123456 ip 190.12.13.14"), "Bearer [token] otp: [otp] ip 190.12.13.x");
  const kept = "2026-01-02 10:00:00.123 11111111-2222-4333-8444-555555555555 0123456789abcdef0123456789abcdef Chrome/120.0.0.0 10.0.0.1 status 200";
  assert.equal(mask(kept), kept);
  assert.equal(maskSecrets("db.password=hunter22\ndb.password=${DB_PASS}\nurl=http://a\ntoken = servicio.crear(a)"), "db.password=[oculto]\ndb.password=${DB_PASS}\nurl=http://a\ntoken = servicio.crear(a)");
  assert.deepEqual(maskRows([{ trace: "12345678901", content: "id 12345678", total: 12345678 }], { trace: "exact", content: "text", total: "number" }), [{ trace: "12345678901", content: "id ***78", total: 12345678 }]);
});

test("muestra horas locales y protege las comas", () => {
  assert.equal(local("2026-01-03T00:35:00Z", "America/Bogota"), "2026-01-02T19:35:00-05:00");
  assert.equal(csv([{ a: 'x, "y"', b: 1.239 }, { a: undefined, b: 2 }], ["a", "b"]), 'a,b\n"x, ""y""",1.24\n,2');
  assert.throws(() => readWindow("2026-01-01T00:00:00", "2026-01-01T01:00:00", "6h"), /zona horaria/);
  assert.throws(() => readWindow("2026-01-01T00:00:00Z", "2026-01-01T07:00:00Z", "6h"), /máximo/);
});

test("cada lenguaje llega del error al archivo y la línea", () => {
  const java = language("java-spring").frames("at org.springframework.A.b(A.java:1)\n\tat com.acme.pagos.Cobro$Paso.cobrar(Cobro.java:42)");
  assert.deepEqual(java, [{ symbol: "com.acme.pagos.Cobro$Paso.cobrar", path: "com/acme/pagos/Cobro.java", line: 42 }]);
  assert.deepEqual(language("java-spring").frames("[ERROR] [hilo] [c.a.p.Cobro:36] falló"), [{ symbol: "c.a.p.Cobro", path: "Cobro.java", line: 36 }]);
  assert.deepEqual(language("node").frames("at cobrar (/app/src/cobro.ts:10:5)\nat x (/app/node_modules/y/z.js:1:1)"), [{ symbol: "cobrar", path: "src/cobro.ts", line: 10 }]);
  assert.deepEqual(language("python").frames('File "/app/pagos/cobro.py", line 7, in cobrar'), [{ symbol: "cobrar", path: "pagos/cobro.py", line: 7 }]);
  assert.deepEqual([language("python").confidence, language("java-spring").confidence], ["baja", "alta"]);
});

test("el módulo de código solo lee y resuelve la versión desplegada", async (t) => {
  const calls: { url: string; method: string }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method! });
    const body = url.includes("codesearch") ? { results: [{ repository: { name: "r" }, path: "/a.ts" }] }
      : url.includes("/changes") || url.includes("/commits") ? { value: [{ id: "abcdef1234", commitId: "abcdef1234", author: { name: "A", displayName: "A", date: window.from }, timestamp: window.from, message: "m", comment: "m" }] }
      : url.includes("/builds/") ? { id: 77, sourceVersion: "abc", sourceBranch: "refs/tags/1", finishTime: window.from }
      : url.includes("recursionLevel") ? { value: [{ path: "/src", isFolder: true }, { path: "/src/a.ts" }] }
      : url.includes("includeContent") ? { content: "hola" } : { value: [{ name: "r" }] };
    return Response.json(body);
  });
  const code = azureDevops({ organization: "acme", tenant: "t", build_id_pattern: "build-(\\d+)" }, async () => ({ stdout: "token-de-prueba\n" }));
  assert.deepEqual(await code.repos("P"), ["r"]);
  assert.equal((await code.version("P", "1.0-build-77")).commit, "abc");
  assert.deepEqual(await code.files("P", "r", "abc"), ["src/a.ts"]);
  assert.equal(await code.read("P", "r", "src/a.ts", "abc"), "hola");
  assert.deepEqual(await code.search("P", "r", "x"), [{ repo: "r", path: "a.ts" }]);
  assert.equal((await code.commits("P", "r", window))[0].commit, "abcdef1234");
  assert.equal((await code.changes("P", "1.0-build-77"))[0].message, "m");
  assert.deepEqual(calls.filter((c) => c.method !== "GET").map((c) => new URL(c.url).pathname), ["/acme/P/_apis/search/codesearchresults"]);
  await assert.rejects(code.version("P", "latest"), /build_id_pattern/);
});

test("ningún prompt nombra una herramienta ni un lenguaje", () => {
  const root = join(import.meta.dirname, "..", "..", "plugins", "ops");
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".md"));
  const tools = /dynatrace|dtctl|\bdql\b|davis|grafana|azure|github|bitbucket|kubectl|gcloud|\bgcp\b|\bgke\b|keycloak|\bjava\b|spring(?!4shell| actualizado)|\bpython\b|\.properties/i;
  assert.ok(files.length > 10);
  for (const file of files) assert.doesNotMatch(readFileSync(join(root, file), "utf8"), tools, file);
});
