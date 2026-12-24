import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse, stringify } from "yaml";
import { cloudflare } from "../src/network/cloudflare.ts";
import { clean } from "../src/network/learn.ts";
import type { Exploration } from "../src/network/port.ts";
import { api, type Fake } from "./fake-cloudflare.ts";

const window = { from: "2026-01-02T15:00:00.000Z", to: "2026-01-02T15:30:00.000Z" };
const plan: Exploration = { purpose: "¿Qué centros de datos reciben el ataque?", dataset: "httpRequestsAdaptiveGroups", select: { pais: "dimensions.clientCountryName", total: "count" }, where: { clientRequestPath: "/login" }, limit: 500 };
function source(fake: Fake = {}, spend?: (kind: string) => void) {
  const server = api(fake);
  return { ...server, net: cloudflare({ zones: [{ name: "principal", id: "a".repeat(32) }] }, { token: () => "x", dir: mkdtempSync(join(tmpdir(), "red-")), fetch: server.send, now: () => Date.parse("2026-01-02T18:00:00Z"), spend }) };
}

test("explora con campos comprobados, ventana y límite pequeños", async () => {
  const { net, queries } = source({ rows: () => [{ count: 40, dimensions: { clientCountryName: "PE" } }] });
  assert.deepEqual((await net.explore(plan, window)).rows, [{ zone: "principal", pais: "PE", total: 40 }]);
  assert.match(queries.at(-1)!, /limit: 100, filter: \{ datetime_geq[^}]*clientRequestPath: "\/login" \}/);
  await assert.rejects(net.explore({ ...plan, select: { x: "dimensions.inventado" } }, window), /no ofrece: dimensions\.inventado\. Tiene: count/);
  await assert.rejects(net.explore({ ...plan, where: { otro: "1" } }, window), /filtro otro/);
  await assert.rejects(net.explore({ ...plan, dataset: "mutation" }, window), /no ofrece 'mutation'/);
  await assert.rejects(net.explore(plan, { from: "2026-01-02T10:00:00Z", to: window.to }), /hasta 1 hora/);
  assert.ok(queries.every((q) => !/^\s*mutation/.test(q)));
});

test("busca en el esquema solo lo pedido y dice si el plan no lo incluye", async () => {
  const { net } = source({ settings: { httpRequestsAdaptiveGroups: { enabled: false } } });
  const found = await net.schema("country");
  assert.match(found, /httpRequestsAdaptiveGroups: dimensions\.clientCountryName/);
  assert.doesNotMatch(found, /userAgent/);
  assert.match(await net.schema("nada-parecido"), /Nada contiene/);
  assert.equal((await net.explore(plan, window)).gaps[0].why, "plan");
});

test("no guarda datos de nadie en lo aprendido", () => {
  for (const text of ["viene de 192.0.2.7", "ataque a tienda-real.com", "cuenta ana@example.com", `zona ${"a".repeat(32)}`, "desde 198.51.100.x", "Bearer abcdefghijklmnop"]) assert.throws(() => clean(text, "El propósito"), /sin datos de nadie/, text);
  assert.equal(clean(" Países que más piden una ruta ", "x"), "Países que más piden una ruta");
});

const candidate = { id: "paises-por-ruta", purpose: "Qué países piden una ruta", dataset: "httpRequestsAdaptiveGroups", select: { pais: "dimensions.clientCountryName", total: "count" }, filters: ["clientRequestPath"], rows: 4, worked: true };

function machine(status: string, own: object[] = [candidate], approvers = "") {
  const home = mkdtempSync(join(tmpdir(), "aprende-"));
  const org = join(home, "orgs", "acme");
  for (const id of ["caso-1", "caso-2"]) {
    mkdirSync(join(org, "cases", id), { recursive: true });
    writeFileSync(join(org, "cases", id, "case.yaml"), `id: ${id}\nteam: pagos\nstatus: ${status}\n`);
    writeFileSync(join(org, "cases", id, "consultas.yaml"), stringify(own));
  }
  mkdirSync(join(org, "teams"), { recursive: true });
  writeFileSync(join(org, "teams", "pagos.yaml"), `team: pagos\n${approvers}`);
  writeFileSync(join(org, "org.yaml"), "org: acme\ntimezone: America/Bogota\n");
  writeFileSync(join(home, "config.json"), JSON.stringify({ org: "acme", orgs: { acme: org } }));
  const cli = (...args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), "network", ...args], { encoding: "utf8", env: { ...process.env, OPS_COPILOT_HOME: home, OPS_COPILOT_KEYCHAIN: "off" } });
  return { org, cli, file: join(org, "network", "paises-por-ruta.yaml") };
}
const teach = ["--query", "paises-por-ruta", "--interpretation", "Un país nuevo con mucho volumen apunta al origen del ataque"];

test("solo aprende de un caso revisado, con quien puede aprobar y con una consulta que funcionó", () => {
  const waiting = machine("propuesto");
  assert.match(waiting.cli("learn", "caso-1", ...teach).stderr, /está 'propuesto'\. Primero una persona/);
  assert.equal(existsSync(waiting.file), false);
  assert.match(machine("rechazado").cli("learn", "caso-1", ...teach).stderr, /rechazado/);
  assert.match(machine("aprobado", [candidate], "approvers: [otra@example.com]\n").cli("learn", "caso-1", ...teach).stderr, /approvers/);
  assert.match(machine("aprobado", [{ ...candidate, worked: false, note: "sin filas" }]).cli("learn", "caso-1", ...teach).stderr, /no funcionó: sin filas/);
  assert.match(machine("aprobado").cli("learn", "caso-1", "--query", "paises-por-ruta").stderr, /--interpretation/);
});

test("guarda una consulta sin valores, une las repetidas y permite retirarla", () => {
  const { cli, file } = machine("aprobado");
  assert.match(cli("learn", "caso-1", ...teach).stdout, /Consulta aprendida: paises-por-ruta/);
  const saved = parse(readFileSync(file, "utf8"));
  assert.deepEqual([saved.filters, saved.cases], [["clientRequestPath"], ["caso-1"]]);
  assert.match(cli("learn", "caso-2", ...teach).stdout, /Ya existía una igual/);
  assert.deepEqual(parse(readFileSync(file, "utf8")).cases, ["caso-1", "caso-2"]);
  assert.match(cli("learned").stdout, /paises-por-ruta: Qué países piden una ruta Cómo leerla: Un país nuevo/);
  assert.match(cli("forget", "paises-por-ruta").stdout, /retirada/);
  assert.equal(existsSync(file), false);
  assert.match(machine("aprobado", [{ ...candidate, purpose: "ataque desde 192.0.2.7" }]).cli("learn", "caso-1", ...teach).stderr, /trae una IP/);
});

test("lo que escribe un atacante no se vuelve una consulta ni una instrucción", () => {
  const hostile = { ...candidate, select: { pais: "dimensions.x } } } mutation { borrar" } };
  assert.match(machine("aprobado", [hostile]).cli("learn", "caso-1", ...teach).stderr, /no cumple el formato/);
});
