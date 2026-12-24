import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";
import { csv, local } from "../src/ask.ts";
import { fictitious, span } from "../test/fictitious.ts";

const { values } = parseArgs({ options: { environment: { type: "string", default: "claude-code" }, model: { type: "string" }, only: { type: "string" } } });
if (!values.model) throw new Error("Indica --model <modelo>. Cada caso gasta tokens de ese modelo");
const plugin = join(import.meta.dirname, "..", "..", "plugins", "ops");
const commands: Record<string, (prompt: string) => [string, string[]]> = {
  "claude-code": (prompt) => ["claude", ["-p", prompt, "--plugin-dir", plugin, "--model", values.model!, "--output-format", "json", "--allowedTools", "Bash(node:*)", "Read", "Agent", "Skill", "Grep", "Glob"]],
  codex: (prompt) => ["codex", ["exec", "--json", "--skip-git-repo-check", "-s", "workspace-write", "--add-dir", home, "-c", 'approval_policy="never"', "-m", values.model!, prompt.replace("/ops:", () => "$ops:")]],
  gemini: (prompt) => ["gemini", ["-p", prompt, "--model", values.model!, "--output-format", "json", "--approval-mode", "yolo"]],
};
const build = commands[values.environment];
if (!build) throw new Error(`--environment lleva ${Object.keys(commands).join(", ")}`);

const home = mkdtempSync(join(tmpdir(), "ops-eval-"));
const expected = fictitious(home);
const rows = Object.entries(expected).filter(([name, want]) => want.origin && (!values.only || name === values.only)).map(([name, want]) => {
  const [command, args] = build(`/ops:diagnose ${want.flow} ${want.symptom}, ventana de ${local(span.from, "America/Bogota")} a ${local(span.to, "America/Bogota")}`);
  const folder = join(home, "trabajo", name);
  mkdirSync(folder, { recursive: true });
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(CLAUDE|CODEX_(THREAD|SESSION)_ID)/.test(key)));
  const run = spawnSync(command, args, { cwd: folder, encoding: "utf8", timeout: 900_000, maxBuffer: 1 << 28, env: { ...env, OPS_COPILOT_HOME: home, OPS_COPILOT_CASE: name, OPS_COPILOT_MODEL: values.model } });
  const cases = join(home, "orgs", "ficticia", "cases");
  const saved = readdirSync(cases).filter((f) => existsSync(join(cases, f, "diagnostico.md"))).map((f) => ({ found: parse(readFileSync(join(cases, f, "case.yaml"), "utf8")), document: join(cases, f, "diagnostico.yaml") }))[0];
  const diagnosis = saved && existsSync(saved.document) ? parse(readFileSync(saved.document, "utf8")) : undefined;
  const cost = saved?.found.cost;
  return {
    entorno: values.environment, modelo: values.model, caso: name, guardado: saved ? "sí" : `no: ${run.error?.message ?? run.stderr.trim().slice(0, 120)}`, valido: saved?.found.validated ? "sí" : "no", flujo: saved?.found.flow === want.flow ? "sí" : `no: ${saved?.found.flow ?? ""}`,
    triage: diagnosis?.type === want.type ? "sí" : `no: ${diagnosis?.type ?? ""}`, causa: diagnosis?.cause.type === want.cause ? "sí" : `no: ${diagnosis?.cause.type ?? ""}`, origen: String(diagnosis?.cause.origin ?? "").includes(want.origin) ? "sí" : `no: ${diagnosis?.cause.origin ?? ""}`,
    hechos: diagnosis?.facts.length ?? 0, confianza: diagnosis?.confidence ?? "", entrada: cost?.tokens.input ?? "no disponible", salida: cost?.tokens.output ?? "", cache_leida: cost?.tokens.cache_read ?? "", cache_escrita: cost ? cost.tokens.cache_write_5m + cost.tokens.cache_write_1h : "", segundos: cost?.seconds ?? "",
  };
});
console.log(csv(rows, Object.keys(rows[0])));
