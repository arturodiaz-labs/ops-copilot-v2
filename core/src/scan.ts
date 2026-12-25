import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { assess } from "./assess.ts";
import { csv, local, readWindow, setting } from "./ask.ts";
import { sectionsOf } from "./evidence-store.ts";
import { borderText, digest, exposed, follow, record, seen, slices, status, zonesOf } from "./evidence.ts";
import { UserError } from "./home.ts";
import { telemetry } from "./modules.ts";
import { fingerprint } from "./similar.ts";
import { acceptedCredential, type OperationName, type Row, type Window } from "./telemetry/port.ts";
import { bypassSignals, traversed, type AttackSignal, type Probe } from "./triage.ts";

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

export async function scan(args: string[]): Promise<string> {
  const option = { type: "string" } as const;
  const { values } = parseArgs({ args, options: { from: option, to: option } });
  const context = setting();
  const { org, team, budgets } = context;
  const window = readWindow(values.from, values.to, budgets.max_window);
  const zone = org.timezone as string;
  const { id, dir, source, missing, cost, take, finish, alike, border } = record(telemetry(org), context, window, undefined, "revisión");
  const suffix = org.naming?.workload_suffix ?? "";
  const plain = (name: string) => (suffix && name.endsWith(suffix) ? name.slice(0, -suffix.length) : name);
  const entry = [...team.services.filter((s) => org.entry_layers?.includes(s.layer as string)).map((s) => s.name), ...(org.security?.auth_workload ? [org.security.auth_workload] : [])].join(",");

  async function judge(): Promise<{ reports: Awaited<ReturnType<typeof assess>>["report"][] }> {
    const reports = [];
    const parts = slices(window, 30);
    for (let i = 0; i < parts.length; i += 4) {
      reports.push(...(await Promise.all(parts.slice(i, i + 4).map((part) => assess(source, part, budgets.scan_limit_gb, zone).then(({ report, scanned_gb }) => {
        cost.gb += scanned_gb;
        return [report];
      }).catch((error) => {
        if (!(error instanceof UserError)) throw error;
        missing.push(`triage desde ${local(part.from, zone)}: ${error.message}`);
        return [];
      })))).flat());
    }
    return { reports };
  }

  const whole: OperationName[] = ["auth-errors", "images", "node-access", "load-balancers", "network-spikes", "cpu-spikes"];
  const [{ reports }, routes, clients, probes, ...rest] = await Promise.all([
    judge(),
    entry ? take("routes", { services: entry }) : [],
    entry ? take("clients", { services: entry }) : [],
    Promise.all(slices(window, 60).map((part, i) => take("probing", {}, part, `probing-${i + 1}`))).then((all) => all.flat()),
    ...whole.map((name) => take(name, {})),
  ]);
  const strongest = [...reports.flatMap((r) => r.attacks)].sort((a, b) => b.total - a.total);
  const surges = strongest.filter((a, i) => strongest.findIndex((o) => o.service === a.service && o.endpoint === a.endpoint) === i);
  const inside = bypassSignals(probes as Probe[], exposed(org, team));
  const accepted = rest[0].some((r) => r.reason === acceptedCredential);
  const before: Window | undefined = accepted && !surges.length && !inside.length ? { from: new Date(Date.parse(window.from) - lookback).toISOString(), to: window.from } : undefined;
  const earlier = before ? (await Promise.all(slices(before, 60).map((part, i) => take("probing", {}, part, `probing-antes-${i + 1}`)))).flat() : [];
  const bypass = before ? bypassSignals(earlier as Probe[], exposed(org, team)) : inside;
  const attacks = [...surges, ...bypass];
  const followed = (await Promise.all([...surges.slice(0, 2), ...bypass.slice(0, 1)].map((attack, i) => follow(attack, i, take, { ...window, from: before?.from ?? window.from }, plain(attack.service), zone)))).flat();
  const suspicions = [...(accepted ? ["el login aceptó una credencial de cliente que no tenía permiso para esa operación"] : []), ...traversed(probes as Probe[]).map((service) => `path traversal con respuesta correcta en ${service}`)];
  const activity = followed.find(([title]) => title.startsWith("actividad real"))?.[1][0];
  const atEdge = await border(Promise.resolve({ attacks, measured: reports.length > 0, started: activity && new Date(String(activity.first)).toISOString(), route: attacks[0] && !attacks[0].client ? (routes.find((r) => r.service === attacks[0].service)?.route as string | undefined) : undefined, zones: attacks[0] ? zonesOf(org, plain(attacks[0].service)) : [] }));
  const slow = reports.flatMap((r) => r.slow_dependencies);
  const auth = authChanges(rest[0]);
  const sections: [string, Row[]][] = [
    ...followed,
    ["routes", digest.routes!(routes)],
    ["clients", digest.clients!(clients)],
    ["probing", digest.probing!(probes)],
    ...(before ? [["probing antes de la ventana", digest.probing!(earlier)] as [string, Row[]]] : []),
    ["auth-errors", auth],
    ...whole.slice(1).map((name, i): [string, Row[]] => [name, rest[i + 1].slice(0, 10)]),
  ];
  const marks = fingerprint(attacks.map((a) => ({ type: "ataque", role: "origen posible" as const, where: `${a.service}, ${a.endpoint}` })).concat(atEdge?.cause ? [{ type: "ataque", role: "origen posible" as const, where: atEdge.cause.where }] : []), []);
  const past = await alike(marks);
  const text = [
    `evidencia ${id} | ${local(window.from, zone)} a ${local(window.to, zone)} | GB: ${cost.gb.toFixed(1)}`,
    `resultado: ${verdict(attacks, missing, atEdge?.state, suspicions)}`,
    ...(before ? [`antes de la ventana, de ${local(before.from, zone)} a ${local(before.to, zone)}: ${bypass.length ? "ahí está el bypass" : "sin un bypass que alcance para ataque"}`] : []),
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
