import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { assess } from "./assess.ts";
import { csv, local, measure, readWindow, setting, shift, tally, type Params } from "./ask.ts";
import { allCases } from "./cases.ts";
import { causes, slowProviders, type Measures } from "./causes.ts";
import { evidenceDir, root, sectionsOf, type Meta } from "./evidence-store.ts";
import { facts, type Suspect } from "./facts.ts";
import { slug, UserError } from "./home.ts";
import { target, type Org, type Team } from "./manifest.ts";
import { edgeOnly, language, network, telemetry } from "./modules.ts";
import { edge, type Edge, type Services } from "./network/edge.ts";
import { gapLines, type Gap } from "./network/port.ts";
import { recordNetwork } from "./network/recorded.ts";
import { fingerprint, similar } from "./similar.ts";
import { recorder } from "./telemetry/recorded.ts";
import { session } from "./usage.ts";
import { operations, segments, cast, type OperationName, type Row, type Telemetry, type Window } from "./telemetry/port.ts";
import { actors, bypassSignals, type AttackSignal, type Probe } from "./triage.ts";

const number = (value: unknown) => Number(value ?? 0);
const quarter = 15 * 60_000;
const hour = 3_600_000;
const lifetime = 7 * 86_400_000;

export function onsets(timeline: Row[]): Row[] {
  return Object.values(Object.groupBy(timeline, (r) => String(r.service))).flatMap((rows) => {
    const usual = rows!.map((r) => number(r.p95_ms)).sort((a, b) => a - b)[Math.floor(rows!.length / 4)];
    const first = rows!.find((r) => (number(r.failed) >= 5 && number(r.failed) >= number(r.total) * 0.05) || (number(r.p95_ms) >= 1000 && number(r.p95_ms) > usual * 2.5));
    const peak = Math.max(...rows!.map((r) => number(r.p95_ms)));
    return first ? [{ since: first.time, service: first.service, failed: first.failed, total: first.total, p95_ms: first.p95_ms, usual_p95_ms: usual, peak_p95_ms: peak }] : [];
  }).sort((a, b) => String(a.since).localeCompare(String(b.since)));
}

const stop = "SIGUIENTE PASO: entrega el veredicto corto de «incidente medido: no» y termina. Los errores de esta evidencia son menores y no degradaron ningún servicio: menciónalos en una nota. No lances agentes, no dibujes y no propongas una solución.";

const fragment = (signature: unknown) => String(signature).split(/[#"\\]/).map((t) => t.trim()).sort((a, b) => b.length - a.length)[0].slice(0, 60);

export const digest: Partial<Record<OperationName, (rows: Row[]) => Row[]>> = {
  health: (rows) => rows.filter((r) => number(r.failed) > 0 || number(r.p95_ms) >= 1000).slice(0, 12),
  outbound: slowProviders,
  "error-signatures": (rows) => rows.filter((r) => r.state !== "habitual").slice(0, 10),
  "failed-endpoints": (rows) => rows.slice(0, 8),
  exceptions: (rows) => rows.slice(0, 6),
  resources: (rows) => rows.filter((r) => number(r.memory_pct) >= 85 || number(r.cpu_pct) >= 90 || number(r.restarts) > 0),
  "cluster-changes": (rows) => rows.slice(0, 8),
  events: (rows) => rows.slice(0, 10),
  deployments: (rows) => rows.filter((r) => rows.filter((o) => o.service === r.service).length > 1),
  routes: (rows) => rows.filter((r) => number(r.total) > number(r.base) * 3).slice(0, 6),
  clients: (rows) => rows.slice(0, 5),
  probing: (rows) => [...rows].sort((a, b) => Number(b.kind === "bypass") - Number(a.kind === "bypass") || number(b.total) - number(a.total)).slice(0, 12),
  trail: (rows) => rows.slice(0, 15),
  "legit-impact": (rows) => rows.slice(0, 12),
};

function show(id: string, section?: string): string {
  const dir = evidenceDir(id);
  const file = join(dir, `${section ? slug(section, "la sección") : "resumen"}.txt`);
  if (!existsSync(file)) throw new UserError(`Esa evidencia no tiene la sección '${section}'. Tiene: ${sectionsOf(dir)}`);
  return readFileSync(file, "utf8").trimEnd();
}

export const seen = (past: Row[]) => (past.length ? [`## casos parecidos ya revisados. Son hipótesis: compruébalas con los datos de esta ventana. wrong_before es una causa que se propuso y no era\n${csv(past, Object.keys(past[0]))}`] : []);

export type Take = (operation: OperationName, params: Params, period?: Window, name?: string, days?: number) => Promise<Row[]>;

export function record(inner: Telemetry, context: ReturnType<typeof setting>, window: Window, flow?: string, kind = "diagnóstico") {
  const id = `${new Date().toISOString().slice(0, 16).replace(/\D/g, "")}-${randomBytes(2).toString("hex")}`;
  const dir = join(root, id);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const source = recorder(inner, join(dir, "operations"));
  for (const old of readdirSync(root).map((f) => join(root, f))) if (Date.now() - statSync(old).mtimeMs > lifetime) rmSync(old, { recursive: true, force: true });
  const save = (name: string, text: string) => writeFileSync(join(dir, `${name}.txt`), `${text}\n`, { mode: 0o600 });
  const missing: string[] = [];
  const cost = { gb: 0 };
  const gaps: Gap[] = [];
  const at = Date.now();
  const take: Take = async (operation, params, period = window, name = operation, days = 1) => {
    if (!source.supports(operation)) {
      missing.push(`${name}: no disponible en esta organización`);
      return [];
    }
    try {
      const { rows, scanned_gb, incomplete } = await measure(source, context, operation, params, period, days);
      cost.gb += scanned_gb;
      if (incomplete) missing.push(`${name}: incompleta, llegó al tope de escaneo`);
      save(name, csv(rows, Object.keys(operations[operation].columns)));
      return rows;
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      missing.push(`${name}: ${error.message.slice(0, 160)}`);
      return [];
    }
  };
  const finish = (text: string, marks: string[], started?: string): string => {
    const meta: Meta = { ...window, team: context.team.team, flow, gb: Math.round(cost.gb * 10) / 10, started, fingerprint: marks, missing: [...new Set(missing)], org: context.org.org, session: session(), at, end: Date.now(), kind, attack: marks.some((m) => m.startsWith("ataque @")), gaps };
    writeFileSync(join(dir, "meta.json"), JSON.stringify(meta), { mode: 0o600 });
    save("resumen", text);
    return text;
  };
  const alike = (marks: string[]) => similar(marks, allCases()).catch((error) => {
    missing.push(`casos parecidos: ${(error as Error).message.slice(0, 160)}`);
    return [];
  });
  const border = async (seen: Promise<Services>): Promise<Edge | undefined> => {
    const net = network(context.org, { fresh: true });
    if (!net) return;
    const found = await edge(process.env.OPS_COPILOT_CASE ? net : recordNetwork(net, join(dir, "operations")), window, shift(window, 1), seen);
    gaps.push(...found.gaps);
    missing.push(...gapLines(found.gaps.filter((g) => !g.alternative && g.why !== "muestreo")).map((l) => `red, ${l}`));
    for (const [title, rows] of found.sections) save(title.replace(/[^\p{L}]+/gu, "-"), csv(rows, Object.keys(rows[0])));
    return found;
  };
  return { id, dir, source, save, missing, cost, take, finish, alike, border };
}

export function aligned({ from, to }: Window, minutes: number): Window[] {
  const [start, end, step, edge] = [Date.parse(from), Date.parse(to), minutes * 60_000, 10 * 60_000];
  const cuts = Array.from({ length: Math.ceil((end - start) / step) + 1 }, (_, i) => (Math.floor(start / step) + i) * step).filter((time) => time - start >= edge && end - time >= edge);
  const limits = [start, ...cuts, end].map((time) => new Date(time).toISOString());
  return limits.slice(1).map((limit, i) => ({ from: limits[i], to: limit }));
}

export function slices({ from, to }: Window, minutes: number): Window[] {
  const [start, end, step] = [Date.parse(from), Date.parse(to), minutes * 60_000];
  return Array.from({ length: Math.ceil((end - start) / step) }, (_, i) => ({ from: new Date(start + i * step).toISOString(), to: new Date(Math.min(end, start + (i + 1) * step)).toISOString() }));
}

export const exposed = (org: Org, team: Team) => (service: string) => {
  const suffix = org.naming?.workload_suffix ?? "";
  const name = suffix && service.endsWith(suffix) ? service.slice(0, -suffix.length) : service;
  const layers = org.entry_layers ?? [];
  return name === org.security?.auth_workload || team.services.some((s) => s.name === name && layers.includes(s.layer as string)) || name.split("-").some((part) => layers.includes(part));
};

export const zonesOf = (org: Org, service: string) => org.modules.network?.config.zones.filter((z) => z.services?.includes(service)).map((z) => z.name) ?? [];

export function borderText(found: Edge | undefined, zone: string): string[] {
  if (!found) return [];
  return [
    [`## borde de red`, `estado: ${found.state} (confianza ${found.confidence})`, `motivo: ${found.reason}`, `cruce con los servicios: ${found.link}`, "Lo detenido en el borde no aparece en los servicios: no es una contradicción. Un evento no es una petición.", ...(found.gaps.length ? [`límites: ${gapLines(found.gaps).join("; ")}`] : [])].join("\n"),
    ...(found.events.length ? [`## línea de tiempo, borde y servicios\n${csv(found.events.map((e) => ({ ...e, time: local(e.time, zone) })), ["time", "source", "kind", "what"])}`] : []),
    ...found.sections.map(([title, rows]) => `## ${title}\n${csv(rows, Object.keys(rows[0]))}`),
  ];
}

export function activity(rows: Row[], from: string, to: string, zone: string): Row[] {
  const active = rows.filter((r) => number(r.total) > 0).map((r) => Date.parse(String(r.time))).sort((a, b) => a - b);
  if (!active.length) return [];
  const at = (time: number) => local(new Date(time).toISOString(), zone);
  const margin = 10 * 60_000;
  const pauses = active.slice(1).flatMap((time, i) => (time - active[i] > margin ? [`${at(active[i])} a ${at(time)}`] : []));
  return [{
    first: at(active[0]), last: at(active.at(-1)!), total: rows.reduce((n, r) => n + number(r.total), 0),
    start: active[0] - Date.parse(from) < margin ? "no se vio el inicio: puede haber empezado antes" : "confirmado: no hay actividad previa en el periodo revisado",
    end: Date.parse(to) - active.at(-1)! < margin ? (Date.now() - Date.parse(to) < margin ? "sigue activo" : "no se vio el final: puede haber seguido") : "se detuvo; la causa no está confirmada",
    pauses: pauses.join("; ") || "ninguna",
    reviewed: `${local(from, zone)} a ${local(to, zone)}`,
  }];
}

export const status = (followed: [string, Row[]][]) => followed.filter(([title]) => title.startsWith("actividad real")).flatMap(([title, [seen]]) => (seen ? [`estado del ataque${title.slice(title.lastIndexOf(" "))}${seen.client ? `, cliente ${seen.client}` : ""}: ${String(seen.end).toUpperCase()}. Primer request ${seen.first}, último ${seen.last}, pausas: ${seen.pauses}`] : []));

export const firstSeen = (followed: [string, Row[]][]) => {
  const times = followed.filter(([title]) => title.startsWith("actividad real")).flatMap(([, rows]) => rows.map((r) => Date.parse(String(r.first))));
  return times.length ? new Date(Math.min(...times)).toISOString() : undefined;
};

export async function follow(attack: AttackSignal, i: number, take: Take, window: Window, attacked: string, zone: string): Promise<[string, Row[]][]> {
  const [client] = attack.client ? [{ client: attack.client, samples: attack.samples, total: attack.total, base: attack.base, ok: attack.ok, s4xx: attack.s4xx, s5xx: attack.s5xx, ips: attack.ips }] : await take("clients", { services: attacked }, window, `clients-${i + 1}`);
  if (!client) return [[`cliente nuevo en ${attacked}`, []]];
  const marker = String(client.client);
  const from = new Date(Date.parse(window.from) - 3 * hour).toISOString();
  const to = new Date(Math.min(Date.now(), Date.parse(window.to) + 3 * hour)).toISOString();
  const spans = await Promise.all([
    take("timeline", { services: attacked, client: marker }, { from, to: window.from }, `actividad-antes-${i + 1}`),
    take("timeline", { services: attacked, client: marker }, { from: window.from, to }, `actividad-${i + 1}`),
  ]);
  const active: Row[] = activity(spans.flat(), from, to, zone).map((r) => ({ client: marker, ...r }));
  const range = active.length ? { from: String(active[0].first), to: new Date(Math.min(Date.now(), Date.parse(String(active[0].last)) + 5 * 60_000)).toISOString() } : window;
  const wider = Date.parse(range.from) - 2 * quarter;
  const around = { from: new Date(wider).toISOString(), to: new Date(Math.min(Date.now(), Date.parse(range.to) + 2 * quarter, wider + 6 * hour)).toISOString() };
  const [impact, trail, usual] = await Promise.all([
    take("legit-impact", { services: attacked, client: marker }, around, `legit-impact-${i + 1}`),
    take("trail", { client: marker }, range, `trail-${i + 1}`),
    take("trail", { client: marker }, shift(range, 1), `trail-dia-anterior-${i + 1}`),
  ]);
  const before = (r: Row) => number(usual.find((u) => u.service === r.service && u.method === r.method && u.route === r.route)?.total);
  return [
    [`cliente nuevo en ${attacked}`, [client]],
    [`actividad real de ese cliente en ${attacked}`, active],
    ["todo lo que tocó ese cliente en su actividad real. day_before es lo que hizo ese mismo User-Agent un día antes: si ya usaba la ruta, son clientes reales", digest.trail!(trail.map((r) => ({ ...r, day_before: before(r) })))],
    ["efecto en el resto de clientes", digest["legit-impact"]!(impact)],
  ];
}

export async function evidence(args: string[]): Promise<string> {
  const option = { type: "string" } as const;
  const { values } = parseArgs({ args, options: { flow: option, services: option, from: option, to: option, id: option, section: option } });
  if (values.id) return show(values.id, values.section);
  const context = setting();
  const { org, team, budgets } = context;
  const flow = values.flow ? team.flows[values.flow] : undefined;
  if (values.flow && !flow) throw new UserError(`No existe el flujo '${values.flow}'. Flujos: ${Object.keys(team.flows).join(", ")}`);
  const named = [...(flow?.hops ?? []), ...(flow?.side_deps ?? []), ...(values.services?.split(",").map((s) => s.trim()) ?? [])].filter(Boolean);
  if (!named.length) throw new UserError("Indica --flow o --services");
  const window = readWindow(values.from, values.to, budgets.max_window);
  const zone = org.timezone as string;
  const { id, dir, source, save, missing, cost, take, finish, alike, border } = record(telemetry(org), context, window, values.flow);
  let tell: (seen: Services) => void;
  const bordering = border(new Promise<Services>((done) => (tell = done)));

  const middle = (Date.parse(window.from) + Date.parse(window.to)) / 2;
  const short = Date.parse(window.to) - Date.parse(window.from) <= quarter ? window : { from: new Date(middle - quarter / 2).toISOString(), to: new Date(middle + quarter / 2).toISOString() };
  const [judged, found] = await Promise.all([
    assess(source, window, budgets.scan_limit_gb, zone).catch((error) => {
      if (!(error instanceof UserError)) throw error;
      missing.push(`triage: ${error.message}`);
      return undefined;
    }),
    take("flow-services", { services: named[0] }, short),
  ]);
  if (judged) cost.gb += judged.scanned_gb;
  const suffix = org.naming?.workload_suffix ?? "";
  const plain = (name: unknown) => (suffix && String(name).endsWith(suffix) ? String(name).slice(0, -suffix.length) : String(name));
  const discovered = found.map((r) => plain(r.service));
  const services = [...new Set([...named, ...discovered])].slice(0, 30).join(",");
  const names: OperationName[] = ["timeline", "health", "outbound", "error-signatures", "failed-endpoints", "exceptions", "events", "resources", "cluster-changes", "deployments"];
  const quiet: OperationName[] = ["pool-wait", "queues", "runtime", "network", "nodes"];
  const inward: OperationName[] = ["routes", "clients"];
  const entry = team.services.filter((s) => services.split(",").includes(s.name) && org.entry_layers?.includes(s.layer as string)).map((s) => s.name).concat(discovered.filter((name) => name === org.security?.auth_workload)).join(",");
  const before = { from: new Date(Date.parse(window.from) - 2 * quarter).toISOString(), to: window.to };
  const [traffic, ...taken] = await Promise.all([
    take("traffic", {}, before),
    ...[...names, ...quiet].map(async (name) => [name, await take(name, name === "nodes" ? {} : { services })] as const),
    ...inward.map(async (name) => [name, entry ? await take(name, { services: entry }) : []] as const),
    Promise.all(slices(window, 60).map((part, i, { length }) => take("probing", {}, part, length > 1 ? `probing-${i + 1}` : "probing"))).then((all) => ["probing", all.flat()] as const),
  ]);
  const measured = new Map<OperationName, Row[]>(taken);
  save("probing", csv(measured.get("probing")!, Object.keys(operations.probing.columns)));
  const bypass = bypassSignals(measured.get("probing") as Probe[], exposed(org, team)).slice(0, 1);
  const attacks = [...(judged?.report.attacks ?? []).slice(0, 2), ...bypass];
  if (measured.get("queues")!.some((r) => number(r.base) >= 50 && number(r.total) < number(r.base) * 0.3)) {
    const week = await take("queues", { services }, window, "queues-7", 7);
    const usual = (r: Row) => number(week.find((w) => w.queue === r.queue && w.role === r.role && w.service === r.service)?.base);
    measured.set("queues", measured.get("queues")!.map((r) => ({ ...r, base: Math.min(number(r.base), usual(r)) })));
  }
  const providers = Object.fromEntries(await Promise.all(slowProviders(measured.get("outbound")!).filter((r) => String(r.destination).includes(".")).slice(0, 3).map(async (r, i) =>
    [`${r.service} ${r.destination}`, await take("outbound-timeline", { services: plain(r.service), text: String(r.destination) }, before, `outbound-timeline-${i + 1}`)])));
  const started = onsets(measured.get("timeline")!);
  const spoken = language(target(named[0], team, org).stack);
  const candidates = causes({ ...(Object.fromEntries(measured) as unknown as Measures), traffic, dependencies: judged?.report.slow_dependencies ?? [], attacks: judged?.report.attacks ?? [], providers, onset: started[0] && String(started[0].since) }, spoken.failures);
  for (const a of bypass) candidates.push({ type: "ataque", role: "origen posible", where: `${a.service}, ${a.endpoint}`, evidence: a.reasons.join("; "), discard_if: "la falla empezó antes o no sigue su volumen: son dos problemas distintos. También, si es una prueba de seguridad autorizada" });
  const sections: [string, Row[]][] = [
    ["qué se degradó primero", started],
    ...[...names.slice(1), ...inward, "probing" as const].map((name): [string, Row[]] => [name, digest[name]!(measured.get(name)!)]),
  ];

  const top = digest["error-signatures"]!(measured.get("error-signatures")!).slice(0, 3);
  const samples = await Promise.all(top.map((r, i) => take("log-samples", { services: plain(r.service), text: fragment(r.signature) }, window, `log-samples-${i + 1}`)));
  sections.push(["muestra de cada error", samples.flatMap((rows) => rows.slice(0, 1)).map((r) => ({ service: r.service, trace: r.trace, content: String(r.content).slice(0, 700) }))]);

  const fresh = measured.get("error-signatures")!.filter((r) => r.state === "nueva" && number(r.total) >= 10).slice(0, 5);
  if (fresh.length && source.supports("affected")) {
    const failing = measured.get("health")!.filter((r) => number(r.failed) >= 10).map((r) => plain(r.service)).filter((s) => named.includes(s));
    const where = [...new Set([...fresh.map((r) => plain(r.service)), ...failing])].join(",");
    try {
      const { result, scanned_gb } = await measure(source, { org, team, budgets }, "affected", { services: where, text: fresh.map((r) => fragment(r.signature)).join(" || ") }, window);
      cost.gb += scanned_gb;
      sections.push(["personas afectadas, mínimo, por los errores nuevos", tally(segments(cast(result.rows, operations.affected.columns)))]);
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      missing.push(`affected: ${error.message.slice(0, 160)}`);
    }
  }

  const followed = (await Promise.all(attacks.flatMap(actors).map((attack, i) => follow(attack, i, take, window, plain(attack.service), zone)))).flat();
  sections.push(...followed);

  const [attack] = attacks;
  const rows = (title: string) => followed.find(([t]) => t.startsWith(title))?.[1][0];
  tell!({
    attacks, measured: judged !== undefined, onset: started[0] && String(started[0].since), started: firstSeen(followed), client: rows("cliente nuevo") && String(rows("cliente nuevo")!.client),
    route: attack && !attack.client ? (measured.get("routes")!.find((r) => r.service === attack.service)?.route as string | undefined) : undefined, zones: attack ? zonesOf(org, plain(attack.service)) : [],
    find: attack && source.supports("log-samples") ? async (ray) => (await take("log-samples", { services: plain(attack.service), text: ray }, window, "cruce-ray")).length > 0 : undefined,
  });
  const atEdge = await bordering;
  if (atEdge?.cause) candidates.unshift({ type: "ataque", role: "origen posible", ...atEdge.cause, discard_if: "es una campaña o un cliente legítimo que creció" });
  else if (attack && org.modules.network && !atEdge) missing.push("red: el borde no se consultó, porque el módulo está apagado en este equipo. No prueba nada sobre lo que se bloqueó");

  const incident = Boolean(started.length || attacks.length || candidates.some((c) => c.role === "origen posible"));
  const calm = !incident && judged !== undefined;
  const callers = attacks.length ? [] : slowProviders(measured.get("outbound")!).filter((r) => String(r.destination).includes(".")).slice(0, 1).map((r) => plain(r.service));
  const suspects = [...new Set([...attacks.map((a) => plain(a.service)), ...callers, ...started.map((r) => plain(r.service))])].slice(0, 3).map((service): Suspect => ({
    service,
    version: measured.get("deployments")!.filter((r) => plain(r.service) === service).map((r) => String(r.version)).at(-1),
    samples: samples.flat().filter((r) => plain(r.service) === service).map((r) => String(r.content)),
    route: attacks.find((a) => !a.client && plain(a.service) === service)?.endpoint,
  }));
  if (process.env.OPS_COPILOT_CASE) missing.push("código: no se lee al repetir un caso");
  else if (incident && org.modules.code && suspects.length) {
    const { text, missing: unread } = await facts(org, team, suspects);
    missing.push(...unread);
    if (text) save("codigo", text);
  }

  const marks = fingerprint(candidates, fresh.map((r) => ({ service: plain(r.service), text: fragment(r.signature) })));
  const past = incident ? await alike(marks) : [];

  const known = new Set(team.services.map((s) => s.name));
  const strangers = discovered.filter((name) => !known.has(name));
  if (strangers.length) sections.push(["dueño de servicios fuera del equipo", await take("owner", { services: strangers.join(",") })]);
  const drift = { discovered_outside_flow: discovered.filter((name) => !named.includes(name)), hops_without_traffic: found.length ? (flow?.hops ?? []).filter((h) => !discovered.includes(h)) : undefined };

  const text = [
    `evidencia ${id} | ${local(window.from, zone)} a ${local(window.to, zone)} | GB: ${cost.gb.toFixed(1)}`,
    `incidente medido: ${incident ? (atEdge?.state === "contenido en el borde" ? "sí, en el borde. No llegó a los servicios" : "sí") : edgeOnly(org) ? "no en el borde. Los servicios no se midieron: este equipo solo tiene red" : judged ? "no. Ningún servicio se degradó y ninguna regla encontró una causa en esta ventana" : "no se sabe. El triage falló: no se puede descartar un ataque"}`,
    ...status(followed),
    ...(calm ? [stop] : []),
    `## triage\n${judged ? stringify(bypass.length ? { ...judged.report, result: judged.report.result === "mixto" ? "mixto" : "ataque", attacks: [...judged.report.attacks, ...bypass] } : judged.report, { lineWidth: 0 }).trimEnd() : "no se pudo medir"}`,
    `## causas candidatas\n${candidates.length ? stringify(candidates, { lineWidth: 0 }).trimEnd() : "ninguna regla encontró una causa: busca en los errores y en las trazas"}`,
    ...seen(past),
    ...borderText(atEdge, zone),
    ...sections.filter(([, rows]) => rows.length).map(([title, rows]) => `## ${title}\n${csv(rows, Object.keys(rows[0]))}`),
    `## revisado y sin nada anómalo\n${sections.filter(([, rows]) => !rows.length).map(([title]) => title).join(", ") || "nada"}`,
    `## deriva\n${stringify(drift, { lineWidth: 0 }).trimEnd()}`,
    `## no medido\n${missing.join("\n") || "nada"}`,
    `Solo aparece lo anómalo. Tabla completa: evidence --id ${id} --section <sección>. Secciones: ${sectionsOf(dir)}`,
    ...(calm ? [stop] : []),
  ].join("\n\n");
  return finish(text, marks, started[0] && local(String(started[0].since), zone));
}
