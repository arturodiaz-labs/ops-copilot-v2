import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { UserError } from "../home.ts";
import { maskRows } from "../mask.ts";
import { operations, type OperationName, type Query, type Result, type Telemetry, type Window } from "./port.ts";

type Recording = { operation: OperationName | "raw"; key: Record<string, unknown>; window: Window; workloads?: string[]; result: Result };

const params = ["route", "client", "text", "trace", "endpoint", "owner", "filter", "success"] as const;
const span = (w: Window) => Date.parse(w.to) - Date.parse(w.from);
const overlap = (a: Window, b: Window) => Math.min(Date.parse(a.to), Date.parse(b.to)) - Math.max(Date.parse(a.from), Date.parse(b.from));
const daysBack = (q: Query) => Math.round((Date.parse(q.from) - Date.parse(q.base.from)) / 86_400_000);
const keyOf = (operation: OperationName, q: Query) => JSON.parse(JSON.stringify({ ...Object.fromEntries(params.map((p) => [p, q[p]])), days: "compares" in operations[operation] ? daysBack(q) : undefined }));
const window = ({ from, to }: Window) => ({ from, to });

export function recorder(inner: Telemetry, dir: string): Telemetry {
  const save = (recording: Recording) => {
    mkdirSync(dir, { recursive: true });
    const id = createHash("sha256").update(JSON.stringify([recording.operation, recording.key, recording.window, recording.workloads])).digest("hex").slice(0, 10);
    writeFileSync(join(dir, `${recording.operation}-${id}.json`), JSON.stringify(recording, null, 1), { mode: 0o600 });
    return recording.result;
  };
  return {
    ...inner,
    async run(operation, query) {
      const result = await inner.run(operation, query);
      return save({ operation, key: keyOf(operation, query), window: window(query), workloads: query.workloads, result: { ...result, rows: maskRows(result.rows, operations[operation].columns) } });
    },
    async raw(text, period, gb, rows) {
      const result = await inner.raw(text, period, gb, rows);
      return save({ operation: "raw", key: { text }, window: window(period), result: { ...result, rows: maskRows(result.rows) } });
    },
  };
}

export function recorded(dir: string): Telemetry {
  if (!existsSync(dir)) throw new UserError(`No hay grabaciones en ${dir}`);
  const all = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Recording);
  const find = (operation: string, key: unknown, wanted: Window, workloads: string[] = []) => {
    const [best] = all
      .filter((r) => r.operation === operation && JSON.stringify(r.key) === JSON.stringify(key) && (!r.workloads?.length || workloads.every((w) => r.workloads!.includes(w))))
      .map((r) => ({ ...r, shared: overlap(r.window, wanted) }))
      .filter((r) => r.shared >= span(wanted) / 2)
      .sort((a, b) => b.shared - a.shared || span(a.window) - span(b.window));
    if (!best) throw new UserError(`Este caso no tiene grabado '${operation}' con esos datos. Decláralo como no medido`);
    const only = workloads.length ? best.result.rows.filter((r) => r.service === undefined || workloads.some((w) => String(r.service).startsWith(w))) : best.result.rows;
    return { ...best.result, rows: only, scanned_gb: 0, window: best.window };
  };
  return {
    language: "sin consulta libre: solo responde lo grabado",
    supports: (operation) => all.some((r) => r.operation === operation),
    run: async (operation, query) => find(operation, keyOf(operation, query), query, query.workloads),
    raw: async (text, period) => find("raw", { text }, period),
    workloads: async () => [...new Set(all.flatMap((r) => r.workloads ?? []))],
  };
}
