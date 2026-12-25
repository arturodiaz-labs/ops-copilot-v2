import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { assess } from "./assess.ts";
import { csv, latest, local, readWindow, setting, shift, type Params } from "./ask.ts";
import { sectionsOf } from "./evidence-store.ts";
import { aligned, borderText, digest, exposed, firstSeen, follow, record, seen, status, zonesOf } from "./evidence.ts";
import { UserError } from "./home.ts";
import { telemetry } from "./modules.ts";
import { fingerprint } from "./similar.ts";
import { acceptedCredential, operations, type OperationName, type Row, type Window } from "./telemetry/port.ts";
import { actors, bypassSignals, traversed, type AttackSignal, type Probe } from "./triage.ts";

const number = (value: unknown) => Number(value ?? 0);
const lookback = 3 * 3_600_000;

export function verdict(attacks: AttackSignal[], missing: string[], edge?: string, suspicions: string[] = []): string {
  if (attacks.length) return "ATAQUE";
  if (edge === "contenido en el borde") return "ATAQUE, contenido en el borde. No llegó a los servicios";
  if (edge === "llegó al origen") return "SOSPECHOSO: el borde dejó pasar un pico que los servicios no muestran como ataque";
  if (suspicions.length) return `SOSPECHOSO: ${suspicions.join("; ")}`;
  if (missing.length) return "NO REVISADO, salvo que una sección muestre un ataque";
  return "SIN SEÑALES, salvo que una sección muestre algo distinto de escaneos rechazados o errores del tráfico legítimo";
}

export function authChanges(rows: Row[]): Row[] {
  const accepted = rows.filter((r) => r.reason === acceptedCredential);
  const others = rows.filter((r) => r.reason !== acceptedCredential);
  const loud = others.filter((r) => number(r.total) >= 20 && number(r.total) > number(r.base) * 2);
  const rare = others.filter((r) => number(r.total) < 20 && !number(r.base));
  return [...accepted, ...loud, ...rare].slice(0, 30);
}

const greatest = ["ips", "routes", "agents"];
const identity = { routes: ["service", "method", "route"], clients: ["client"], "auth-errors": ["type", "client", "reason"], probing: ["service", "kind", "status", "client"] };
const same = (keys: string[], a: Row) => (b: Row) => keys.every((k) => a[k] === b[k]);

export function merged(rows: Row[], keys: string[]): Row[] {
  const join = (a: Row, b: Row): Row => Object.fromEntries(Object.entries(a).map(([k, value]) => {
    if (keys.includes(k)) return [k, value];
    if (k === "examples") return [k, [...new Set(`${value} ${b[k]}`.split(" "))].slice(0, 10).join(" ")];
    if (typeof value !== "number") return [k, value];
    return [k, greatest.includes(k) ? Math.max(value, number(b[k])) : value + number(b[k])];
  }));
  return Object.values(Object.groupBy(rows, (r) => JSON.stringify(keys.map((k) => r[k])))).map((group) => group!.reduce(join)).sort((a, b) => number(b.total) - number(a.total));
}

export function suspects(clients: Row[]): Row[] {
  const fresh = (r: Row) => number(r.base) <= number(r.total) * 0.02;
  const rejected = clients.filter((r) => fresh(r) && number(r.s4xx) >= number(r.total) * 0.5).sort((a, b) => number(b.s4xx) - number(a.s4xx)).slice(0, 5);
  const others = clients.filter((r) => !rejected.includes(r)).sort((a, b) => Number(fresh(b)) - Number(fresh(a)) || number(b.total) - number(a.total));
  return [...rejected, ...others].slice(0, 8);
}

export function covering(odd: Row[], found: Row[][], keys: string[], limit: number): (number | undefined)[] {
  const totals = odd.map((r) => found.map((rows) => number(rows.find(same(keys, r))?.total)));
  const strong = totals.map((own) => own.map((total) => total > 0 && total >= Math.max(...own) / 2));
  const chosen: number[] = [];
  const part = (n: number) => chosen.find((i) => strong[n][i]);
  while (chosen.length < limit) {
    const gains = found.map((_, i) => odd.filter((_, n) => part(n) === undefined && strong[n][i]).length);
    const best = gains.indexOf(Math.max(...gains));
    if (!gains[best]) break;
    chosen.push(best);
  }
  return odd.map((_, n) => part(n));
}

async function batches<T, R>(items: T[], size: number, work: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const done: R[] = [];
  for (let i = 0; i < items.length; i += size) done.push(...(await Promise.all(items.slice(i, i + size).map((item, j) => work(item, i + j)))));
  return done;
}

export async function scan(args: string[]): Promise<string> {
  const option = { type: "string" } as const;
  const { values } = parseArgs({ args, options: { from: option, to: option } });
  const context = setting();
  const { org, team, budgets } = context;
  const window = values.from || values.to ? readWindow(values.from, values.to, budgets.max_window) : latest(budgets.max_window);
  const zone = org.timezone as string;
  const { id, dir, source, save, missing, cost, take, finish, alike, border } = record(telemetry(org), context, window, undefined, "revisión");
  const suffix = org.naming?.workload_suffix ?? "";
  const plain = (name: string) => (suffix && name.endsWith(suffix) ? name.slice(0, -suffix.length) : name);
  const entry = [...team.services.filter((s) => org.entry_layers?.includes(s.layer as string)).map((s) => s.name), ...(org.security?.auth_workload ? [org.security.auth_workload] : [])].join(",");

  const judge = async () => (await batches(aligned(window, 30), 4, (part) => assess(source, part, budgets.scan_limit_gb, zone).then(({ report, scanned_gb }) => {
    cost.gb += scanned_gb;
    return [report];
  }).catch((error) => {
    if (!(error instanceof UserError)) throw error;
    missing.push(`triage desde ${local(part.from, zone)}: ${error.message}`);
    return [];
  }))).flat();

  type Parts = { parts: Window[]; found: Row[][] };
  const divided = async (name: OperationName, params: Params, parts: Window[], size = 3): Promise<Parts> => ({ parts, found: await batches(parts, size, (part, i) => take(name, params, part, `${name}-${i + 1}`)) });
  const nowhere: Parts = { parts: [], found: [] };
  const before: Window = { from: new Date(Date.parse(window.from) - lookback).toISOString(), to: window.from };
  const hours = [...aligned(before, 60), ...aligned(window, 60)];
  const blocks = aligned(window, 120);
  const failed = (name: string) => missing.some((m) => m.startsWith(`${name}:`));

  const comparable = { routes: 3, clients: 3, "auth-errors": 4, probing: 4 };
  const servicesOf = (rows: Row[]) => [...new Set(rows.map((r) => plain(String(r.service))))].join(",");

  async function lastWeek(name: "routes" | "clients" | "auth-errors", odd: Row[], params: (own: Row[]) => Params, measured: Parts): Promise<Row[]> {
    if (!weekly || !odd.length) return odd.map((r) => ({ ...r, usual_week_before: "sin comparar" }));
    const parts = covering(odd, measured.found, identity[name], comparable[name]);
    const week = new Map(await Promise.all([...new Set(parts)].filter((i) => i !== undefined).map(async (i) => [i, await take(name, params(odd.filter((_, n) => parts[n] === i)), measured.parts[i], `comparacion-${name}-${i + 1}`, 7)] as const)));
    return odd.map((r, n) => {
      const i = parts[n];
      if (i === undefined || failed(`comparacion-${name}-${i + 1}`)) return { ...r, usual_week_before: "sin comparar" };
      const row = week.get(i)!.find(same(identity[name], r));
      return { ...r, usual_week_before: !row || number(row.total) <= number(row.base) * 2 ? "sí" : "no" };
    });
  }

  async function otherDays(measured: Parts): Promise<Row[]> {
    const rows = merged(measured.found.flat(), identity.probing);
    const odd = rows.filter((r) => ["bypass", "payload"].includes(String(r.kind)) && String(r.status).startsWith("2"));
    const parts = covering(odd, measured.found, identity.probing, comparable.probing);
    const days = [["day_before", 1], ...(weekly ? [["week_before", 7]] : [])] as [string, number][];
    const past = new Map(await Promise.all([...new Set(parts)].filter((i) => i !== undefined).flatMap((i) => days.map(async ([column, back]) => [`${column} ${i}`, await take("probing", { services: servicesOf(odd.filter((_, n) => parts[n] === i)) }, shift(measured.parts[i], back), `comparacion-probing-${i + 1}-${back}`)] as const))));
    const total = (r: Row, column: string, back: number) => {
      const i = parts[odd.indexOf(r)];
      const other = i === undefined ? undefined : past.get(`${column} ${i}`);
      if (!other || failed(`comparacion-probing-${i! + 1}-${back}`)) return "sin comparar";
      return other.filter(same(["service", "kind", "status"], r)).reduce((n, o) => n + number(o.total), 0);
    };
    return [...odd, ...digest.probing!(rows.filter((r) => !odd.includes(r)))].slice(0, 15).map((r) => ({ ...r, day_before: odd.includes(r) ? total(r, "day_before", 1) : "", week_before: odd.includes(r) ? total(r, "week_before", 7) : "" }));
  }

  const whole: OperationName[] = ["images", "node-access", "load-balancers", "network-spikes", "cpu-spikes"];
  const [reports, routing, visitors, probing, logins, loginsBefore, ...rest] = await Promise.all([
    judge(),
    entry ? divided("routes", { services: entry }, blocks) : nowhere,
    entry ? divided("clients", { services: entry }, blocks) : nowhere,
    divided("probing", {}, hours, 5),
    divided("auth-errors", {}, blocks),
    take("auth-errors", {}, before, "auth-errors-antes"),
    ...whole.map((name) => take(name, {})),
  ]);
  const weekly = reports.some((r) => r.compared_with.includes("7 días antes"));
  const routes = merged(routing.found.flat(), identity.routes);
  const clients = merged(visitors.found.flat(), identity.clients);
  const auth = authChanges(merged(logins.found.flat(), identity["auth-errors"]));
  for (const [name, rows] of [["routes", routes], ["clients", clients], ["auth-errors", merged(logins.found.flat(), identity["auth-errors"])]] as const) save(name, csv(rows, Object.keys(operations[name].columns)));
  const split = hours.filter((part) => part.from < window.from).length;
  const [earlier, probes] = [probing.found.slice(0, split).flat(), probing.found.slice(split).flat()] as [Probe[], Probe[]];
  const strongest = [...reports.flatMap((r) => r.attacks)].sort((a, b) => b.total - a.total);
  const surges = strongest.filter((a, i) => strongest.findIndex((o) => o.service === a.service && o.endpoint === a.endpoint) === i);
  const inside = bypassSignals(probes, exposed(org, team));
  const bypass = bypassSignals([...earlier, ...probes], exposed(org, team));
  const early = bypass.length > 0 && (!inside.length || bypassSignals(earlier, exposed(org, team)).length > 0);
  const attacks = [...surges, ...bypass];
  const accepted = (rows: Row[]) => rows.some((r) => r.reason === acceptedCredential);
  const reasons = (logins: Row[], seen: Probe[], when = "") => [...(accepted(logins) ? [`el login aceptó una credencial de cliente que no tenía permiso para esa operación${when}`] : []), ...traversed(seen).map((service) => `path traversal con respuesta correcta en ${service}${when}`)];
  const suspicions = [...reasons(auth, probes), ...reasons(loginsBefore, earlier, ", antes de la ventana")];
  const [followed, oddRoutes, oddClients, oddAuth, oddProbes] = await Promise.all([
    Promise.all([...surges.slice(0, 2), ...bypass.slice(0, 1).flatMap(actors)].map((attack, i) => follow(attack, i, take, attack.client && early ? { ...window, from: before.from } : window, plain(attack.service), zone))).then((all) => all.flat()),
    lastWeek("routes", digest.routes!(routes), (own) => ({ services: servicesOf(own) }), routing),
    lastWeek("clients", suspects(clients), () => ({ services: entry }), visitors),
    lastWeek("auth-errors", auth, () => ({}), logins),
    otherDays(probing),
  ]);
  const atEdge = await border(Promise.resolve({ attacks, measured: reports.length > 0, started: firstSeen(followed), route: attacks[0] && !attacks[0].client ? (routes.find((r) => r.service === attacks[0].service)?.route as string | undefined) : undefined, zones: attacks[0] ? zonesOf(org, plain(attacks[0].service)) : [] }));
  const slow = reports.flatMap((r) => r.slow_dependencies);
  const sections: [string, Row[]][] = [
    ...followed,
    ["routes", oddRoutes],
    ["clients", oddClients],
    ["probing, con las 3 horas anteriores", oddProbes],
    ["auth-errors", oddAuth],
    ["auth-errors antes de la ventana", authChanges(loginsBefore).slice(0, 10)],
    ...whole.map((name, i): [string, Row[]] => [name, rest[i].slice(0, 10)]),
  ];
  const marks = fingerprint(attacks.map((a) => ({ type: "ataque", role: "origen posible" as const, where: `${a.service}, ${a.endpoint}` })).concat(atEdge?.cause ? [{ type: "ataque", role: "origen posible" as const, where: atEdge.cause.where }] : []), []);
  const past = await alike(marks);
  const text = [
    `evidencia ${id} | ${local(window.from, zone)} a ${local(window.to, zone)} | GB: ${cost.gb.toFixed(1)}`,
    `resultado: ${verdict(attacks, missing.filter((m) => !m.startsWith("comparacion-")), atEdge?.state, suspicions)}`,
    `antes de la ventana, de ${local(before.from, zone)} a ${local(before.to, zone)}: ${early ? "ya había bypass" : "sin un bypass que alcance para ataque"}. Ahí se revisan el sondeo y la autenticación, no el volumen`,
    "comparación: base es un día antes. usual_week_before dice si ese nivel ya era normal hace 7 días. day_before y week_before cuentan lo mismo a esa hora en esos días. Que algo se repita no prueba que sea legítimo",
    ...status(followed),
    `revisado: ${Math.max(0, ...reports.map((r) => r.reviewed.services))} servicios y ${reports.reduce((n, r) => n + r.reviewed.requests, 0)} requests, frente a ${[...new Set(reports.flatMap((r) => r.compared_with))].join(" y ") || "nada"}`,
    `## ataques\n${attacks.length ? stringify(attacks, { lineWidth: 0 }).trimEnd() : "ninguno"}`,
    ...(slow.length ? [`## dependencias lentas\n${stringify(slow.slice(0, 3), { lineWidth: 0 }).trimEnd()}`] : []),
    ...seen(past),
    ...borderText(atEdge, zone),
    ...sections.filter(([, rows]) => rows.length).map(([title, rows]) => `## ${title}\n${csv(rows, Object.keys(rows[0]))}`),
    `## revisado y sin nada anómalo\n${sections.filter(([, rows]) => !rows.length).map(([title]) => title).join(", ") || "nada"}`,
    `## no medido\n${[...new Set(missing)].join("\n") || "nada"}`,
    `Tabla completa: evidence --id ${id} --section <sección>. Secciones: ${sectionsOf(dir)}`,
  ].join("\n\n");
  return finish(text, marks);
}
