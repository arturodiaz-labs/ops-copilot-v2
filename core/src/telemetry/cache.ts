import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { maskRows } from "../mask.ts";
import { operations, type Operation, type Telemetry } from "./port.ts";

const settled = 10 * 60_000;
const lifetime = 7 * 86_400_000;

export function cached(inner: Telemetry, dir: string, now = Date.now): Telemetry {
  return {
    ...inner,
    async run(operation, query) {
      const { current, columns } = operations[operation] as Operation;
      if (current || operation === "affected" || Date.parse(query.to) > now() - settled) return inner.run(operation, query);
      const file = join(dir, `${createHash("sha256").update(JSON.stringify([operation, columns, query])).digest("hex").slice(0, 24)}.json`);
      if (existsSync(file)) return { ...JSON.parse(readFileSync(file, "utf8")), scanned_gb: 0, cached: true };
      const result = await inner.run(operation, query);
      if (result.incomplete) return result;
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      for (const old of readdirSync(dir).map((f) => join(dir, f))) if (now() - statSync(old).mtimeMs > lifetime) rmSync(old, { force: true });
      const safe = { ...result, rows: maskRows(result.rows, columns) };
      writeFileSync(file, JSON.stringify(safe), { mode: 0o600 });
      return safe;
    },
  };
}
