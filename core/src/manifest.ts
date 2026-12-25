import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { orgDir, teamFile, UserError } from "./home.ts";
import type { Zone } from "./network/port.ts";
import type { Security } from "./telemetry/port.ts";

export const investigationLimit = 600;
export type Budgets = { default_window: string; max_window: string; scan_limit_gb: number; investigation_limit_gb?: number };
export type DataPolicy = { allowed_models?: string[]; mask?: string[] };
export type Module = { name: string; config: Record<string, string> };
export type NetworkConfig = { zones: Zone[]; max_queries?: number; max_queries_attack?: number; max_explorations?: number };
export type Service = {
  name: string;
  layer?: string;
  stack?: string;
  repo?: string;
  code_project?: string;
  workload?: string;
  telemetry_service?: string;
  notes?: string;
};
export type Flow = { description: string; hops: string[]; entrypoints?: string[]; side_deps?: string[]; success_signal?: string; notes?: string };
export type Org = {
  org: string;
  modules: { telemetry?: Module; code?: Module; network?: { name: string; config: NetworkConfig } };
  naming?: { workload_suffix?: string };
  layers?: string[];
  entry_layers?: string[];
  default_stack?: string;
  data_policy?: DataPolicy;
  security?: Security & { known_normal?: string[] };
  budgets: Budgets;
  [key: string]: unknown;
};
export type Team = {
  team: string;
  code_project?: string;
  default_stack?: string;
  services: Service[];
  flows: Record<string, Flow>;
  external_deps?: Record<string, string>;
  known_issues?: { id: string; flows?: string[] }[];
  data_policy?: DataPolicy;
  budgets?: Partial<Budgets>;
  [key: string]: unknown;
};

function prune(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(prune).filter((v) => v !== undefined);
    return items.length ? items : undefined;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value).map(([k, v]) => [k, prune(v)] as const).filter(([, v]) => v !== undefined);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return value === null || value === "" ? undefined : value;
}

export function load(file: string): unknown {
  try {
    return prune(parse(readFileSync(file, "utf8"))) ?? {};
  } catch (error) {
    throw new UserError(`No se pudo leer ${file}: ${(error as Error).message}`);
  }
}

export const loadOrg = (dir = orgDir()) => load(join(dir, "org.yaml")) as Org;
export const loadTeam = (name?: string, dir = orgDir()) => load(teamFile(name, dir)) as Team;

export function resolveService(service: Service, team: Team, org: Org) {
  const pattern = org.modules.telemetry?.config.service_pattern;
  return {
    ...service,
    stack: service.stack ?? team.default_stack ?? org.default_stack,
    repo: service.repo ?? service.name,
    code_project: service.code_project ?? team.code_project,
    workload: service.workload ?? `${service.name}${org.naming?.workload_suffix ?? ""}`,
    telemetry_service: service.telemetry_service ?? pattern?.replace("{service}", service.name),
  };
}

export function target(name: string, team: Team, org: Org) {
  const suffix = org.naming?.workload_suffix ?? "";
  const plain = suffix && name.endsWith(suffix) ? name.slice(0, -suffix.length) : name;
  const own = team.services.find((s) => s.name === plain || s.workload === name);
  const service = resolveService(own ?? { name: plain }, team, org);
  const { workload, telemetry_service } = service;
  return { ...service, workloads: own ? [workload] : [...new Set([name, workload])], targets: own ? [telemetry_service ?? workload] : [...new Set([name, telemetry_service ?? workload])] };
}

const plainModel = (model: string) => model.toLowerCase().replace(/\[.*\]$/, "").replace(/-\d{8}$/, "");

export function blockedModel(model: string | undefined, org: Org, team?: Team): string {
  const allowed = team?.data_policy?.allowed_models ?? org.data_policy?.allowed_models;
  if (!allowed || !model || allowed.some((a) => plainModel(a) === plainModel(model))) return "";
  return `La organización no permite enviar datos de producción a '${model}'. Permitidos: ${allowed.join(", ")}. Pide a la persona que cambie de modelo`;
}

export function context(org: Org, team: Team, flowName?: string) {
  const { services, flows, external_deps, known_issues, budgets, data_policy, ...rest } = team;
  const flow = flowName ? flows[flowName] : undefined;
  if (flowName && !flow) throw new UserError(`No existe el flujo '${flowName}'. Flujos: ${Object.keys(flows).join(", ")}`);
  const used = flow && new Set([...flow.hops, ...(flow.side_deps ?? [])]);
  return prune({
    organization: {
      ...org,
      budgets: { ...org.budgets, ...budgets },
      data_policy: {
        allowed_models: data_policy?.allowed_models ?? org.data_policy?.allowed_models,
        mask: [...new Set([...(org.data_policy?.mask ?? []), ...(data_policy?.mask ?? [])])],
      },
    },
    team: rest,
    flows: flow ? { [flowName!]: flow } : Object.fromEntries(Object.entries(flows).map(([name, f]) => [name, f.description])),
    services: services.filter((s) => !used || used.has(s.name)).map((s) => (flow ? resolveService(s, team, org) : { name: s.name, layer: s.layer })),
    external_deps: Object.fromEntries(Object.entries(external_deps ?? {}).filter(([name]) => !used || used.has(name))),
    known_issues: known_issues?.filter((k) => !flow || !k.flows || k.flows.includes(flowName!)),
  });
}
