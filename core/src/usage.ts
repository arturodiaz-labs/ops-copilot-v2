import { claudeCode } from "./cost/claude-code.ts";
import { codex } from "./cost/codex.ts";
import { append, entries } from "./usage-log.ts";
import type { Code } from "./code/port.ts";
import type { Network } from "./network/port.ts";
import type { Telemetry } from "./telemetry/port.ts";

export const networkSource = "red";
export type Call = { at: number; source: string; operation: string; ms: number; cached?: boolean; bytes?: number; failed?: boolean };

export const session = (env = process.env) => env.OPS_COPILOT_SESSION ?? codex.session(env) ?? claudeCode.session(env) ?? "sin-sesion";

const note = (call: Call) => append(session(), call);

export function calls(id: string, from: number, to: number): Call[] {
  return entries<Call>(id).filter((c) => c.at >= from && c.at <= to);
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
