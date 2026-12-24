import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { orgDir, readConfig } from "../src/home.ts";
import { load } from "../src/manifest.ts";
import type { Check } from "../src/cases.ts";

const cli = join(import.meta.dirname, "..", "src", "cli.ts");
const cases = join(orgDir(), "cases");
const home = mkdtempSync(join(tmpdir(), "ops-casos-"));
writeFileSync(join(home, "config.json"), JSON.stringify(readConfig()));

function run(name: string, args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", env: { ...process.env, OPS_COPILOT_HOME: home, OPS_COPILOT_CASE: name } });
}

function measured(name: string, { from, to, service, flow, services, cause, scan }: Check): string {
  if (scan) {
    const { stdout, stderr } = run(name, ["scan", "--from", from, "--to", to]);
    return /^resultado: (.+)$/m.exec(stdout)?.[1] ?? stderr.trim();
  }
  if (cause) {
    const { stdout, stderr } = run(name, ["evidence", "--from", from, "--to", to, ...(flow ? ["--flow", flow] : []), ...(services ? ["--services", services] : [])]);
    const id = /^evidencia (\S+)/.exec(stdout)?.[1];
    return id ? (JSON.parse(readFileSync(join(home, "evidence", id, "meta.json"), "utf8")).fingerprint[0] ?? "ninguna causa") : stderr.trim();
  }
  const { stdout, stderr } = run(name, ["triage", "--from", from, "--to", to]);
  const found = parse(stdout) ?? {};
  if (service && !found.attacks?.some((a: { service: string }) => a.service.startsWith(service))) return `${found.result ?? stderr.trim()}, sin ${service}`;
  return found.result ?? stderr.trim();
}

let failed = 0;
try {
  for (const name of readdirSync(cases).filter((f) => existsSync(join(cases, f, "case.yaml")))) {
    for (const check of (load(join(cases, name, "case.yaml")) as { checks?: Check[] }).checks ?? []) {
      const found = measured(name, check);
      const start = check.scan ?? check.cause;
      const ok = start ? found.startsWith(start) : found === check.result;
      if (!ok) failed++;
      console.log(`${ok ? "ok   " : "FALLA"} ${name} ${check.from}: ${found}${ok ? "" : `, se esperaba ${start ?? check.result}`}`);
    }
  }
} finally {
  rmSync(home, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
