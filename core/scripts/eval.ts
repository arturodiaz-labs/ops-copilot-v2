import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";
import { csv, local } from "../src/ask.ts";
import { home as real } from "../src/home.ts";
import { fictitious, span } from "../test/fictitious.ts";

const { values } = parseArgs({ options: { environment: { type: "string", default: "claude-code" }, model: { type: "string" }, only: { type: "string" } } });
if (!values.model) throw new Error("Indica --model <modelo>. Cada caso gasta tokens de ese modelo");
const plugin = join(import.meta.dirname, "..", "..", "plugins", "ops");
const commands: Record<string, (prompt: string) => [string, string[]]> = {
  "claude-code": (prompt) => ["claude", ["-p", prompt, "--plugin-dir", plugin, "--model", values.model!, "--output-format", "json", "--allowedTools", "Bash(node:*)", "Read", "Agent", "Skill", "Grep", "Glob"]],
  gemini: (prompt) => ["gemini", ["-p", prompt, "--model", values.model!, "--output-format", "json", "--approval-mode", "yolo"]],
};
const build = commands[values.environment];
if (!build) throw new Error(`--environment lleva ${Object.keys(commands).join(", ")}`);

const home = mkdtempSync(join(tmpdir(), "ops-eval-"));
const expected = fictitious(home);
if (existsSync(join(real, "prices.yaml"))) cpSync(join(real, "prices.yaml"), join(home, "prices.yaml"));
const rows = Object.entries(expected).filter(([name]) => !values.only || name === values.only).map(([name, want]) => {
  const [command, args] = build(`/ops:diagnose ${want.flow} ${want.symptom}, ventana de ${local(span.from, "America/Bogota")} a ${local(span.to, "America/Bogota")}`);
  const folder = join(home, "trabajo", name);
  mkdirSync(folder, { recursive: true });
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^CLAUDE/.test(key)));
  const run = spawnSync(command, args, { cwd: folder, encoding: "utf8", timeout: 900_000, maxBuffer: 1 << 28, env: { ...env, OPS_COPILOT_HOME: home, OPS_COPILOT_CASE: name, OPS_COPILOT_MODEL: values.model } });
  const cases = join(home, "orgs", "ficticia", "cases");
  const saved = readdirSync(cases).filter((f) => existsSync(join(cases, f, "diagnostico.md")) && f.includes(want.flow)).map((f) => ({ found: parse(readFileSync(join(cases, f, "case.yaml"), "utf8")), document: join(cases, f, "diagnostico.yaml") }))[0];
  const diagnosis = saved && existsSync(saved.document) ? parse(readFileSync(saved.document, "utf8")) : undefined;
  return {
    entorno: values.environment, modelo: values.model, caso: name, guardado: saved ? "sí" : `no: ${run.error?.message ?? run.stderr.trim().slice(0, 120)}`, valido: saved?.found.validated ? "sí" : "no",
    triage: diagnosis?.type === want.type ? "sí" : `no: ${diagnosis?.type ?? ""}`, causa: diagnosis?.cause.type === want.cause ? "sí" : `no: ${diagnosis?.cause.type ?? ""}`, origen: String(diagnosis?.cause.origin ?? "").includes(want.origin) ? "sí" : `no: ${diagnosis?.cause.origin ?? ""}`,
    hechos: diagnosis?.facts.length ?? 0, confianza: diagnosis?.confidence ?? "", costo: saved?.found.cost?.amount ?? "no disponible", segundos: saved?.found.cost?.seconds ?? "",
  };
});
console.log(csv(rows, Object.keys(rows[0])));
