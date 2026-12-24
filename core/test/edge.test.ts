import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { edge, judge, rise, strongest, type Services } from "../src/network/edge.ts";
import { NetworkError, type Network, type NetworkQuery } from "../src/network/port.ts";
import { verdict } from "../src/scan.ts";
import type { Row } from "../src/telemetry/port.ts";
import type { AttackSignal } from "../src/triage.ts";
import { fictitious, span } from "./fictitious.ts";

const calm: Services = { attacks: [], zones: [], measured: true };
const attack = { service: "ux-cuentas", endpoint: "buscar", total: 60_000 } as AttackSignal;
const did = (passed: number, blocked: number, passedBase = 4000, blockedBase = 10): Row[] => [{ zone: "principal", action: "", total: passed, base: passedBase }, { zone: "principal", action: "managed_challenge", total: blocked, base: blockedBase }];
const state = (outcomes: Row[], services: Partial<Services> = {}) => { const { state, confidence } = judge([], outcomes, { ...calm, ...services }); return `${state}, ${confidence}`; };

test("distingue ataque contenido, ataque que llegó, tráfico por fuera y falla interna", () => {
  assert.equal(state(did(4100, 80_000)), "contenido en el borde, alta");
  assert.equal(state(did(70_000, 2000), { attacks: [attack] }), "llegó al origen, alta");
  assert.equal(state(did(70_000, 2000), { onset: "2026-01-15T15:30:00Z" }), "llegó al origen, media");
  assert.equal(state(did(4100, 12), { attacks: [attack], zones: ["principal"] }), "sin señal en el borde, media");
  assert.equal(state(did(4100, 12), { attacks: [attack] }), "sin señal en el borde, baja");
  assert.equal(state(did(4100, 12), { onset: "2026-01-15T15:30:00Z" }), "borde normal, media");
  assert.equal(state(did(3600, 500)), "posible falso positivo, media");
});

test("sin datos del borde nunca dice que no hubo ataque", () => {
  const nothing = judge([], [], calm);
  assert.deepEqual([nothing.state, nothing.confidence], ["sin medir", "baja"]);
  assert.match(nothing.reason, /No prueba que no hubo ataque/);
  assert.equal(state(did(4100, 80_000), { measured: false }), "contenido en el borde, media");
});

test("una zona atacada no se diluye entre las demás", () => {
  const quiet = did(900_000, 100, 900_000, 100).map((r) => ({ ...r, zone: "otra" }));
  assert.deepEqual([strongest([], [...quiet, ...did(4100, 80_000)], calm).zone, strongest([], [...quiet, ...did(4100, 80_000)], calm).state], ["principal", "contenido en el borde"]);
  assert.equal(strongest([], [...quiet, ...did(4100, 80_000)], { ...calm, attacks: [attack], zones: ["otra"] }).state, "sin señal en el borde");
});

const window = { from: span.from, to: span.to };
function net(answers: Record<string, Row[]>, fail?: string): Network & { asked: [string, NetworkQuery][] } {
  const asked: [string, NetworkQuery][] = [];
  return {
    name: "x", asked, capabilities: async () => ({ rows: [], gaps: [] }), verify: async () => [], explore: async () => { throw new Error(); }, schema: async () => "",
    async run(operation, query) {
      asked.push([operation, query]);
      if (fail) throw new NetworkError("error temporal", fail);
      return { rows: answers[operation] ?? [], gaps: [], sampled: 0, cached: false };
    },
  };
}
const surge = [0, 5, 10].map((m, i) => ({ zone: "principal", time: new Date(Date.parse(span.from) + m * 60_000).toISOString(), total: i ? 30_000 : 400, base: 400 }));

test("un caso claro se queda en el primer nivel y uno con señal baja al detalle", async () => {
  const normal = net({ traffic: [surge[0]], outcomes: did(4100, 12) });
  await edge(normal, window, window, Promise.resolve(calm));
  assert.deepEqual(normal.asked.map(([o]) => o), ["traffic", "outcomes", "statuses"]);
  const hot = net({ traffic: surge, outcomes: did(70_000, 2000) });
  await edge(hot, window, window, Promise.resolve({ ...calm, attacks: [attack], route: "/cuentas/buscar" }));
  assert.ok(hot.asked.length > 3);
  assert.ok(hot.asked.slice(4).every(([, q]) => q.zone === "principal" && q.route === "/cuentas/buscar"));
});

test("cruza por Ray ID si los logs lo traen, y si no baja a una correlación y dice qué registrar", async () => {
  const answers = { traffic: surge, outcomes: did(70_000, 2000), events: [{ ray: "230b030023ae2822", action: "log" }, { ray: "bloqueado", action: "block" }], top: [{ value: "Cliente-Ficticio/1.0", total: 60_000, base: 0 }] };
  const looked: string[] = [];
  const seen = (has: boolean): Services => ({ ...calm, attacks: [attack], route: "/x", client: "Cliente-Ficticio/1.0", find: async (ray) => (looked.push(ray), has) });
  assert.equal((await edge(net(answers), window, window, Promise.resolve(seen(true)))).link, "por Ray ID: directa");
  assert.deepEqual(looked, ["230b030023ae2822"]);
  const indirect = await edge(net(answers), window, window, Promise.resolve(seen(false)));
  assert.match(indirect.link, /correlación indirecta/);
  assert.match(indirect.gaps[0].detail, /Recomienda registrar cf-ray/);
});

test("una sola línea de tiempo separa hechos, hipótesis y contradicciones", async () => {
  const kinds = async (onset: string) => (await edge(net({ traffic: surge, outcomes: did(70_000, 2000) }), window, window, Promise.resolve({ ...calm, onset }))).events.map((e) => `${e.source} ${e.kind}`);
  assert.equal(rise(surge), surge[1].time);
  assert.deepEqual(await kinds("2026-01-15T15:40:00.000Z"), ["borde hecho", "servicios hecho", "servicios hipótesis"]);
  assert.deepEqual(await kinds("2026-01-15T15:21:00.000Z"), ["servicios hecho", "servicios contradicción", "borde hecho"]);
});

test("si la fuente falla, el diagnóstico sigue y lo informa", async () => {
  const down = await edge(net({}, "no responde"), window, window, Promise.resolve(calm));
  assert.deepEqual([down.state, down.gaps.length, down.gaps[0].why], ["sin medir", 3, "error temporal"]);
  assert.match(verdict([], [], "contenido en el borde"), /^ATAQUE, contenido/);
  assert.match(verdict([], [], "sin medir"), /^SIN SEÑALES/);
});

function replay(name: string, change?: (home: string, operations: string) => void) {
  const home = mkdtempSync(join(tmpdir(), "borde-"));
  fictitious(home);
  change?.(home, join(home, "orgs", "ficticia", "cases", name, "operations"));
  const run = (args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args, "--from", span.from, "--to", span.to], { encoding: "utf8", env: { ...process.env, OPS_COPILOT_HOME: home, OPS_COPILOT_CASE: name, OPS_COPILOT_KEYCHAIN: "off" } });
  return { home, run };
}
const withoutNetwork = (_: string, operations: string) => {
  for (const f of readdirSync(operations).filter((f) => f.startsWith("network-"))) rmSync(join(operations, f));
  for (const operation of ["network", "network-spikes"]) writeFileSync(join(operations, `${operation}-servicios.json`), JSON.stringify({ operation, key: {}, window: span, result: { rows: [], scanned_gb: 0, incomplete: false } }));
};

test("la evidencia y la revisión incluyen el borde, y sin red salen como antes", () => {
  const contained = replay("ataque-contenido").run(["evidence", "--flow", "consulta"]).stdout;
  assert.match(contained, /incidente medido: sí, en el borde\. No llegó a los servicios[\s\S]*estado: contenido en el borde \(confianza alta\)/);
  assert.match(replay("ataque-contenido").run(["scan"]).stdout, /resultado: ATAQUE, contenido en el borde/);
  assert.match(replay("busqueda-masiva").run(["evidence", "--flow", "consulta"]).stdout, /estado: llegó al origen[\s\S]*cruce con los servicios: [\s\S]*línea de tiempo/);
  const off = replay("ataque-contenido", withoutNetwork).run(["evidence", "--flow", "consulta"]).stdout;
  assert.match(off, /incidente medido: no\. Ningún servicio/);
  assert.doesNotMatch(off, /## borde|en el borde|^red\b/m);
  assert.match(replay("busqueda-masiva", withoutNetwork).run(["evidence", "--flow", "consulta"]).stdout, /red: el borde no se consultó[\s\S]*No prueba nada/);
});

test("un equipo con solo red ve el borde y declara que no midió los servicios", () => {
  const { home, run } = replay("ataque-contenido", (home, operations) => {
    for (const f of readdirSync(operations).filter((f) => !f.startsWith("network-"))) rmSync(join(operations, f));
    const file = join(home, "config.json");
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), ready: ["network"] }));
  });
  assert.ok(home);
  const { stdout } = run(["evidence", "--flow", "consulta"]);
  assert.match(stdout, /en el borde[\s\S]*contenido en el borde \(confianza media\)[\s\S]*El impacto en los servicios no se midió/);
});
