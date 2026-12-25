import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { UserError } from "./home.ts";
import { investigationLimit, loadOrg, loadTeam, target, type Budgets, type Org, type Team } from "./manifest.ts";
import { maskRows } from "./mask.ts";
import { language, telemetry } from "./modules.ts";
import { investigation } from "./usage.ts";
import { validateOrg, validateTeam } from "./validate.ts";
import { cast, operations, segments, type Kind, type Operation, type OperationName, type Param, type Query, type Row, type Telemetry, type Window } from "./telemetry/port.ts";

const day = 86_400_000;

function hours(text: string): number {
  const [, amount, unit] = /^(\d+)([mhd])$/.exec(text) ?? [];
  if (!amount) throw new UserError(`Duración no válida: ${text}`);
  return Number(amount) * { m: 1 / 60, h: 1, d: 24 }[unit as "m" | "h" | "d"];
}

export const latest = (max: string): Window => ({ from: new Date(Date.now() - hours(max) * 3_600_000).toISOString(), to: new Date().toISOString() });

export function readWindow(from?: string, to?: string, max?: string): Window {
  const zoned = /(Z|[+-]\d{2}:\d{2})$/;
  const [start, end] = [from, to].map((t) => (t && zoned.test(t) ? Date.parse(t) : NaN));
  if (!(start < end)) throw new UserError("Indica --from y --to en ISO-8601 con zona horaria");
  if (max && end - start > hours(max) * 3_600_000) throw new UserError(`La ventana supera el máximo de ${max}. Divídela en tramos`);
  return { from: new Date(start).toISOString(), to: new Date(end).toISOString() };
}

export const shift = ({ from, to }: Window, days: number): Window => ({
  from: new Date(Date.parse(from) - days * day).toISOString(), to: new Date(Date.parse(to) - days * day).toISOString(),
});

export function local(time: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "longOffset" }).formatToParts(new Date(time));
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${p.timeZoneName.slice(3) || "Z"}`;
}

export function csv(rows: Row[], columns: string[]): string {
  const cell = (value: unknown) => {
    if (value === null || value === undefined) return "";
    if (typeof value === "number") return String(Math.round(value * 100) / 100);
    const text = typeof value === "object" ? JSON.stringify(value) : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [columns, ...rows.map((r) => columns.map((c) => r[c]))].map((line) => line.map(cell).join(",")).join("\n");
}

export function setting(): { org: Org; team: Team; budgets: Budgets } {
  const org = loadOrg();
  const team = loadTeam();
  const errors = [...validateOrg(org, []).errors, ...validateTeam(team, org, []).errors];
  if (errors.length) throw new UserError(`El manifiesto tiene errores y no se deduce lo que falta. Corrígelo con validate:\n${errors.map((e) => `- ${e}`).join("\n")}`);
  return { org, team, budgets: { ...org.budgets, ...team.budgets } };
}

function help(org: Org): string {
  const source = telemetry(org);
  const lines = Object.entries(operations as Record<string, Operation>).map(([name, { about, needs = [], accepts = [], compares }]) => {
    const flags = [...needs.map((p) => `--${p}`), ...accepts.map((p) => `[--${p}]`), ...(compares ? ["[--days 1]"] : [])];
    return `${name} ${flags.join(" ")}: ${about}${source.supports(name as OperationName) ? "" : " NO DISPONIBLE en esta organización."}`;
  });
  const current = Object.entries(operations as Record<string, Operation>).filter(([, o]) => o.current).map(([name]) => name).join(", ");
  return `Todas llevan --from y --to en ISO-8601 con zona horaria, salvo las de estado actual: ${current}. --services acepta varios nombres separados por coma. --days elige la línea base: 1 o 7 días antes.
${lines.join("\n")}
spent: GB escaneados por la última evidencia de esta sesión y por lo que se consultó después, con los agentes incluidos.
raw --query <consulta> [--out archivo.csv]: Consulta libre de solo lectura, en ${source.language}. La ventana y el tope los pone el sistema. Úsala solo si ninguna operación sirve. Con --out guarda los datos sin enmascarar en ese archivo local y solo muestra el número de filas.`;
}

export type Params = Partial<Record<Param, string>>;

export async function measure(source: Telemetry, { org, team, budgets }: ReturnType<typeof setting>, operation: OperationName, { services, ...params }: Params, window: Window, days = 1) {
  const { columns } = operations[operation] as Operation;
  const targets = (services ?? "").split(",").filter(Boolean).map((name) => target(name.trim(), team, org));
  const query: Query = {
    ...window, ...params, base: shift(window, days), gb: budgets.scan_limit_gb,
    workloads: targets.flatMap((t) => t.workloads), targets: targets.flatMap((t) => t.targets), security: (org.security ?? {}) as Query["security"],
  };
  const result = await source.run(operation, query);
  const rows = maskRows(cast(result.rows, columns), columns).map((row) => present(row, columns, org.timezone as string));
  return { rows, result, targets, window: result.window ?? window, scanned_gb: result.scanned_gb, incomplete: result.incomplete };
}

export async function ask(args: string[]): Promise<string> {
  const option = { type: "string" } as const;
  const { values, positionals: [operation] } = parseArgs({
    args, allowPositionals: true,
    options: { from: option, to: option, services: option, service: option, route: option, client: option, text: option, trace: option, endpoint: option, owner: option, filter: option, success: option, days: { type: "string", default: "1" }, query: option, out: option },
  });
  values.services ??= values.service;
  const { org, team, budgets } = setting();
  if (!operation || operation === "list") return help(org);
  const limit = budgets.investigation_limit_gb ?? investigationLimit;
  if (operation === "spent") {
    const now = investigation();
    if (!now) return "Sin dato: esta sesión no tiene una evidencia con su gasto registrado";
    const { reviewed, spent } = now;
    return `Escaneado: ${(reviewed + spent).toFixed(1)} GB: ${reviewed.toFixed(1)} de la evidencia y ${spent.toFixed(1)} de la investigación, con tope de ${limit}`;
  }
  const source = telemetry(org, limit);
  const used = () => {
    const now = investigation();
    return now ? ` | investigación: ${now.spent.toFixed(1)} de ${limit} GB` : "";
  };
  const head = (result: { scanned_gb: number; incomplete: boolean }, rows: number, window: Window) =>
    `ventana: ${local(window.from, org.timezone as string)} a ${local(window.to, org.timezone as string)} | filas: ${rows} | GB: ${result.scanned_gb.toFixed(1)}${used()}${result.incomplete ? " | INCOMPLETA: llegó al tope de escaneo, acorta la ventana" : ""}`;

  if (operation === "raw") {
    if (!values.query) throw new UserError("Indica --query");
    const window = readWindow(values.from, values.to, budgets.max_window);
    const result = await source.raw(values.query, window, budgets.scan_limit_gb, values.out ? 100_000 : 200);
    const columns = [...new Set(result.rows.flatMap(Object.keys))];
    if (!values.out) return `${head(result, result.rows.length, result.window ?? window)}\n${csv(maskRows(result.rows), columns)}`;
    writeFileSync(values.out, `${csv(result.rows, columns)}\n`, { mode: 0o600, flag: "wx" });
    return `${head(result, result.rows.length, result.window ?? window)}\nguardado en ${values.out}`;
  }

  const spec = (operations as Record<string, Operation>)[operation];
  if (!spec) throw new UserError(`No existe la operación '${operation}'. Ejecuta telemetry list`);
  const missing = spec.needs?.filter((p) => !values[p]);
  if (missing?.length) throw new UserError(`Falta ${missing.map((p) => `--${p}`).join(", ")}`);
  const extra = (["services", "route", "client", "text", "trace", "endpoint", "owner", "filter", "success"] as Param[]).filter((p) => values[p] && !spec.needs?.includes(p) && !spec.accepts?.includes(p));
  if (extra.length) throw new UserError(`${operation} no usa ${extra.map((p) => `--${p}`).join(", ")}`);
  const { route, client, text, trace, endpoint, owner, filter, success } = values;
  if (success && text?.includes(success)) throw new UserError("--success y --text no pueden ser el mismo texto: elige uno que solo salga en el error");
  if (values.out && operation !== "affected") throw new UserError("--out solo sirve con raw y affected");
  if (!source.supports(operation as OperationName)) throw new UserError(`La telemetría de esta organización no ofrece '${operation}'. Declara que no se pudo medir`);
  if (!/^[1-9]\d?$/.test(values.days)) throw new UserError("--days debe ser un número de días");
  const recent = spec.current && !values.from && !values.to;
  const window = recent ? { from: new Date(Date.now() - day / 24).toISOString(), to: new Date().toISOString() } : readWindow(values.from, values.to, spec.free ? undefined : budgets.max_window);
  const params = { services: values.services, route, client, text, trace, endpoint, owner, filter, success };
  const { rows, result, targets, window: measured } = await measure(source, { org, team, budgets }, operation as OperationName, params, window, Number(values.days));
  if (operation === "affected") return people(segments(cast(result.rows, spec.columns)), org.timezone as string, (count) => head(result, count, measured), values.out);
  const columns = Object.keys(spec.columns);
  const summary = head(result, rows.length, measured);
  const lines = [spec.current ? summary.replace(/^ventana: [^|]+/, "estado actual, no el de la ventana ") : summary, csv(rows, columns)];
  if (operation === "log-samples") {
    const { name, confidence, frames } = language(targets[0].stack);
    const own = result.rows.flatMap((r) => frames(String(r.content)));
    const unique = [...new Map(own.map((f) => [`${f.path}:${f.line}`, f])).values()].slice(0, 10);
    if (unique.length) lines.push(`código propio en el stacktrace (módulo ${name}, confianza ${confidence}):`, csv(unique, ["symbol", "path", "line"]));
  }
  return lines.join("\n");
}

export function tally(rows: (Row & { state: string })[]): Row[] {
  return Object.entries(Object.groupBy(rows, (r) => r.state)).map(([state, group]) => ({ state, people: state === "sin identificar" ? "" : group!.length, attempts: group!.reduce((n, r) => n + Number(r.total), 0) }));
}

function people(rows: (Row & { state: string })[], zone: string, head: (rows: number) => string, out?: string): string {
  const states = Object.entries(Object.groupBy(rows, (r) => r.state));
  const lines = [head(rows.length), csv(tally(rows), ["state", "people", "attempts"])];
  if (out) {
    const columns = { ...operations.affected.columns, state: "exact" } as Record<string, Kind>;
    mkdirSync(out, { mode: 0o700 });
    for (const [state, group] of states) {
      const file = join(out, `${state.replaceAll(" ", "_").replace("ó", "o")}.csv`);
      writeFileSync(file, `${csv(group!.map((r) => present(r, columns, zone)), ["person", "state", "total", "first", "last", "later", "done"])}\n`, { mode: 0o600, flag: "wx" });
      lines.push(`guardado en ${file}`);
    }
  }
  return lines.join("\n");
}

const present = (row: Row, columns: Record<string, Kind>, zone: string): Row =>
  Object.fromEntries(Object.entries(row).map(([name, value]) => [name, columns[name] === "time" && value ? local(String(value), zone) : typeof value === "string" ? value.slice(0, 3000) : value]));
