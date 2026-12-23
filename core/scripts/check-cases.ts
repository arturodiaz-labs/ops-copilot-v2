import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { orgDir } from "../src/home.ts";
import { load } from "../src/manifest.ts";

type Check = { from: string; to: string; result: string; service?: string };

const cli = join(import.meta.dirname, "..", "src", "cli.ts");
const cases = join(orgDir(), "cases");
let failed = 0;
for (const name of readdirSync(cases).filter((f) => existsSync(join(cases, f, "case.yaml")))) {
  for (const { from, to, result, service } of ((load(join(cases, name, "case.yaml")) as { checks?: Check[] }).checks ?? [])) {
    const { stdout, stderr } = spawnSync(process.execPath, [cli, "triage", "--from", from, "--to", to], { encoding: "utf8", env: { ...process.env, OPS_COPILOT_CASE: name } });
    const found = parse(stdout) ?? {};
    const ok = found.result === result && (!service || found.attacks.some((a: { service: string }) => a.service.startsWith(service)));
    if (!ok) failed++;
    console.log(`${ok ? "ok   " : "FALLA"} ${name} ${from}: ${found.result ?? stderr.trim()}${ok ? "" : `, se esperaba ${result}`}`);
  }
}
process.exitCode = failed ? 1 : 0;
