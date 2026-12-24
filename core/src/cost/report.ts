import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { csv, local } from "../ask.ts";
import { allCases, caseDir, readCase, writeCase, type Case } from "../cases.ts";
import { inCodex } from "../codex.ts";
import { evidences, type Meta } from "../evidence-store.ts";
import { home, readConfig, UserError } from "../home.ts";
import { loadOrg } from "../manifest.ts";
import { calls, type Call } from "../usage.ts";
import { claudeCode } from "./claude-code.ts";
import { codex } from "./codex.ts";
import { add, none, prompt, type Reading, type Tokens, type Use } from "./port.ts";

type Share = Tokens & { name: string; seconds: number };
type Source = { source: string; queries: number; cached: number; failed: number; gib: number | null; seconds: number };
export type Cost = {
  schema_version: 1; evidence: string; org: string; team?: string; flow?: string; kind: string; type: string; case?: string; confidence?: string; at: string; environment: string;
  complete: boolean; seconds: number; context_max_tokens: number; context_window_tokens?: number; tokens: Tokens; models: Share[]; agents: Share[]; sources: Source[];
};

const total = (t: Tokens) => prompt(t) + t.output;
const history = (org = readConfig().org!) => join(home, "history", org);

function shares(uses: Use[], by: "model" | "agent"): Share[] {
  return Object.entries(Object.groupBy(uses, (u) => u[by])).map(([name, own]) => {
    const times = own!.map((u) => u.at);
    return { name, ...own!.reduce<Tokens>(add, none), seconds: Math.round((Math.max(...times) - Math.min(...times)) / 1000) };
  }).sort((a, b) => total(b) - total(a));
}

function spentBy(all: Call[]): Source[] {
  return Object.entries(Object.groupBy(all, (c) => c.source)).map(([source, own]) => {
    const sized = own!.filter((c) => c.bytes !== undefined);
    const gib = sized.length ? Number((sized.reduce((n, c) => n + c.bytes!, 0) / 2 ** 30).toFixed(2)) : null;
    return { source, queries: own!.length, cached: own!.filter((c) => c.cached).length, failed: own!.filter((c) => c.failed).length, gib, seconds: Math.round(own!.reduce((n, c) => n + c.ms, 0) / 1000) };
  });
}

export function compute(reading: Reading, all: Call[]) {
  return {
    environment: reading.environment, seconds: Math.round((reading.to - reading.from) / 1000), context_max_tokens: Math.max(0, ...reading.uses.filter((u) => u.agent === "principal").map(prompt)),
    tokens: reading.uses.reduce<Tokens>(add, none), models: shares(reading.uses, "model"), agents: shares(reading.uses, "agent"), sources: spentBy(all),
  };
}

const whole = (value: number) => Math.round(value).toLocaleString("es").replace(/\u00a0/g, ".");
const span = (seconds: number) => (seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`);

export function line(c: Omit<Cost, "schema_version" | "evidence" | "org" | "kind" | "type" | "at">): string {
  const { tokens: t, agents } = c;
  const [top] = agents;
  const written = t.cache_write_5m + t.cache_write_1h;
  const window = c.context_window_tokens ? ` (${Math.round((100 * c.context_max_tokens) / c.context_window_tokens)} %)` : "";
  const queries = c.sources.map((s) => `${s.source} ${s.queries}${s.cached ? ` (${s.cached} de caché)` : ""}${s.gib === null ? "" : `, ${s.gib} GiB`}`).join("; ");
  return [
    `Tokens: ${top ? `${whole(t.input)} entrada, ${whole(t.output)} salida, ${whole(t.cache_read)} leídos de caché${written ? `, ${whole(written)} escritos en caché` : ""}` : "no disponible"}`, `Tiempo: ${span(c.seconds)}`,
    `Contexto máximo: ${whole(c.context_max_tokens)} tokens${window}`, `Consultas: ${queries || "sin registro"}`, ...(top && total(t) ? [`Mayor consumo: ${top.name} (${Math.round((100 * total(top)) / total(t))} %)`] : []), ...(c.complete ? [] : ["Falta el último mensaje"]),
  ].join(" | ");
}

type Stop = { session_id?: string; transcript_path?: string | null; last_assistant_message?: string; context_window?: { context_window_size?: number }; background_tasks?: { status?: string }[] };

function describe(id: string, meta: Meta): Pick<Cost, "kind" | "type" | "case" | "confidence"> {
  const saved: Case | undefined = allCases().find((c) => c.evidence === id);
  return { kind: meta.kind ?? "diagnóstico", type: saved?.type ?? (meta.kind === "revisión" ? "revisión" : "sin caso"), case: saved?.id, confidence: saved?.confidence as string | undefined };
}

export function costHook(event: Stop): string {
  const source = inCodex() ? event.session_id : event.transcript_path;
  if (!event.session_id || !source || !readConfig().org) return "";
  const own = evidences().filter(({ meta }) => meta.session === event.session_id && meta.org === readConfig().org);
  if (!own.length) return "";
  try {
    const shown = settle(event as Stop & { session_id: string }, source, own);
    return shown ? JSON.stringify({ systemMessage: shown }) : "";
  } catch (error) {
    return JSON.stringify({ systemMessage: `No se pudo medir el consumo: ${(error as Error).message.split("\n")[0]}. El diagnóstico no cambia` });
  }
}

function settle(event: Stop & { session_id: string }, source: string, own: ReturnType<typeof evidences>): string {
  const done = new Set<number>();
  let shown = "";
  for (const { id, meta } of own.sort((a, b) => b.meta.at! - a.meta.at!)) {
    const reading = (inCodex() ? codex : claudeCode).read(source, meta.at!);
    if (!reading || done.has(reading.from)) continue;
    done.add(reading.from);
    const complete = !reading.open || !event.last_assistant_message || reading.last_text === undefined || reading.last_text.trim() === event.last_assistant_message.trim();
    const cost: Cost = {
      schema_version: 1, evidence: id, org: meta.org!, team: meta.team, flow: meta.flow, ...describe(id, meta), at: new Date(reading.from).toISOString(), complete,
      ...compute(reading, calls(event.session_id, reading.from, reading.open ? Date.now() : reading.to)), context_window_tokens: event.context_window?.context_window_size,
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
  const { tokens, seconds, models, environment } = cost;
  writeCase({ ...saved, cost: { tokens, seconds, models, environment } });
  const file = join(caseDir(id), "diagnostico.md");
  if (existsSync(file)) writeFileSync(file, `${readFileSync(file, "utf8").replace(/\n## (Costo|Consumo)\n[\s\S]*$/, "").trimEnd()}\n\n## Consumo\n\n${line(cost)}\n`);
}

function records(): Cost[] {
  const dir = history();
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Cost).sort((a, b) => a.at.localeCompare(b.at)) : [];
}

const groups: Record<string, (c: Cost, zone: string) => { name: string; tokens: Tokens }[]> = {
  tipo: (c) => [{ name: c.type, tokens: c.tokens }], equipo: (c) => [{ name: c.team ?? "", tokens: c.tokens }], modelo: (c) => c.models.map((m) => ({ name: m.name, tokens: m })), mes: (c, zone) => [{ name: local(c.at, zone).slice(0, 7), tokens: c.tokens }], entorno: (c) => [{ name: c.environment, tokens: c.tokens }],
};

export function costCommand(args: string[]): string {
  const option = { type: "string" } as const;
  const { values, positionals: [verb = "last", name] } = parseArgs({ args, allowPositionals: true, options: { by: { type: "string", default: "tipo" }, from: option, to: option } });
  const all = records();
  if (verb === "last" || verb === "show") {
    const found = verb === "show" ? all.find((c) => c.evidence === name || c.case === name) : all.at(-1);
    if (!found) throw new UserError(verb === "show" ? `No hay consumo registrado de '${name ?? ""}'` : "Todavía no hay consumos registrados");
    return `${line(found)}\n\n${stringify(found, { lineWidth: 0 }).trimEnd()}`;
  }
  if (verb !== "summary") throw new UserError("Usa cost [last], cost show <caso o evidencia> o cost summary");
  const group = groups[values.by];
  if (!group) throw new UserError(`--by lleva ${Object.keys(groups).join(", ")}`);
  const zone = loadOrg().timezone as string;
  const status = new Map(allCases().map((c) => [c.id, c.status]));
  const shown = all.filter((c) => (!values.from || c.at >= new Date(values.from).toISOString()) && (!values.to || c.at <= new Date(values.to).toISOString()));
  const rows = Object.entries(Object.groupBy(shown.flatMap((c) => group(c, zone).map((part) => ({ ...part, c }))), (part) => part.name)).map(([name, own]) => {
    const t = own!.map((part) => part.tokens).reduce<Tokens>(add, none);
    return {
      [values.by]: name, diagnosticos: own!.length, aprobados: own!.filter(({ c }) => ["aprobado", "corregido"].includes(status.get(c.case ?? "") ?? "")).length, entrada: t.input, salida: t.output, cache_leida: t.cache_read, cache_escrita_5m: t.cache_write_5m, cache_escrita_1h: t.cache_write_1h,
      minutos_promedio: own!.reduce((n, { c }) => n + c.seconds, 0) / own!.length / 60, gib: own!.flatMap(({ c }) => c.sources).reduce((n, s) => n + (s.gib ?? 0), 0),
    };
  });
  return rows.length ? csv(rows, Object.keys(rows[0])) : "No hay diagnósticos en ese periodo";
}
