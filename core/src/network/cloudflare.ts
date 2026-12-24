import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { UserError } from "../home.ts";
import { maskRows } from "../mask.ts";
import type { Row, Window } from "../telemetry/port.ts";
import catalog from "./cloudflare.json" with { type: "json" };
import { networkOperations, NetworkError, type Capability, type Gap, type Network, type NetworkOperation, type NetworkParam, type NetworkQuery, type NetworkResult, type Why } from "./port.ts";

export type Zone = { name: string; id: string; hosts?: string[]; services?: string[] };
export type CloudflareConfig = { zones: Zone[] };
export type Deps = { token(): string; dir: string; spend?(kind: "consulta" | "exploración"): void; fetch?: typeof fetch; wait?(ms: number): Promise<unknown>; now?(): number };
type Spec = { dataset: string; order: string; limit: number; eyeball?: boolean; fallback?: string; select: Record<string, string>; optional?: string[]; undocumented: string[] };
type Dataset = { about: string; fields: string[]; nested: Record<string, string[]>; filter: string[] };
type Limits = { enabled: boolean; maxDuration: number; maxNumberOfFields: number; maxPageSize: number; notOlderThan: number };
type Answer = { data?: any; errors?: { message: string }[] | null };

const endpoint = "https://api.cloudflare.com/client/v4/graphql";
const specs = catalog.queries as unknown as Record<string, Spec>;
const dayMs = 86_400_000;
const hourMs = 3_600_000;
const text = (value: unknown) => JSON.stringify(value);
const known = [...new Set(Object.values(specs).map((s) => s.dataset))];
const settled = 10 * 60_000;

const rules: [RegExp, Why, string][] = [
  [/does not have access to the path/i, "plan o permiso", "la zona no ofrece ese dato, o el token no alcanza"],
  [/not authorized|authentication|permission/i, "permiso", "el token no tiene acceso a esa zona"],
  [/older than/i, "retención", "la ventana es más antigua de lo que guarda la zona"],
  [/time range is too large|number of fields|limit must be/i, "límite de la fuente", "la consulta supera los límites de la zona"],
  [/unknown (field|arg|enum)|error parsing|scalar field|object field|contains error/i, "cambio de esquema", "un campo ya no existe o cambió: marca la consulta para revisión"],
  [/rate limit|budget|too many|excessive resources/i, "error temporal", "se agotó la cuota de la API: espera 5 minutos o reduce la consulta"],
];

export function explain(status: number, message: string): NetworkError {
  if (status === 401) return new NetworkError("permiso", "El token falta, venció o no es válido. Renuévalo con network login");
  const rule = rules.find(([pattern]) => pattern.test(message));
  if (rule) return new NetworkError(rule[1], `${rule[2]} (${status}: ${message.slice(0, 160)})`);
  if (status === 403) return new NetworkError("plan o permiso", `acceso denegado, sin distinguir la causa (403: ${message.slice(0, 160)})`);
  if (status === 429) return new NetworkError("error temporal", "se agotó la cuota de la API: espera 5 minutos o reduce la consulta");
  return new NetworkError("error temporal", `la API respondió ${status}: ${message.slice(0, 160)}`);
}

export function readOnly(query: string): void {
  const bare = query.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/#[^\n]*/g, "");
  if (/\b(mutation|subscription)\b/i.test(bare)) throw new UserError("Solo se permiten consultas de lectura");
}

const unwrap = (type: any): string => (type?.ofType ? unwrap(type.ofType) : type?.name);

export function condense(schema: any): Record<string, Dataset> {
  const types = new Map<string, any>(schema.types.map((t: any) => [t.name, t]));
  const child = (type: string, field: string) => unwrap(types.get(type)?.fields?.find((f: any) => f.name === field)?.type);
  const zone = types.get(child(child(schema.queryType.name, "viewer"), "zones"));
  return Object.fromEntries((zone?.fields ?? []).filter((f: any) => f.name !== "settings" && !f.isDeprecated).map((f: any) => {
    const fields = types.get(unwrap(f.type))?.fields ?? [];
    const nested = Object.fromEntries(fields.flatMap((s: any) => (types.get(unwrap(s.type))?.fields ? [[s.name, types.get(unwrap(s.type)).fields.map((x: any) => x.name)]] : [])));
    const filter = types.get(unwrap(f.args?.find((a: any) => a.name === "filter")?.type))?.inputFields?.map((i: any) => i.name) ?? [];
    return [f.name, { about: String(f.description ?? "").slice(0, 200), fields: fields.map((s: any) => s.name), nested, filter }];
  }));
}

const typeRef = "name ofType { name ofType { name ofType { name ofType { name } } } }";
const introspection = `{ __schema { queryType { name } types { name fields { name description isDeprecated type { ${typeRef} } args { name type { ${typeRef} } } } inputFields { name } } } }`;

export function cloudflare(config: CloudflareConfig, deps: Deps): Network {
  const { fetch: send = fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms)), now = Date.now } = deps;

  function stored<T>(key: unknown, lifetime: number): T | undefined {
    const file = join(deps.dir, `${createHash("sha256").update(JSON.stringify(key)).digest("hex").slice(0, 24)}.json`);
    if (existsSync(file) && now() - statSync(file).mtimeMs < lifetime) return JSON.parse(readFileSync(file, "utf8")) as T;
  }

  function store(key: unknown, value: unknown): void {
    mkdirSync(deps.dir, { recursive: true, mode: 0o700 });
    for (const old of readdirSync(deps.dir).map((f) => join(deps.dir, f))) if (now() - statSync(old).mtimeMs > 7 * dayMs) rmSync(old, { force: true });
    writeFileSync(join(deps.dir, `${createHash("sha256").update(JSON.stringify(key)).digest("hex").slice(0, 24)}.json`), JSON.stringify(value), { mode: 0o600 });
  }

  async function once(query: string, token: string): Promise<{ data?: any; failed?: NetworkError }> {
    const clean = (message: string) => message.replaceAll(token, "[token]");
    let response: Response;
    try {
      response = await send(endpoint, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(20_000) });
    } catch (error) {
      return { failed: new NetworkError("error temporal", `no se pudo conectar con la API: ${clean((error as Error).message)}`) };
    }
    const body = (await response.json().catch(() => ({}))) as Answer;
    const message = body.errors?.map((e) => e.message).join("; ") ?? "";
    if (response.ok && !message) return { data: body.data };
    const failed = explain(response.status, clean(message));
    if (response.status === 500 || response.status === 503) return { failed };
    throw failed;
  }

  async function call(query: string, kind: "consulta" | "exploración" = "consulta"): Promise<any> {
    readOnly(query);
    const token = deps.token();
    for (let attempt = 0; ; attempt++) {
      deps.spend?.(kind);
      const { data, failed } = await once(query, token);
      if (!failed) return data;
      if (attempt === 2) throw failed;
      await wait(500 * 4 ** attempt);
    }
  }

  let shape: Promise<Record<string, Dataset> | undefined> | undefined;
  const datasets = () => (shape ??= (async () => {
    const saved = stored<Record<string, Dataset>>("schema", dayMs);
    if (saved) return saved;
    try {
      const found = condense((await call(introspection)).__schema);
      if (!Object.keys(found).length) return undefined;
      store("schema", found);
      return found;
    } catch (error) {
      if (error instanceof NetworkError && error.why === "permiso") throw error;
      return undefined;
    }
  })());

  const limitsOf = new Map<string, Promise<Record<string, Limits | undefined>>>();
  function limits(zone: Zone): Promise<Record<string, Limits | undefined>> {
    if (!limitsOf.has(zone.id)) limitsOf.set(zone.id, (async () => {
      const key = ["settings", zone.id];
      const saved = stored<Record<string, Limits>>(key, dayMs);
      if (saved) return saved;
      const wanted = "enabled maxDuration maxNumberOfFields maxPageSize notOlderThan";
      const data = await call(`{ viewer { zones(filter: { zoneTag: ${text(zone.id)} }) { settings { ${known.map((d) => `${d} { ${wanted} }`).join(" ")} } } } }`);
      const found = data?.viewer?.zones?.[0]?.settings;
      if (!found) throw new NetworkError("permiso", "el token no ve esa zona, o el id no existe");
      store(key, found);
      return found;
    })());
    return limitsOf.get(zone.id)!;
  }

  function has(dataset: Dataset | undefined, path: string, undocumented: string[]): boolean {
    if (!dataset) return !undocumented.includes(path);
    const [head, leaf] = path.split(".");
    return leaf ? Boolean(dataset.nested[head]?.includes(leaf)) : dataset.fields.includes(head);
  }

  const filterField = (param: string, dataset: string) => {
    const field = (catalog.filters as Record<string, string | Record<string, string>>)[param];
    return typeof field === "string" ? field : (field[dataset] ?? field.default);
  };

  function body(select: Record<string, string>): string {
    const groups = Object.groupBy([...new Set(Object.values(select))], (p) => (p.includes(".") ? p.split(".")[0] : ""));
    return Object.entries(groups).map(([head, paths]) => (head ? `${head} { ${paths!.map((p) => p.split(".")[1]).join(" ")} }` : paths!.join(" "))).join(" ");
  }

  function node(alias: string, spec: Spec, select: Record<string, string>, query: NetworkQuery, window: Window, page: number): string {
    const filters = [`datetime_geq: ${text(window.from)}`, `datetime_lt: ${text(window.to)}`, ...(spec.eyeball ? ['requestSource: "eyeball"'] : []), ...(["host", "route", "ip", "client", "action", "ray"] as NetworkParam[]).filter((p) => query[p]).map((p) => `${filterField(p, spec.dataset)}: ${text(p === "ray" ? query[p]!.replace(/-[A-Z]{3}$/i, "") : query[p])}`)];
    return `${alias}: ${spec.dataset}(limit: ${Math.min(spec.limit, page)}, orderBy: [${spec.order}], filter: { ${filters.join(", ")} }) { ${body(select)} }`;
  }

  const pick = (row: any, path: string) => path.split(".").reduce((value, key) => value?.[key], row);

  async function one(operation: NetworkOperation, query: NetworkQuery, zone: Zone): Promise<NetworkResult> {
    const { columns, compares } = networkOperations[operation] as { columns: Record<string, any>; compares?: boolean };
    const key = [operation, zone.id, { ...query, zone: undefined, services: undefined }];
    const saved = stored<NetworkResult>(key, Date.parse(query.to) > now() - settled ? 60_000 : 7 * dayMs);
    if (saved) return { ...saved, cached: true };

    const spec = specs[operation];
    const gaps: Gap[] = [];
    const [shapes, allowed] = await Promise.all([datasets(), limits(zone)]);
    const cap = allowed[spec.dataset];
    const what = `${operation} en ${zone.name}`;
    if (cap && !cap.enabled) {
      if (spec.fallback) {
        const sample = await one(spec.fallback as NetworkOperation, query, zone);
        const counted = Object.values(Object.groupBy(sample.rows, (r) => JSON.stringify([r.action, r.source, r.rule]))).map((g) => ({ zone: zone.name, action: g![0].action, source: g![0].source, rule: g![0].rule, total: g!.length }));
        return { rows: counted, gaps: [...sample.gaps, { what, why: "plan", detail: `la zona no tiene habilitado ${spec.dataset}`, alternative: `una muestra de ${sample.rows.length} eventos: sirve para ver acciones y reglas, no el volumen` }], sampled: 0, cached: false };
      }
      throw new NetworkError("plan", `la zona ${zone.name} no tiene habilitado ${spec.dataset}`);
    }
    if (cap && now() - Date.parse(query.from) > cap.notOlderThan * 1000) throw new NetworkError("retención", `la zona ${zone.name} guarda ${Math.floor(cap.notOlderThan / 86400)} días de este dato`);
    if (cap && Date.parse(query.to) - Date.parse(query.from) > cap.maxDuration * 1000) throw new NetworkError("límite de la fuente", `la zona ${zone.name} permite ventanas de hasta ${Math.floor(cap.maxDuration / 3600)} horas`);

    const dataset = shapes?.[spec.dataset];
    if (shapes && !dataset) throw new NetworkError("cambio de esquema", `la API ya no ofrece ${spec.dataset}`);
    const select: Record<string, string> = {};
    for (const [name, raw] of Object.entries(spec.select)) {
      const path = raw.replace("$by", (catalog.by as Record<string, string>)[query.by ?? ""] ?? "");
      if (has(dataset, path, spec.undocumented)) select[name] = path;
      else if (spec.optional?.includes(name) || name === "sample") gaps.push({ what: `${name} de ${what}`, why: "cambio de esquema", detail: dataset ? `la API no ofrece ${path}` : `no se pudo comprobar que exista ${path}` });
      else if (dataset || !spec.undocumented.includes(path)) throw new NetworkError("cambio de esquema", `la API no ofrece ${path} en ${spec.dataset}`);
      else select[name] = path;
    }
    const lost = (["host", "route", "ip", "client", "action", "ray"] as NetworkParam[]).filter((p) => query[p] && dataset?.filter.length && !dataset.filter.includes(filterField(p, spec.dataset)));
    if (lost.length) throw new NetworkError("cambio de esquema", `la API no permite filtrar por ${lost.join(", ")} en ${spec.dataset}`);
    const page = cap?.maxPageSize ?? spec.limit;
    const inRange = compares && query.base && (!cap || now() - Date.parse(query.base.from) <= cap.notOlderThan * 1000);
    if (compares && query.base && !inRange) gaps.push({ what: `línea base de ${what}`, why: "retención", detail: "la línea base es más antigua de lo que guarda la zona" });

    const data = await call(`{ viewer { zones(filter: { zoneTag: ${text(zone.id)} }) { ${node("now", spec, select, query, query, page)} ${inRange ? node("base", spec, select, query, query.base!, page) : ""} } } }`);
    const found = data?.viewer?.zones?.[0];
    if (!found) throw new NetworkError("permiso", `el token no ve la zona ${zone.name}`);
    const read = (rows: any[] = []) => rows.map((r) => Object.fromEntries([["zone", zone.name], ...Object.entries(select).map(([name, path]) => [name, pick(r, path)])]) as Row);
    const gap = query.base ? Date.parse(query.from) - Date.parse(query.base.from) : 0;
    const id = (r: Row, moved = 0) => JSON.stringify(Object.keys(select).filter((k) => !["total", "sample"].includes(k)).map((k) => (k === "time" ? Date.parse(String(r[k])) + moved : r[k])));
    const usual = new Map(read(found.base).map((r) => [id(r, gap), r]));
    const rows = read(found.now).map((r) => (inRange ? { ...r, base: usual.get(id(r))?.total ?? 0 } : r));
    const sampled = Math.max(0, ...rows.map((r) => Number(r.sample ?? 0)));
    if (sampled > 1.5) gaps.push({ what, why: "muestreo", detail: `1 de cada ${Math.round(sampled)} peticiones, el total es una estimación` });
    const result = { rows: maskRows(rows, columns), gaps, sampled, cached: false };
    store(key, result);
    return result;
  }

  function zonesFor({ host, services, zone }: NetworkQuery): Zone[] {
    if (zone) return config.zones.filter((z) => z.name === zone);
    if (host) {
      const own = config.zones.filter((z) => z.hosts?.some((h) => host === h || host.endsWith(`.${h}`)));
      if (own.length) return own;
    }
    const linked = services?.length ? config.zones.filter((z) => z.services?.some((s) => services.includes(s))) : [];
    return linked.length ? linked : config.zones;
  }

  return {
    name: "cloudflare",
    async run(operation, query) {
      if (query.by && !(query.by in catalog.by)) throw new UserError(`--by lleva ${Object.keys(catalog.by).join(", ")}`);
      const zones = zonesFor(query);
      const all = await Promise.all(zones.map((zone) => one(operation, query, zone).catch((error) => {
        if (!(error instanceof NetworkError)) throw error;
        return { rows: [], gaps: [{ what: `${operation} en ${zone.name}`, why: error.why, detail: error.message }], sampled: 0, cached: false } as NetworkResult;
      })));
      return { rows: all.flatMap((r) => r.rows), gaps: all.flatMap((r) => r.gaps), sampled: Math.max(0, ...all.map((r) => r.sampled)), cached: all.every((r) => r.cached) };
    },
    async capabilities() {
      const gaps: Gap[] = [];
      const rows = await Promise.all(config.zones.map(async (zone): Promise<Capability[]> => {
        try {
          const found = await limits(zone);
          return known.map((dataset) => ({ zone: zone.name, dataset, enabled: Boolean(found[dataset]?.enabled), days: Math.floor((found[dataset]?.notOlderThan ?? 0) / 86400), hours: Math.floor((found[dataset]?.maxDuration ?? 0) / 3600), page: found[dataset]?.maxPageSize ?? 0 }));
        } catch (error) {
          if (!(error instanceof NetworkError)) throw error;
          gaps.push({ what: `límites de ${zone.name}`, why: error.why, detail: error.message });
          return [];
        }
      }));
      return { rows: rows.flat(), gaps };
    },
    verify: () => Promise.all(config.zones.map(async (zone) => {
      try {
        const data = await call(`{ viewer { zones(filter: { zoneTag: ${text(zone.id)} }) { settings { ${known[0]} { enabled } } } } }`);
        return data?.viewer?.zones?.length ? { zone: zone.name, ok: true, detail: "responde" } : { zone: zone.name, ok: false, why: "permiso" as const, detail: "el token es válido, pero no ve esta zona. Agrégala al token o revisa el id" };
      } catch (error) {
        if (!(error instanceof NetworkError)) throw error;
        return { zone: zone.name, ok: false, why: error.why, detail: error.message };
      }
    })),
    async explore({ dataset, select, where, limit, zone: only }, window, kind = "exploración") {
      if (Date.parse(window.to) - Date.parse(window.from) > hourMs) throw new UserError("Una consulta nueva usa una ventana de hasta 1 hora");
      const shapes = await datasets();
      if (!shapes) throw new NetworkError("permiso", "no se pudo leer el esquema de la API: sin él no se arma una consulta nueva");
      const shaped = shapes[dataset];
      if (!shaped) throw new NetworkError("cambio de esquema", `la API no ofrece '${dataset}'. Búscalo con network schema`);
      const wrong = [...Object.values(select).filter((path) => !has(shaped, path, [])), ...Object.keys(where).filter((f) => !shaped.filter.includes(f)).map((f) => `filtro ${f}`)];
      if (wrong.length) throw new NetworkError("cambio de esquema", `${dataset} no ofrece: ${wrong.join(", ")}. Tiene: ${[...shaped.fields.filter((f) => !shaped.nested[f]), ...Object.entries(shaped.nested).flatMap(([g, own]) => own.map((f) => `${g}.${f}`))].slice(0, 60).join(", ")}`);
      const rows: Row[] = [];
      const gaps: Gap[] = [];
      for (const zone of zonesFor({ ...window, zone: only })) {
        try {
          const data = await call(`{ viewer { zones(filter: { zoneTag: ${text(zone.id)} }) { settings { ${dataset} { enabled maxDuration maxNumberOfFields maxPageSize notOlderThan } } } } }`, kind);
          const cap = data?.viewer?.zones?.[0]?.settings?.[dataset] as Limits | undefined;
          if (!cap?.enabled) throw new NetworkError(cap ? "plan" : "permiso", cap ? `la zona no tiene habilitado ${dataset}` : "el token no ve esa zona");
          if (now() - Date.parse(window.from) > cap.notOlderThan * 1000) throw new NetworkError("retención", `la zona guarda ${Math.floor(cap.notOlderThan / 86400)} días de este dato`);
          const filters = [`datetime_geq: ${text(window.from)}`, `datetime_lt: ${text(window.to)}`, ...Object.entries(where).map(([name, value]) => `${name}: ${/(Status|Port)$/.test(name) && /^\d+$/.test(value) ? value : text(value)}`)];
          const found = await call(`{ viewer { zones(filter: { zoneTag: ${text(zone.id)} }) { now: ${dataset}(limit: ${Math.min(limit, 100, cap.maxPageSize)}, filter: { ${filters.join(", ")} }) { ${body(select)} } } } }`, kind);
          rows.push(...(found?.viewer?.zones?.[0]?.now ?? []).map((r: any) => Object.fromEntries([["zone", zone.name], ...Object.entries(select).map(([name, path]) => [name, pick(r, path)])])));
        } catch (error) {
          if (!(error instanceof NetworkError) || error.why === "presupuesto") throw error;
          gaps.push({ what: `${dataset} en ${zone.name}`, why: error.why, detail: error.message });
        }
      }
      return { rows: maskRows(rows), gaps, sampled: 0, cached: false };
    },
    async schema(search) {
      const shapes = await datasets();
      if (!shapes) throw new NetworkError("permiso", "no se pudo leer el esquema de la API");
      const word = search.toLowerCase();
      const hits = Object.entries(shapes).flatMap(([name, d]) => {
        const paths = [...d.fields.filter((f) => !d.nested[f]), ...Object.entries(d.nested).flatMap(([g, own]) => own.map((f) => `${g}.${f}`))];
        const own = paths.filter((f) => f.toLowerCase().includes(word));
        const whole = name.toLowerCase().includes(word);
        return whole || own.length ? [`${name}: ${(whole ? paths : own).slice(0, 40).join(", ")}${d.about ? ` | ${d.about}` : ""}`] : [];
      });
      return hits.length ? `${hits.slice(0, 12).join("\n")}${hits.length > 12 ? `\n${hits.length - 12} más: usa una palabra más precisa` : ""}` : `Nada contiene '${search}'`;
    },
  };
}
