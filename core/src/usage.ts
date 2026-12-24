import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { claudeCode } from "./cost/claude-code.ts";
import { home } from "./home.ts";
import type { Code } from "./code/port.ts";
import type { Network } from "./network/port.ts";
import type { Telemetry } from "./telemetry/port.ts";

export const networkSource = "red";
export type Call = { at: number; source: string; operation: string; ms: number; cached?: boolean; bytes?: number; failed?: boolean };

const root = join(home, "usage");
const lifetime = 30 * 86_400_000;
export const session = (env = process.env) => env.OPS_COPILOT_SESSION ?? claudeCode.session(env) ?? "sin-sesion";
const fileOf = (id: string) => join(root, `${id.replace(/[^\w-]/g, "")}.jsonl`);

function note(call: Call): void {
  try {
    mkdirSync(root, { recursive: true, mode: 0o700 });
    for (const old of readdirSync(root).map((f) => join(root, f))) if (Date.now() - statSync(old).mtimeMs > lifetime) rmSync(old, { force: true });
    appendFileSync(fileOf(session()), `${JSON.stringify(call)}\n`, { mode: 0o600 });
  } catch {}
}

export function calls(id: string, from: number, to: number): Call[] {
  if (!existsSync(fileOf(id))) return [];
  return readFileSync(fileOf(id), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Call).filter((c) => c.at >= from && c.at <= to);
}

export async function metered<T>(source: string, operation: string, run: () => Promise<T>, detail: (result: T) => Partial<Call> = () => ({})): Promise<T> {
  const at = Date.now();
  try {
    const result = await run();
    note({ at, source, operation, ms: Date.now() - at, ...detail(result) });
    return result;
  } catch (error) {
    note({ at, source, operation, ms: Date.now() - at, failed: true });
    throw error;
  }
}

export const meteredTelemetry = (inner: Telemetry): Telemetry => ({
  ...inner,
  run: (operation, query) => metered("telemetría", operation, () => inner.run(operation, query), (r) => ({ cached: r.cached, bytes: r.scanned_gb * 1e9 })),
  raw: (...args) => metered("telemetría", "raw", () => inner.raw(...args), (r) => ({ bytes: r.scanned_gb * 1e9 })),
});

export const meteredCode = (inner: Code): Code => Object.fromEntries(Object.entries(inner).map(([name, call]) => [name, (...args: never[]) => metered("código", name, () => (call as (...a: never[]) => Promise<unknown>)(...args))])) as Code;

export const meteredNetwork = (inner: Network): Network => ({
  ...inner,
  run: (operation, query) => metered(networkSource, operation, () => inner.run(operation, query), (r) => ({ cached: r.cached })),
  explore: (exploration, window, kind) => metered(networkSource, "exploración", () => inner.explore(exploration, window, kind)),
});
