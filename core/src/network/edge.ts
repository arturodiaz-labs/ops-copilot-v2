import { UserError } from "../home.ts";
import type { Row, Window } from "../telemetry/port.ts";
import type { AttackSignal } from "../triage.ts";
import { NetworkError, type Gap, type Network, type NetworkOperation, type NetworkQuery } from "./port.ts";

export type EdgeState = "contenido en el borde" | "llegó al origen" | "sin señal en el borde" | "borde normal" | "posible falso positivo" | "sin medir";
export type Event = { time: string; source: "borde" | "servicios"; kind: "hecho" | "hipótesis" | "contradicción"; what: string };
export type Edge = { state: EdgeState; confidence: "alta" | "media" | "baja"; reason: string; link: string; sections: [string, Row[]][]; gaps: Gap[]; events: Event[]; cause?: { where: string; evidence: string; since?: string } };
export type Services = { attacks: AttackSignal[]; route?: string; client?: string; onset?: string; started?: string; zones: string[]; measured: boolean; find?: (ray: string) => Promise<boolean> };

const n = (value: unknown) => Number(value ?? 0);
const sum = (rows: Row[], key: string) => rows.reduce((total, r) => total + n(r[key]), 0);
export const stops = (action: unknown) => /block|challenge|drop|close|reset|deny/i.test(String(action ?? ""));

export function judge(traffic: Row[], outcomes: Row[], services: Services): Pick<Edge, "state" | "confidence" | "reason"> {
  if (!outcomes.length && !traffic.length) return { state: "sin medir", confidence: "baja", reason: "el borde no respondió. No prueba que no hubo ataque" };
  const [total, base] = [sum(outcomes, "total") || sum(traffic, "total"), sum(outcomes, "base") || sum(traffic, "base")];
  const stopped = outcomes.filter((r) => stops(r.action));
  const [blocked, usual] = [sum(stopped, "total"), sum(stopped, "base")];
  const [extra, extraBlocked] = [total - base, blocked - usual];
  const spike = extra >= 1000 && total > base * 2;
  const hit = services.attacks.length > 0;
  const hurt = hit || Boolean(services.onset);
  const numbers = `${total} peticiones, base ${base}; ${blocked} detenidas, base ${usual}`;
  if (spike && !hurt && extraBlocked >= extra * 0.8) return { state: "contenido en el borde", confidence: services.measured ? "alta" : "media", reason: `${numbers}. ${services.measured ? "Los servicios no se degradaron" : "El impacto en los servicios no se midió"}` };
  if (hit && spike) return { state: "llegó al origen", confidence: extra - extraBlocked >= sum(services.attacks as unknown as Row[], "total") * 0.3 ? "alta" : "media", reason: `${numbers}. Los servicios vieron el mismo ataque` };
  if (spike) return { state: "llegó al origen", confidence: "media", reason: `${numbers}. ${services.measured ? (services.onset ? "Los servicios se degradaron en la misma ventana: es una correlación" : "Pasaron sin ser detenidas, y los servicios no se degradaron") : "Pasaron sin ser detenidas. El impacto en los servicios no se midió"}` };
  if (hit) return { state: "sin señal en el borde", confidence: services.zones.length ? "media" : "baja", reason: services.zones.length ? `${numbers}. Puede ser acceso directo al origen o tráfico interno` : `${numbers}. Ninguna zona declara ese servicio: puede entrar por otra` };
  if (extraBlocked >= 100 && blocked >= total * 0.05 && blocked > usual * 3) return { state: "posible falso positivo", confidence: "media", reason: `${numbers}. Subieron los bloqueos sin que subiera el tráfico` };
  return { state: "borde normal", confidence: "media", reason: `${numbers}${services.onset ? ". Con el borde normal es más probable una falla interna" : ""}` };
}

const weight: EdgeState[] = ["llegó al origen", "contenido en el borde", "posible falso positivo", "sin señal en el borde", "borde normal", "sin medir"];

export function strongest(traffic: Row[], outcomes: Row[], services: Services): Pick<Edge, "state" | "confidence" | "reason"> & { zone?: string } {
  const all = [...new Set([...outcomes, ...traffic].map((r) => String(r.zone)))].filter((z) => !services.zones.length || services.zones.includes(z));
  const judged = all.map((zone) => ({ zone, ...judge(traffic.filter((r) => r.zone === zone), outcomes.filter((r) => r.zone === zone), services) }));
  return judged.sort((a, b) => weight.indexOf(a.state) - weight.indexOf(b.state))[0] ?? judge([], [], services);
}

export function rise(traffic: Row[]): string | undefined {
  const byTime = Object.values(Object.groupBy(traffic, (r) => String(r.time))).map((g) => ({ time: String(g![0].time), total: sum(g!, "total"), base: sum(g!, "base") }));
  return byTime.sort((a, b) => a.time.localeCompare(b.time)).find((r) => r.total >= 200 && r.total > r.base * 2)?.time;
}

export async function edge(net: Network, window: Window, base: Window, seen: Promise<Services>): Promise<Edge> {
  const gaps: Gap[] = [];
  const take = async (operation: NetworkOperation, query: Partial<NetworkQuery> = {}): Promise<Row[]> => {
    try {
      const result = await net.run(operation, { ...window, ...query });
      gaps.push(...result.gaps);
      return result.rows;
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      gaps.push({ what: operation, why: error instanceof NetworkError ? error.why : "permiso", detail: error.message });
      return [];
    }
  };
  const first = Promise.all([take("traffic", { base }), take("outcomes", { base }), take("statuses", { base })]);
  const [[traffic, outcomes, statuses], found] = await Promise.all([first, seen]);
  const { zone, ...verdict } = strongest(traffic, outcomes, found);
  const own = (rows: Row[]) => rows.filter((r) => !zone || r.zone === zone);
  const sections: [string, Row[]][] = [["borde: qué hizo con las peticiones", own(outcomes).slice(0, 10)], ["borde: códigos", own(statuses).filter((r) => n(r.total) > n(r.base) * 2 || String(r.edge) >= "500").slice(0, 10)]];
  let link = "no se cruzó";

  if (verdict.state !== "borde normal" && verdict.state !== "sin medir") {
    const focus = { zone, ...(found.route ? { route: found.route } : {}) };
    const [routes, ips, clients, events] = await Promise.all([take("top", { by: "route", base, zone }), take("top", { by: "ip", base, ...focus }), take("top", { by: "client", base, ...focus }), take("events-summary", focus)]);
    const fresh = (rows: Row[]) => rows.filter((r) => n(r.total) > n(r.base) * 3).slice(0, 5);
    sections.push(["borde: rutas que subieron", fresh(routes)], ["borde: IP con más peticiones", ips.slice(0, 5)], ["borde: clientes que subieron", fresh(clients)], ["borde: eventos de seguridad", events.slice(0, 8)]);
    if (found.attacks.length) {
      link = found.route && routes.some((r) => r.value === found.route) ? "por ruta y hora: es una correlación, no prueba la causa" : "por hora: es una correlación débil";
      if (found.client && clients.some((r) => String(r.value).includes(found.client!) || found.client!.includes(String(r.value)))) link = "por cliente, ruta y hora: correlación indirecta";
      const rays = found.find ? (await take("events", focus)).filter((r) => r.ray && !stops(r.action)).slice(0, 2).map((r) => String(r.ray)) : [];
      const matched = (await Promise.all(rays.map((ray) => found.find!(ray)))).some(Boolean);
      if (matched) link = "por Ray ID: directa";
      else gaps.push({ what: "cruce por Ray ID", why: "header ausente", detail: rays.length ? "los logs no traen esos Ray ID. Recomienda registrar cf-ray y CF-Connecting-IP" : "no hubo eventos que pasaran con Ray ID para comprobarlo", alternative: `cruce ${link}` });
    }
  }
  const since = rise(own(traffic));
  const events: Event[] = [
    ...(since ? [{ time: since, source: "borde" as const, kind: "hecho" as const, what: "sube el tráfico" }] : []),
    ...(found.started ? [{ time: found.started, source: "servicios" as const, kind: "hecho" as const, what: "primer request del cliente que ataca" }] : []),
    ...(found.onset ? [{ time: found.onset, source: "servicios" as const, kind: "hecho" as const, what: "primera degradación" }] : []),
    ...(since && found.onset ? [{ time: found.onset, source: "servicios" as const, kind: Date.parse(since) <= Date.parse(found.onset) ? ("hipótesis" as const) : ("contradicción" as const), what: Date.parse(since) <= Date.parse(found.onset) ? "la subida del borde pudo causar la degradación" : "la degradación empezó antes que la subida del borde: puede haber otra causa" }] : []),
  ].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  const cause = verdict.state === "contenido en el borde" || (verdict.state === "llegó al origen" && !found.attacks.length) ? { where: `borde ${zone}`, evidence: verdict.reason, since } : undefined;
  return { ...verdict, link, sections: sections.filter(([, rows]) => rows.length), gaps, events, cause };
}
