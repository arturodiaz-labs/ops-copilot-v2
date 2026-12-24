import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { UserError } from "../home.ts";
import { networkOperations, type Network, type NetworkOperation, type NetworkQuery, type NetworkResult } from "./port.ts";

type Recording = { any?: boolean; operation: string; key: unknown; window: { from: string; to: string }; result: NetworkResult };
const prefix = "network-";
const keyOf = ({ from, to, base, services, ...rest }: NetworkQuery) => JSON.stringify(Object.entries(rest).filter(([, v]) => v).sort());

export function recordNetwork(inner: Network, dir: string): Network {
  return {
    ...inner,
    async run(operation, query) {
      const result = await inner.run(operation, query);
      const recording: Recording = { operation: prefix + operation, key: keyOf(query), window: { from: query.from, to: query.to }, result };
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${prefix}${operation}-${createHash("sha256").update(JSON.stringify([recording.key, recording.window])).digest("hex").slice(0, 10)}.json`), JSON.stringify(recording, null, 1), { mode: 0o600 });
      return result;
    },
  };
}

export function recordedNetwork(dir: string): Network | undefined {
  const all = (existsSync(dir) ? readdirSync(dir) : []).filter((f) => f.startsWith(prefix)).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Recording).filter((r) => r.operation.slice(prefix.length) in networkOperations);
  if (!all.length) return;
  const never = () => Promise.reject(new UserError("Un caso grabado no consulta la red"));
  return {
    name: "caso grabado",
    async run(operation: NetworkOperation, query) {
      const shared = (r: Recording) => Math.min(Date.parse(r.window.to), Date.parse(query.to)) - Math.max(Date.parse(r.window.from), Date.parse(query.from));
      const best = all.filter((r) => r.operation === prefix + operation && (r.any || r.key === keyOf(query))).sort((a, b) => shared(b) - shared(a))[0];
      if (!best || shared(best) < (Date.parse(query.to) - Date.parse(query.from)) / 2) return { rows: [], gaps: [{ what: operation, why: "sin dato", detail: "el caso no lo tiene grabado" }], sampled: 0, cached: true };
      return { ...best.result, cached: true };
    },
    capabilities: async () => ({ rows: [], gaps: [] }),
    verify: async () => [],
    explore: never,
    schema: never,
  };
}
