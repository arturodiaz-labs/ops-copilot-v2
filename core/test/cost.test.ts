import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { claudeCode } from "../src/cost/claude-code.ts";
import { charge, type Prices } from "../src/cost/prices.ts";
import { compute, line } from "../src/cost/report.ts";
import { template } from "../src/template.ts";
import { pricesSchema } from "../src/schema.ts";

const at = (minute: number) => `2026-01-02T15:${String(minute).padStart(2, "0")}:00.000Z`;
const human = (minute: number, content: unknown = "diagnostica") => ({ type: "user", timestamp: at(minute), message: { content } });
const usage = { input_tokens: 10, output_tokens: 100, cache_read_input_tokens: 1000, cache_creation_input_tokens: 200, cache_creation: { ephemeral_1h_input_tokens: 200, ephemeral_5m_input_tokens: 0 }, output_tokens_details: { thinking_tokens: 40 } };
const answer = (minute: number, id: string, model = "modelo-a", text = "listo") => ({ type: "assistant", timestamp: at(minute), message: { id, model, usage, content: [{ type: "text", text }] } });
const prices: Prices = { version: "t1", currency: "USD", billing: "consumo", models: [{ model: "modelo-a", provider: "p", input: 1000, output: 1000, cache_read: 1000, cache_write_1h: 1000 }] };

function transcript(main: object[], agents: Record<string, object[]> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "registro-"));
  const file = join(dir, "s1.jsonl");
  writeFileSync(file, `${main.map((l) => JSON.stringify(l)).join("\n")}\n{"cortada":`);
  mkdirSync(join(dir, "s1", "subagents"), { recursive: true });
  for (const [name, lines] of Object.entries(agents)) {
    writeFileSync(join(dir, "s1", "subagents", `agent-${name}.jsonl`), lines.map((l) => JSON.stringify(l)).join("\n"));
    writeFileSync(join(dir, "s1", "subagents", `agent-${name}.meta.json`), JSON.stringify({ agentType: `ops:${name}` }));
  }
  return file;
}

test("cuenta cada mensaje una vez, con sus agentes, y solo lo de esa petición", () => {
  const file = transcript(
    [human(0, "antes"), answer(1, "m0"), human(5), answer(6, "m1"), answer(6, "m1"), answer(6, "m1"), human(7, [{ type: "tool_result" }]), { ...human(8, "<task-notification>fin"), origin: { kind: "task-notification" } }, answer(9, "m2"), answer(9, "x", "<synthetic>"), human(20, "otra cosa"), answer(21, "m3")],
    { "solution-proposer": [human(7), answer(8, "a1"), answer(8, "a1")], "logs-investigator": [human(21), answer(22, "a2")] },
  );
  const reading = claudeCode.read(file, Date.parse(at(6)))!;
  assert.deepEqual(reading.uses.map((u) => `${u.agent} ${u.id}`), ["principal m1", "principal m2", "solution-proposer a1"]);
  assert.equal(reading.open, false);
  const cost = compute(reading, [], prices);
  assert.deepEqual([cost.tokens.input, cost.tokens.output, cost.tokens.reasoning, cost.tokens.cache_read, cost.tokens.cache_write_1h], [30, 300, 120, 3000, 600]);
  assert.deepEqual([cost.money.amount, cost.seconds, cost.context_max_tokens], [3.93, 240, 1210]);
  assert.equal(claudeCode.read(join(file, "no-existe"), 0), undefined);
});

test("sin precio dice que no está disponible, nunca cero", () => {
  const reading = claudeCode.read(transcript([human(0), answer(1, "m1"), answer(2, "m2", "modelo-b")]), Date.parse(at(1)))!;
  const cost = compute(reading, [], prices);
  assert.deepEqual([cost.money.amount, cost.money.status, cost.money.without_price], [null, "no disponible", ["modelo-b"]]);
  assert.match(line({ ...cost, complete: false }), /no disponible \(falta el precio de modelo-b\)[\s\S]*Consultas: sin registro[\s\S]*Falta el último mensaje/);
  assert.equal(compute(reading, [], undefined).money.amount, null);
});

test("el precio es del modelo exacto, con su tramo, y no se supone uno parecido", () => {
  const use = { ...claudeCode.read(transcript([human(0), answer(1, "m1")]), Date.parse(at(1)))!.uses[0] };
  const amount = (...args: Parameters<typeof charge>) => Number(charge(...args)?.toFixed(4));
  assert.equal(amount({ ...use, model: "modelo-a-20260102" }, prices), 1.31);
  assert.equal(charge({ ...use, model: "modelo-a-2" }, prices), undefined);
  assert.equal(charge(use, { ...prices, models: [{ ...prices.models[0], cache_read: undefined }] }), undefined);
  const tiers = { ...prices, models: [prices.models[0], { ...prices.models[0], input: 0, output: 0, cache_read: 0, cache_write_1h: 0, up_to_prompt_tokens: 5000 }] };
  assert.deepEqual([amount(use, tiers), amount({ ...use, cache_read: 9000 }, tiers)], [0, 9.31]);
});

test("separa las fuentes, usa GiB y aclara si es una suscripción", () => {
  const reading = claudeCode.read(transcript([human(0), answer(1, "m1")]), Date.parse(at(1)))!;
  const calls = [{ at: 0, source: "telemetría", operation: "health", ms: 1500, bytes: 2 ** 31 }, { at: 0, source: "telemetría", operation: "health", ms: 0, bytes: 0, cached: true }, { at: 0, source: "código", operation: "read", ms: 500, failed: true }];
  const cost = compute(reading, calls, { ...prices, billing: "suscripcion", telemetry: { per_gib: 0.5 } });
  assert.deepEqual(cost.sources.map((s) => [s.source, s.queries, s.cached, s.failed, s.gib, s.amount]), [["telemetría", 2, 1, 0, 2, 1], ["código", 1, 0, 1, null, null]]);
  assert.match(line({ ...cost, complete: true }), /equivalente estimado, no es un cobro[\s\S]*telemetría 2 \(1 de caché\), 2 GiB, USD 1\.00; código 1/);
});

function machine() {
  const home = mkdtempSync(join(tmpdir(), "costo-"));
  const org = join(home, "orgs", "acme");
  mkdirSync(join(org, "cases", "c1"), { recursive: true });
  writeFileSync(join(org, "org.yaml"), "schema_version: 1\norg: acme\ntimezone: America/Bogota\n");
  writeFileSync(join(home, "config.json"), JSON.stringify({ org: "acme", orgs: { acme: org } }));
  writeFileSync(join(org, "cases", "c1", "case.yaml"), "id: c1\nstatus: aprobado\ntype: bug\nevidence: e1\nconfidence: media\n");
  writeFileSync(join(org, "cases", "c1", "diagnostico.md"), "# Diagnóstico\n");
  mkdirSync(join(home, "evidence", "e1"), { recursive: true });
  writeFileSync(join(home, "evidence", "e1", "meta.json"), JSON.stringify({ session: "s1", at: Date.parse(at(1)), org: "acme", team: "pagos", flow: "pago", kind: "diagnóstico", fingerprint: [] }));
  const cli = (args: string[], input = "") => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", input, env: { ...process.env, OPS_COPILOT_HOME: home } });
  const stop = (file: string, more = {}) => cli(["hook", "stop"], JSON.stringify({ session_id: "s1", transcript_path: file, ...more }));
  return { home, org, cli, stop };
}

test("al terminar muestra el costo, lo guarda en el caso y resume el historial", () => {
  const { org, cli, stop } = machine();
  writeFileSync(join(org, "prices.yaml"), "schema_version: 1\nversion: t1\ncurrency: USD\nbilling: consumo\nmodels:\n  - { model: modelo-a, provider: p, input: 1000, output: 1000, cache_read: 1000, cache_write_1h: 1000, source: s, since: s }\n");
  const file = transcript([human(0), answer(1, "m1")]);
  assert.match(JSON.parse(stop(file, { last_assistant_message: "otro texto", context_window: { context_window_size: 12100 } }).stdout).systemMessage, /USD 1\.31 \(estimado\)[\s\S]*\(10 %\)[\s\S]*Falta el último mensaje/);
  assert.doesNotMatch(JSON.parse(stop(file, { last_assistant_message: "listo" }).stdout).systemMessage, /Falta el último/);
  assert.equal(stop(file, { background_tasks: [{ status: "running" }] }).stdout, "");
  const saved = parse(readFileSync(join(org, "cases", "c1", "case.yaml"), "utf8"));
  assert.deepEqual([saved.cost.amount, saved.cost.prices, saved.status], [1.31, "t1", "aprobado"]);
  assert.equal(readFileSync(join(org, "cases", "c1", "diagnostico.md"), "utf8").match(/## Costo/g)!.length, 1);
  assert.match(cli(["cost", "summary"]).stdout, /tipo,diagnosticos,aprobados,moneda,total[\s\S]*bug,1,1,USD,1\.31/);
  assert.match(cli(["cost", "summary", "--by", "mes"]).stdout, /2026-01,1/);
  assert.match(cli(["cost", "show", "c1"]).stdout, /Costo del modelo: USD 1\.31/);
  assert.match(cli(["cost", "summary", "--by", "color"]).stderr, /tipo, equipo, modelo/);
});

test("una medición que falla no interrumpe nada, y otra sesión no se cuenta", () => {
  const { cli, stop } = machine();
  assert.deepEqual([stop("/no/existe.jsonl").status, stop("/no/existe.jsonl").stdout], [0, ""]);
  assert.equal(cli(["hook", "stop"], "esto no es json").status, 0);
  assert.equal(cli(["hook", "stop"], JSON.stringify({ session_id: "otra", transcript_path: transcript([human(0), answer(1, "m1")]) })).stdout, "");
});

test("con una tabla de precios rota avisa y no afecta al diagnóstico", () => {
  const { org, stop } = machine();
  writeFileSync(join(org, "prices.yaml"), "version: 1\n");
  assert.match(JSON.parse(stop(transcript([human(0), answer(1, "m1")])).stdout).systemMessage, /No se pudo medir el costo/);
});

test("la plantilla de precios no trae ninguno, y no se sobrescribe", () => {
  const { cli } = machine();
  assert.match(cli(["cost", "prices"]).stdout, /no hay tabla de precios/);
  assert.match(cli(["cost", "prices", "new"]).stdout, /prices\.yaml/);
  assert.match(cli(["cost", "prices", "new"]).stderr, /Ya existe/);
  assert.doesNotMatch(template(pricesSchema, {}), /^\s+-? ?(input|output): \d/m);
});
