import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { csv, local } from "../ask.ts";
import { allCases, caseDir, readCase, writeCase, type Case } from "../cases.ts";
import { evidences, type Meta } from "../evidence-store.ts";
import { home, readConfig, UserError } from "../home.ts";
import { loadOrg } from "../manifest.ts";
import { pricesSchema } from "../schema.ts";
import { template } from "../template.ts";
import { calls, type Call } from "../usage.ts";
import { claudeCode } from "./claude-code.ts";
import { add, none, prompt, type Reading, type Tokens, type Use } from "./port.ts";
import { charge, loadPrices, pricesFiles, type Prices } from "./prices.ts";

type Share = Tokens & { name: string; amount: number | null; seconds: number };
type Source = { source: string; queries: number; cached: number; failed: number; gib: number | null; seconds: number; amount: number | null };
export type Cost = {
  schema_version: 1; evidence: string; org: string; team?: string; flow?: string; kind: string; type: string; case?: string; confidence?: string; at: string; environment: string;
  complete: boolean; seconds: number; context_max_tokens: number; context_window_tokens?: number; tokens: Tokens; models: Share[]; agents: Share[]; sources: Source[];
  money: { amount: number | null; currency?: string; status: "estimado" | "no disponible"; billing?: string; prices?: string; without_price: string[] };
};

const round = (value: number, digits = 4) => Number(value.toFixed(digits));
const history = (org = readConfig().org!) => join(home, "history", org);

function shares(uses: Use[], by: "model" | "agent", prices: Prices | undefined): Share[] {
  return Object.entries(Object.groupBy(uses, (u) => u[by])).map(([name, own]) => {
    const amounts = own!.map((u) => charge(u, prices));
    const times = own!.map((u) => u.at);
    return { name, ...own!.reduce<Tokens>(add, none), amount: amounts.includes(undefined) ? null : round(amounts.reduce<number>((n, a) => n + a!, 0)), seconds: Math.round((Math.max(...times) - Math.min(...times)) / 1000) };
  }).sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0) || prompt(b) - prompt(a));
}

function spentBy(all: Call[], prices: Prices | undefined): Source[] {
  return Object.entries(Object.groupBy(all, (c) => c.source)).map(([source, own]) => {
    const sized = own!.filter((c) => c.bytes !== undefined);
    const gib = sized.length ? round(sized.reduce((n, c) => n + c.bytes!, 0) / 2 ** 30, 2) : null;
    return { source, queries: own!.length, cached: own!.filter((c) => c.cached).length, failed: own!.filter((c) => c.failed).length, gib, seconds: Math.round(own!.reduce((n, c) => n + c.ms, 0) / 1000), amount: source === "telemetría" && prices?.telemetry && gib !== null ? round(gib * prices.telemetry.per_gib) : null };
  });
}

export function compute(reading: Reading, all: Call[], prices: Prices | undefined) {
  const models = shares(reading.uses, "model", prices);
  const missing = models.filter((m) => m.amount === null).map((m) => m.name);
  const known = models.length > 0 && !missing.length;
  return {
    environment: reading.environment, seconds: Math.round((reading.to - reading.from) / 1000), context_max_tokens: Math.max(0, ...reading.uses.filter((u) => u.agent === "principal").map(prompt)),
    tokens: reading.uses.reduce<Tokens>(add, none), models, agents: shares(reading.uses, "agent", prices), sources: spentBy(all, prices),
    money: { amount: known ? round(models.reduce((n, m) => n + m.amount!, 0)) : null, currency: prices?.currency, status: known ? ("estimado" as const) : ("no disponible" as const), billing: prices?.billing, prices: prices?.version, without_price: missing },
  };
}

const whole = (value: number) => Math.round(value).toLocaleString("es").replace(/\u00a0/g, ".");
const span = (seconds: number) => (seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`);

export function line(c: Omit<Cost, "schema_version" | "evidence" | "org" | "kind" | "type" | "at">): string {
  const { money, tokens: t, agents } = c;
  const what = money.amount === null ? `no disponible${money.without_price.length ? ` (falta el precio de ${money.without_price.join(", ")})` : ""}` : `${money.currency} ${money.amount.toFixed(2)} (${money.billing === "suscripcion" ? "equivalente estimado, no es un cobro" : "estimado"})`;
  const top = agents[0];
  const all = agents.reduce((n, a) => n + (a.amount ?? prompt(a) + a.output), 0);
  const window = c.context_window_tokens ? ` (${Math.round((100 * c.context_max_tokens) / c.context_window_tokens)} %)` : "";
  const queries = c.sources.map((s) => `${s.source} ${s.queries}${s.cached ? ` (${s.cached} de caché)` : ""}${s.gib === null ? "" : `, ${s.gib} GiB`}${s.amount === null ? "" : `, ${money.currency} ${s.amount.toFixed(2)}`}`).join("; ");
  return [
    `Costo del modelo: ${what}`, `Tokens: ${whole(t.input + t.cache_write_5m + t.cache_write_1h)} entrada, ${whole(t.output)} salida, ${whole(t.cache_read)} leídos de caché`, `Tiempo: ${span(c.seconds)}`,
    `Contexto máximo: ${whole(c.context_max_tokens)} tokens${window}`, `Consultas: ${queries || "sin registro"}`, ...(top && all ? [`Lo más costoso: ${top.name} (${Math.round((100 * (top.amount ?? prompt(top) + top.output)) / all)} %)`] : []), ...(c.complete ? [] : ["Falta el último mensaje"]),
  ].join(" | ");
}

type Stop = { session_id?: string; transcript_path?: string; last_assistant_message?: string; context_window?: { context_window_size?: number }; background_tasks?: { status?: string }[] };

function describe(id: string, meta: Meta): Pick<Cost, "kind" | "type" | "case" | "confidence"> {
  const saved: Case | undefined = allCases().find((c) => c.evidence === id);
  return { kind: meta.kind ?? "diagnóstico", type: saved?.type ?? (meta.kind === "revisión" ? "revisión" : "sin caso"), case: saved?.id, confidence: saved?.confidence as string | undefined };
}

export function costHook(event: Stop): string {
  if (!event.session_id || !event.transcript_path || !readConfig().org) return "";
  const own = evidences().filter(({ meta }) => meta.session === event.session_id && meta.org === readConfig().org);
  if (!own.length) return "";
  try {
    const shown = settle(event as Required<Pick<Stop, "session_id" | "transcript_path">> & Stop, own);
    return shown ? JSON.stringify({ systemMessage: shown }) : "";
  } catch (error) {
    return JSON.stringify({ systemMessage: `No se pudo medir el costo: ${(error as Error).message.split("\n")[0]}. El diagnóstico no cambia` });
  }
}

function settle(event: Stop & { session_id: string; transcript_path: string }, own: ReturnType<typeof evidences>): string {
  const done = new Set<number>();
  let shown = "";
  for (const { id, meta } of own.sort((a, b) => b.meta.at! - a.meta.at!)) {
    const reading = claudeCode.read(event.transcript_path, meta.at!);
    if (!reading || done.has(reading.from)) continue;
    done.add(reading.from);
    const prices = loadPrices();
    const complete = !reading.open || !event.last_assistant_message || reading.last_text.trim() === event.last_assistant_message.trim();
    const cost: Cost = {
      schema_version: 1, evidence: id, org: meta.org!, team: meta.team, flow: meta.flow, ...describe(id, meta), at: new Date(reading.from).toISOString(), complete,
      ...compute(reading, calls(event.session_id, reading.from, reading.open ? Date.now() : reading.to), prices), context_window_tokens: event.context_window?.context_window_size,
    };
    mkdirSync(history(), { recursive: true, mode: 0o700 });
    writeFileSync(join(history(), `${id}.json`), JSON.stringify(cost), { mode: 0o600 });
    if (cost.case) keep(cost);
    if (reading.open && !event.background_tasks?.some((t) => t.status === "running")) shown = line(cost);
  }
  return shown;
}

function keep(cost: Cost): void {
  const id = cost.case!;
  const saved = readCase(id);
  const { money, tokens, seconds, models, environment } = cost;
  writeCase({ ...saved, cost: { ...money, tokens, seconds, models: models.map((m) => m.name), environment } });
  const file = join(caseDir(id), "diagnostico.md");
  if (existsSync(file)) writeFileSync(file, `${readFileSync(file, "utf8").replace(/\n## Costo\n[\s\S]*$/, "").trimEnd()}\n\n## Costo\n\n${line(cost)}\n`);
}

function records(): Cost[] {
  const dir = history();
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Cost).sort((a, b) => a.at.localeCompare(b.at)) : [];
}

const groups: Record<string, (c: Cost, zone: string) => string> = {
  tipo: (c) => c.type, equipo: (c) => c.team ?? "", modelo: (c) => c.models.map((m) => m.name).join(" + "), mes: (c, zone) => local(c.at, zone).slice(0, 7), entorno: (c) => c.environment,
};

export function costCommand(args: string[]): string {
  const option = { type: "string" } as const;
  const { values, positionals: [verb = "last", name] } = parseArgs({ args, allowPositionals: true, options: { by: { type: "string", default: "tipo" }, from: option, to: option } });
  if (verb === "prices") {
    const found = pricesFiles().find((f) => existsSync(f));
    if (name !== "new") return found ? `${found}, versión ${loadPrices()!.version}` : "no hay tabla de precios: el costo sale como no disponible. Créala con cost prices new";
    if (found) throw new UserError(`Ya existe ${found}`);
    const file = pricesFiles()[0];
    writeFileSync(file, template(pricesSchema, {}));
    return file;
  }
  const all = records();
  if (verb === "last" || verb === "show") {
    const found = verb === "show" ? all.find((c) => c.evidence === name || c.case === name) : all.at(-1);
    if (!found) throw new UserError(verb === "show" ? `No hay costo registrado de '${name ?? ""}'` : "Todavía no hay costos registrados");
    return `${line(found)}\n\n${stringify(found, { lineWidth: 0 }).trimEnd()}`;
  }
  if (verb !== "summary") throw new UserError("Usa cost [last], cost show <caso o evidencia>, cost summary o cost prices");
  const group = groups[values.by];
  if (!group) throw new UserError(`--by lleva ${Object.keys(groups).join(", ")}`);
  const zone = loadOrg().timezone as string;
  const status = new Map(allCases().map((c) => [c.id, c.status]));
  const shown = all.filter((c) => (!values.from || c.at >= new Date(values.from).toISOString()) && (!values.to || c.at <= new Date(values.to).toISOString()));
  const rows = Object.entries(Object.groupBy(shown, (c) => `${group(c, zone)}|${c.money.currency ?? ""}`)).map(([key, own]) => {
    const priced = own!.filter((c) => c.money.amount !== null);
    const total = priced.reduce((n, c) => n + c.money.amount!, 0);
    return {
      [values.by]: key.split("|")[0], diagnosticos: own!.length, aprobados: own!.filter((c) => ["aprobado", "corregido"].includes(status.get(c.case ?? "") ?? "")).length, moneda: key.split("|")[1], total: priced.length ? total : "no disponible", promedio: priced.length ? total / priced.length : "", sin_precio: own!.length - priced.length,
      minutos_promedio: own!.reduce((n, c) => n + c.seconds, 0) / own!.length / 60, gib: own!.flatMap((c) => c.sources).reduce((n, s) => n + (s.gib ?? 0), 0),
    };
  });
  return rows.length ? csv(rows, Object.keys(rows[0])) : "No hay diagnósticos en ese periodo";
}
