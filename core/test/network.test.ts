import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { shift } from "../src/ask.ts";
import { cloudflare, explain, readOnly } from "../src/network/cloudflare.ts";
import catalog from "../src/network/cloudflare.json" with { type: "json" };
import { networkOperations, type NetworkOperation, type NetworkQuery } from "../src/network/port.ts";
import { tokenUrl } from "../src/network/ask.ts";
import { readToken, saveToken, service, vault, type Run } from "../src/secrets.ts";
import { api, type Fake } from "./fake-cloudflare.ts";

const token = "cfut_ficticio-0123456789abcdef";
const now = Date.parse("2026-01-02T18:00:00Z");
const window = { from: "2026-01-02T15:00:00.000Z", to: "2026-01-02T15:30:00.000Z" };
const zones = [{ name: "principal", id: "a".repeat(32), hosts: ["example.com"], services: ["ux-pagos"] }];

function source(fake: Fake = {}, more: { zones?: typeof zones; dir?: string; now?: () => number; spend?: () => void } = {}) {
  const server = api(fake);
  const waits: number[] = [];
  const dir = more.dir ?? mkdtempSync(join(tmpdir(), "red-"));
  const net = cloudflare({ zones: more.zones ?? zones }, { token: () => token, dir, fetch: server.send, wait: async (ms) => waits.push(ms), now: more.now ?? (() => now), spend: more.spend });
  return { ...server, net, dir, waits, run: (operation: NetworkOperation, extra: Partial<NetworkQuery> = {}) => net.run(operation, { ...window, ...extra }) };
}

test("cada consulta del catálogo tiene su operación, su lectura y sus límites", () => {
  assert.deepEqual(Object.keys(catalog.queries).sort(), Object.keys(networkOperations).sort());
  for (const [name, spec] of Object.entries(catalog.queries)) {
    const columns = Object.keys(networkOperations[name as NetworkOperation].columns).filter((c) => !["zone", "base"].includes(c));
    assert.deepEqual(columns.filter((c) => !(c in spec.select) && !(c === "origin")), [], name);
  }
});

test("compara con la línea base en una sola llamada y declara el muestreo", async () => {
  const rows = (_: string, alias: string) => [{ count: alias === "now" ? 900 : 30, avg: { sampleInterval: 10 }, dimensions: { datetimeFiveMinutes: alias === "now" ? "2026-01-02T15:05:00Z" : "2026-01-01T15:05:00Z" } }];
  const { run, data, headers } = source({ rows });
  const { rows: found, gaps, sampled } = await run("traffic", { base: shift(window, 1), host: "api.example.com" });
  assert.deepEqual(found, [{ zone: "principal", time: "2026-01-02T15:05:00Z", total: 900, sample: 10, base: 30 }]);
  assert.equal(data().length, 1);
  assert.match(data()[0], /requestSource: "eyeball", clientRequestHTTPHost: "api\.example\.com"/);
  assert.equal(headers[0].authorization, `Bearer ${token}`);
  assert.equal(sampled, 10);
  assert.match(gaps.map((g) => `${g.why} ${g.detail}`).join(), /muestreo 1 de cada 10/);
});

test("usa la caché en ventanas cerradas y vence pronto en las recientes", async () => {
  let time = now;
  const closed = source({}, { now: () => time });
  await closed.run("outcomes");
  assert.equal((await closed.run("outcomes")).cached, true);
  assert.equal(closed.data().length, 1);
  const recent = { from: new Date(Date.now() - 900_000).toISOString(), to: new Date(Date.now() - 1000).toISOString() };
  const live = source({}, { now: () => time });
  time = Date.now();
  await live.net.run("outcomes", recent);
  time += 120_000;
  await live.net.run("outcomes", recent);
  assert.equal(live.data().length, 2);
});

test("sin el dato agrupado usa una muestra, dice que es por el plan y no inventa un volumen", async () => {
  const event = { datetime: "2026-01-02T15:01:00Z", action: "block", source: "waf", ruleId: "r1", clientIP: "192.0.2.44", clientRequestPath: "/login", userAgent: "bot" };
  const { run } = source({ settings: { firewallEventsAdaptiveGroups: { enabled: false } }, rows: () => [event, event] });
  const { rows, gaps } = await run("events-summary");
  assert.deepEqual(rows, [{ zone: "principal", action: "block", source: "waf", rule: "r1", total: 2 }]);
  assert.deepEqual(gaps.map((g) => [g.why, /muestra de 2/.test(g.alternative!)]), [["plan", true]]);
});

test("distingue plan, permiso, retención, cuota y esquema, sin culpar al plan cuando no se sabe", async () => {
  const why = (status: number, message: string) => explain(status, message).why;
  assert.equal(why(200, "zone 'x' does not have access to the path"), "plan o permiso");
  assert.equal(why(403, "zones [x] are not authorized"), "permiso");
  assert.equal(why(403, "forbidden"), "plan o permiso");
  assert.equal(why(401, "Unauthorized"), "permiso");
  assert.equal(why(400, "cannot request data older than 2678400s"), "retención");
  assert.equal(why(400, "query time range is too large"), "límite de la fuente");
  assert.equal(why(400, "unknown field \"x\""), "cambio de esquema");
  assert.equal(why(429, "rate limiter budget depleted"), "error temporal");
  assert.equal(why(400, "algo nuevo"), "error temporal");
  const { gaps, rows } = await source({ errors: ["zone 'x' does not have access to the path"] }).run("outcomes");
  assert.deepEqual([rows.length, gaps[0].why], [0, "plan o permiso"]);
});

test("reintenta solo las fallas temporales, con espera y con límite", async () => {
  for (const status of [500, 503]) {
    const down = source({ status });
    assert.equal((await down.run("outcomes")).gaps[0].why, "error temporal");
    assert.ok(down.waits.length >= 2 && down.waits.every((ms) => ms >= 500));
  }
  const cut = source({ before: () => { throw new Error(`se cortó con ${token}`); } });
  const { gaps } = await cut.run("outcomes");
  assert.match(gaps[0].detail, /no se pudo conectar[\s\S]*\[token\]/);
  for (const status of [400, 401, 403, 429]) {
    const refused = source({ status, errors: [`rechazado ${token}`] });
    const result = await refused.run("outcomes");
    assert.equal(refused.waits.length, 0, String(status));
    assert.doesNotMatch(JSON.stringify(result), /cfut_/);
  }
});

test("respeta los límites de cada zona y no consulta fuera de ellos", async () => {
  const two = [...zones, { name: "otra", id: "b".repeat(32), hosts: ["example.org"], services: ["ux-otra"] }];
  const old = source({ settings: { httpRequestsAdaptiveGroups: { notOlderThan: 3600 } } });
  assert.match((await old.run("traffic")).gaps[0].detail, /guarda 0 días/);
  assert.equal(old.data().length, 0);
  const short = source({ settings: { httpRequestsAdaptiveGroups: { maxDuration: 600 } } });
  assert.equal((await short.run("traffic")).gaps[0].why, "límite de la fuente");
  const partial = source({ settings: { httpRequestsAdaptiveGroups: { notOlderThan: 20_000 } } });
  const { gaps } = await partial.run("traffic", { base: shift(window, 1) });
  assert.match(gaps[0].what, /línea base/);
  assert.doesNotMatch(partial.data()[0], /base:/);
  const small = source({ settings: { httpRequestsAdaptiveGroups: { maxPageSize: 5 } } });
  await small.run("top", { by: "ip" });
  assert.match(small.data()[0], /limit: 5,/);
  const both = source({}, { zones: two });
  await both.run("traffic");
  await both.run("traffic", { host: "www.example.org" });
  await both.run("outcomes", { services: ["ux-pagos"] });
  assert.equal(both.data().length, 4);
});

test("si un campo ya no existe lo declara, y sin introspección confía solo en lo documentado", async () => {
  const changed = source({ without: ["originResponseStatus", "rayName"] });
  const { gaps } = await changed.run("statuses");
  assert.deepEqual(gaps.map((g) => [g.what, g.why]), [["origin de statuses en principal", "cambio de esquema"]]);
  assert.doesNotMatch(changed.data()[0], /originResponseStatus/);
  assert.equal((await changed.run("ray", { ray: "230b030023ae2822" })).gaps[0].why, "cambio de esquema");
});

test("busca por Ray ID sin el sufijo del centro de datos y enmascara a las personas", async () => {
  const { run, data } = source({ rows: () => [{ datetime: "2026-01-02T15:01:00Z", action: "block", source: "waf", ruleId: "r", clientIP: "198.51.100.23", clientRequestHTTPHost: "example.com", clientRequestPath: "/u/ana@example.com", userAgent: "bot", rayName: "230b030023ae2822" }] });
  const { rows } = await run("ray", { ray: "230b030023ae2822-SJC" });
  assert.match(data()[0], /rayName: "230b030023ae2822"/);
  assert.deepEqual([rows[0].ip, rows[0].route], ["198.51.100.x", "/u/***@example.com"]);
});

test("lo que escribe un atacante no sale de las comillas, y se rechaza toda escritura", async () => {
  const { run, data } = source();
  await run("outcomes", { client: 'x" }) { hack } mutation { a' });
  assert.match(data()[0], /userAgent: "x\\" \}\) \{ hack \} mutation \{ a"/);
  assert.throws(() => readOnly("mutation { borrar }"), /solo se permiten consultas/i);
  assert.throws(() => readOnly("# hola\nsubscription { x }"), /lectura/);
  assert.doesNotThrow(() => readOnly('{ viewer { zones(filter: { zoneTag: "mutation" }) { count } } }'));
});

test("nada de lo que se guarda contiene el token", async () => {
  const { run, dir } = source();
  await run("top", { by: "ip" });
  for (const file of readdirSync(dir)) assert.doesNotMatch(readFileSync(join(dir, file), "utf8"), /cfut_/);
});

test("verifica cada zona y separa token inválido de zona sin acceso", async () => {
  assert.deepEqual(await source().net.verify(), [{ zone: "principal", ok: true, detail: "responde" }]);
  const [bad] = await source({ status: 401 }).net.verify();
  assert.match(`${bad.ok} ${bad.why} ${bad.detail}`, /false permiso El token falta, venció/);
  const [blind] = await source({ status: 403, errors: ["zones [x] are not authorized"] }).net.verify();
  assert.match(blind.detail, /no tiene acceso a esa zona/);
});

function keychain(platform: NodeJS.Platform) {
  const kept = new Map<string, string>();
  const seen: string[] = [];
  const run: Run = (command, args, input = "") => {
    seen.push([command, ...args].join(" "));
    const line = args.join(" ") + input;
    if (/add-generic-password/.test(line)) kept.set("acme", / -w (\S+)/.exec(input)![1]);
    else if (/\$v\.Add/.test(line)) kept.set("acme", input.trim());
    else if (/delete-generic|\$v\.Remove/.test(line)) { if (!kept.delete("acme")) throw new Error("no existe"); }
    else if (!kept.has("acme")) throw new Error("no existe");
    else return `${kept.get("acme")}\n`;
    return "";
  };
  return { store: vault(platform, run)!, seen };
}

test("guarda, reemplaza y borra en el llavero sin mostrar el token en los procesos", () => {
  for (const platform of ["darwin", "win32"] as const) {
    const { store, seen } = keychain(platform);
    assert.equal(store.get("acme"), undefined);
    saveToken("acme", token, store);
    saveToken("acme", `${token}2`, store);
    assert.deepEqual(readToken("acme", {}, () => store), { token: `${token}2`, from: store.name });
    assert.deepEqual([store.remove("acme"), store.remove("acme")], [true, false]);
    assert.doesNotMatch(seen.join("\n"), /cfut_/);
    assert.throws(() => saveToken("acme", 'x" -s otro', store), /caracteres/);
  }
});

test("la variable de entorno manda, y sin llavero no se guarda en texto plano", () => {
  const { store } = keychain("darwin");
  saveToken("acme", token, store);
  assert.match(readToken("acme", { CLOUDFLARE_API_TOKEN: "otro" }, () => store)!.from, /variable/);
  assert.equal(vault("linux"), undefined);
  assert.throws(() => saveToken("acme", token, vault("linux")), /no se guarda en texto plano/);
  assert.throws(() => saveToken("acme", token, { ...store, set: () => { throw new Error(token); } }), (e: Error) => /variable de entorno/.test(e.message) && !e.message.includes("cfut_"));
});

test("el enlace pide solo lectura de analítica", () => {
  const url = new URL(tokenUrl);
  assert.equal(url.host, "dash.cloudflare.com");
  assert.deepEqual(JSON.parse(url.searchParams.get("permissionGroupKeys")!), [{ key: "account_analytics", type: "read" }]);
});

const org = (network = "") => `schema_version: 1\norg: acme\ntimezone: America/Bogota\nlanguage: es\nbudgets: { default_window: 1h, max_window: 6h, scan_limit_gb: 5 }\nmodules:\n${network}`;
const module = `  network:\n    name: cloudflare\n    config:\n      zones: [{ name: principal, id: ${"a".repeat(32)} }]\n`;

function machine(content = org(module), config: object = {}) {
  const home = mkdtempSync(join(tmpdir(), "equipo-"));
  const dir = join(home, "orgs", "acme");
  mkdirSync(join(dir, "teams"), { recursive: true });
  writeFileSync(join(dir, "org.yaml"), content);
  writeFileSync(join(dir, "teams", "pagos.yaml"), "schema_version: 1\nteam: pagos\ndescription: Pagos\nservices: [{ name: ux-pagos }]\nflows: { pago: { description: Pagar, hops: [ux-pagos] } }\n");
  writeFileSync(join(home, "config.json"), JSON.stringify({ org: "acme", team: "pagos", orgs: { acme: dir }, ...config }));
  const { CLOUDFLARE_API_TOKEN, ...env } = process.env;
  const cli = (args: string[], more = {}, input = "") => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", input, env: { ...env, OPS_COPILOT_HOME: home, OPS_COPILOT_KEYCHAIN: "off", ...more } });
  return { home, cli, config: () => JSON.parse(readFileSync(join(home, "config.json"), "utf8")) };
}

test("apagado no consulta, no pide nada y lo dice", () => {
  const { cli } = machine();
  const ask = ["network", "traffic", "--from", window.from, "--to", window.to];
  assert.match(cli(ask).stderr, /apagado[\s\S]*no significa que no hubo ataque/);
  assert.match(cli(["network", "login"], { CLOUDFLARE_API_TOKEN: "" }).stderr, /en tu terminal, nunca en el chat/);
  assert.match(machine(org("  telemetry: { name: dynatrace, config: { environment: x, context: x, error_filter: x } }\n")).cli(["network", "status"]).stderr, /no tiene módulo de red/);
});

test("se activa, se apaga y se repite sin perder las zonas ni lo demás", () => {
  const { cli, config } = machine(org(module), { ready: ["attacks"], diagrams: "manual" });
  assert.match(cli(["network", "on"], { CLOUDFLARE_API_TOKEN: token }).stdout, /activado/);
  assert.match(cli(["network", "off"]).stdout, /revócalo/);
  assert.deepEqual([config().network.acme.enabled, config().ready, config().diagrams], [false, ["attacks"], "manual"]);
  assert.doesNotMatch(JSON.stringify(config()), /cfut_/);
});

test("una organización puede tener solo red, y nunca ninguna de las dos", () => {
  assert.match(machine().cli(["validate", "--use", "network"]).stdout, /organización acme: válido/);
  assert.match(machine().cli(["validate", "--use", "attacks"]).stdout, /aviso Sin modules\.telemetry/);
  assert.match(machine(org("  code: { name: azure-devops, config: { organization: a, tenant: b } }\n")).cli(["validate", "--use", "network"]).stdout, /declara telemetry o network/);
  assert.match(machine(org(module.replace("a".repeat(32), "corto"))).cli(["validate"]).stdout, /zones\.0\.id: formato no válido/);
  const created = machine();
  assert.equal(created.cli(["org", "new", "nueva", "--network", "cloudflare"]).status, 0);
  assert.match(readFileSync(join(created.home, "orgs", "nueva", "org.yaml"), "utf8"), /network:[\s\S]*name: cloudflare[\s\S]*zones:/);
});

test("el agente no puede leer el token con la terminal", () => {
  const { cli } = machine();
  const ask = (command: string) => cli(["hook", "secrets"], {}, JSON.stringify({ tool_input: { command } })).stdout;
  assert.match(ask(`security find-generic-password -s ${service} -w`), /"deny"/);
  assert.match(ask("echo $CLOUDFLARE_API_TOKEN"), /"deny"/);
  assert.equal(ask("security list-keychains"), "");
});
