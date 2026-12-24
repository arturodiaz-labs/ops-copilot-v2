import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { claudeCode } from "../src/cost/claude-code.ts";
import { compute, line } from "../src/cost/report.ts";

const at = (minute: number) => `2026-01-02T15:${String(minute).padStart(2, "0")}:00.000Z`;
const human = (minute: number, content: unknown = "diagnostica") => ({ type: "user", timestamp: at(minute), message: { content } });
const usage = { input_tokens: 10, output_tokens: 100, cache_read_input_tokens: 1000, cache_creation_input_tokens: 200, cache_creation: { ephemeral_1h_input_tokens: 200, ephemeral_5m_input_tokens: 0 }, output_tokens_details: { thinking_tokens: 40 } };
const answer = (minute: number, id: string, model = "modelo-a", text = "listo") => ({ type: "assistant", timestamp: at(minute), message: { id, model, usage, content: [{ type: "text", text }] } });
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
  const cost = compute(reading, []);
  assert.deepEqual([cost.tokens.input, cost.tokens.output, cost.tokens.reasoning, cost.tokens.cache_read, cost.tokens.cache_write_1h], [30, 300, 120, 3000, 600]);
  assert.deepEqual([cost.seconds, cost.context_max_tokens], [240, 1210]);
  assert.equal(claudeCode.read(join(file, "no-existe"), 0), undefined);
});

test("separa los tokens por modelo y agente, y dice cuando no hay datos", () => {
  const reading = claudeCode.read(transcript([human(0), answer(1, "m1"), answer(2, "m2", "modelo-b"), answer(3, "m3", "modelo-b")]), Date.parse(at(1)))!;
  const cost = compute(reading, []);
  assert.deepEqual(cost.models.map((m) => [m.name, m.input, m.output, m.cache_read, m.cache_write_1h]), [["modelo-b", 20, 200, 2000, 400], ["modelo-a", 10, 100, 1000, 200]]);
  assert.match(line({ ...cost, complete: false }), /^Tokens: 30 entrada, 300 salida, 3000 leídos de caché, 600 escritos en caché[\s\S]*Consultas: sin registro[\s\S]*Mayor consumo: principal \(100 %\)[\s\S]*Falta el último mensaje/);
  assert.match(line({ ...compute({ ...reading, uses: [] }, []), complete: true }), /^Tokens: no disponible/);
});

test("separa las fuentes y usa GiB", () => {
  const reading = claudeCode.read(transcript([human(0), answer(1, "m1")]), Date.parse(at(1)))!;
  const calls = [{ at: 0, source: "telemetría", operation: "health", ms: 1500, bytes: 2 ** 31 }, { at: 0, source: "telemetría", operation: "health", ms: 0, bytes: 0, cached: true }, { at: 0, source: "código", operation: "read", ms: 500, failed: true }];
  const cost = compute(reading, calls);
  assert.deepEqual(cost.sources.map((s) => [s.source, s.queries, s.cached, s.failed, s.gib]), [["telemetría", 2, 1, 0, 2], ["código", 1, 0, 1, null]]);
  assert.match(line({ ...cost, complete: true }), /telemetría 2 \(1 de caché\), 2 GiB; código 1/);
});

function machine() {
  const home = mkdtempSync(join(tmpdir(), "costo-"));
  const org = join(home, "orgs", "acme");
  mkdirSync(join(org, "cases", "c1"), { recursive: true });
  writeFileSync(join(org, "org.yaml"), "schema_version: 1\norg: acme\ntimezone: America/Bogota\n");
  writeFileSync(join(home, "config.json"), JSON.stringify({ org: "acme", orgs: { acme: org } }));
  writeFileSync(join(org, "cases", "c1", "case.yaml"), "id: c1\nstatus: aprobado\ntype: bug\nevidence: e1\nconfidence: media\n");
  writeFileSync(join(org, "cases", "c1", "diagnostico.md"), "# Diagnóstico\n\n## Costo\n\nviejo\n");
  mkdirSync(join(home, "evidence", "e1"), { recursive: true });
  writeFileSync(join(home, "evidence", "e1", "meta.json"), JSON.stringify({ session: "s1", at: Date.parse(at(1)), org: "acme", team: "pagos", flow: "pago", kind: "diagnóstico", fingerprint: [] }));
  const cli = (args: string[], input = "", env = {}) => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", input, env: { ...process.env, OPS_COPILOT_HOME: home, ...env } });
  const stop = (file: string, more = {}) => cli(["hook", "stop"], JSON.stringify({ session_id: "s1", transcript_path: file, ...more }));
  return { home, org, cli, stop };
}

test("al terminar muestra el consumo, lo guarda en el caso y resume el historial", () => {
  const { org, cli, stop } = machine();
  const file = transcript([human(0), answer(1, "m1")]);
  assert.match(JSON.parse(stop(file, { last_assistant_message: "otro texto", context_window: { context_window_size: 12100 } }).stdout).systemMessage, /^Tokens: 10 entrada, 100 salida[\s\S]*\(10 %\)[\s\S]*Falta el último mensaje/);
  assert.doesNotMatch(JSON.parse(stop(file, { last_assistant_message: "listo" }).stdout).systemMessage, /Falta el último/);
  assert.equal(stop(file, { background_tasks: [{ status: "running" }] }).stdout, "");
  const saved = parse(readFileSync(join(org, "cases", "c1", "case.yaml"), "utf8"));
  assert.deepEqual([saved.cost.tokens.output, saved.cost.models[0].name, saved.cost.amount, saved.status], [100, "modelo-a", undefined, "aprobado"]);
  assert.equal(readFileSync(join(org, "cases", "c1", "diagnostico.md"), "utf8").match(/## (Costo|Consumo)/g)!.length, 1);
  assert.match(cli(["cost", "summary"]).stdout, /tipo,diagnosticos,aprobados,entrada,salida,cache_leida,cache_escrita_5m,cache_escrita_1h[\s\S]*bug,1,1,10,100,1000,0,200/);
  assert.match(cli(["cost", "summary", "--by", "mes"]).stdout, /2026-01,1/);
  assert.match(cli(["cost", "show", "c1"]).stdout, /Tokens: 10 entrada/);
  assert.match(cli(["cost", "summary", "--by", "modelo"]).stdout, /modelo-a,1,1,10,100/);
  assert.match(cli(["cost", "summary", "--by", "color"]).stderr, /tipo, equipo, modelo/);
});

test("en Codex suma las llamadas de la petición y las de sus agentes, sin contar la caché dos veces", () => {
  const { home, org, cli } = machine();
  const codex = (args: string[], event: object) => cli(args, JSON.stringify({ session_id: "s1", ...event }), { PLUGIN_ROOT: "x" });
  const token_usage = { input_tokens: 1000, cached_input_tokens: 600, cache_write_input_tokens: 0, output_tokens: 50, reasoning_output_tokens: 7 };
  const request = (turn_id: string, more = {}) => codex(["hook", "request"], { turn_id, model: "modelo-a", token_usage, ...more });
  request("t0");
  request("t1");
  const evidence = join(home, "evidence", "e1", "meta.json");
  writeFileSync(evidence, JSON.stringify({ ...JSON.parse(readFileSync(evidence, "utf8")), at: Date.now() }));
  request("t2", { agent_id: "a1", agent_type: "ops-logs-investigator" });
  request("t1", { token_usage: null });
  assert.equal(request("t1").stdout, "");
  const shown = JSON.parse(codex(["hook", "stop"], { transcript_path: null, last_assistant_message: "listo" }).stdout).systemMessage;
  assert.match(shown, /^Tokens: 1200 entrada, 150 salida, 1800 leídos de caché/);
  assert.doesNotMatch(shown, /Falta el último/);
  const { cost } = parse(readFileSync(join(org, "cases", "c1", "case.yaml"), "utf8"));
  assert.deepEqual([cost.environment, cost.tokens.input, cost.tokens.reasoning], ["codex", 1200, 21]);
  assert.match(cli(["cost", "show", "c1"]).stdout, /name: logs-investigator/);
});

test("una medición que falla no interrumpe nada, y otra sesión no se cuenta", () => {
  const { cli, stop } = machine();
  assert.deepEqual([stop("/no/existe.jsonl").status, stop("/no/existe.jsonl").stdout], [0, ""]);
  assert.equal(cli(["hook", "stop"], "esto no es json").status, 0);
  assert.equal(cli(["hook", "stop"], JSON.stringify({ session_id: "otra", transcript_path: transcript([human(0), answer(1, "m1")]) })).stdout, "");
});

test("si no se puede guardar el consumo, avisa y no afecta al diagnóstico", () => {
  const { home, stop } = machine();
  writeFileSync(join(home, "history"), "");
  assert.match(JSON.parse(stop(transcript([human(0), answer(1, "m1")])).stdout).systemMessage, /No se pudo medir el consumo/);
});
