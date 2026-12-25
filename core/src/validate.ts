import { Ajv, type ErrorObject } from "ajv";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { economicAgents, environments } from "./agents.ts";
import { investigationLimit, load, type Org, type Team } from "./manifest.ts";
import { parse } from "yaml";
import { caseSchema, deref, diagnosisSchema, moduleSchemas, networkQuerySchema, orgSchema, postmortemSchema, teamSchema, type Schema } from "./schema.ts";

export type Report = { errors: string[]; warnings: string[] };
export type Use = "bugs" | "attacks" | "network";

const ajv = new Ajv({ allErrors: true, strict: false, allowUnionTypes: true });
ajv.addFormat("timezone", (zone: string) => {
  try {
    new Intl.DateTimeFormat("es", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
});
for (const schema of [orgSchema, teamSchema, diagnosisSchema, caseSchema, postmortemSchema, networkQuerySchema]) ajv.addSchema(schema);
for (const schema of Object.values(moduleSchemas).flatMap(Object.values)) ajv.addSchema(schema);

const at = (path: string) => path.replace(/^\//, "").replaceAll("/", ".") || "raíz";
const join = (path: string, key: string) => `${path}/${key}`;

function explain(error: ErrorObject, prefix: string): string {
  const path = at(prefix + error.instancePath);
  const { params } = error;
  switch (error.keyword) {
    case "required": return `Falta el campo obligatorio ${at(join(prefix + error.instancePath, params.missingProperty))}`;
    case "additionalProperties": return `Campo desconocido ${at(join(prefix + error.instancePath, params.additionalProperty))}`;
    case "enum": return `${path}: usa una de estas opciones: ${params.allowedValues.join(", ")}`;
    case "const": return `${path}: debe ser ${params.allowedValue}`;
    case "type": return `${path}: debe ser de tipo ${params.type}`;
    case "format": return `${path}: no es una zona horaria IANA`;
    case "pattern": return `${path}: formato no válido, debe cumplir ${params.pattern}`;
    default: return `${path}: ${error.message}`;
  }
}

export function check(id: string, data: unknown, prefix = ""): string[] {
  const validate = ajv.getSchema(id)!;
  return validate(data) ? [] : validate.errors!.filter((e) => e.keyword !== "propertyNames").map((e) => explain(e, prefix));
}

function completeness(raw: Schema, data: unknown, uses: Use[], path: string, report: Report): void {
  const schema = deref(raw);
  if (Array.isArray(data)) return data.forEach((item, i) => schema.items && completeness(schema.items, item, uses, join(path, item?.name ?? item?.id ?? String(i)), report));
  if (!data || typeof data !== "object") return;
  const values = data as Record<string, unknown>;
  for (const [key, rawChild] of Object.entries(schema.properties ?? {})) {
    const child = deref(rawChild);
    const where = join(path, key);
    if (values[key] !== undefined) {
      completeness(child, values[key], uses, where, report);
      continue;
    }
    if (schema.required?.includes(key)) continue;
    const use = child["x-required-for"]?.find((u) => uses.includes(u as Use));
    if (use) report.errors.push(`Falta ${at(where)}: es obligatorio para ${use === "bugs" ? "bugs" : "ataques"}`);
    else if (child["x-recommended"]) report.warnings.push(`Falta ${at(where)}: ${child.description}`);
  }
  if (schema["x-key"] && typeof schema.additionalProperties === "object") {
    for (const [key, value] of Object.entries(values)) completeness(schema.additionalProperties, value, uses, join(path, key), report);
  }
}

export function validateOrg(org: Org, uses: Use[]): Report {
  const report: Report = { errors: check("org", org), warnings: [] };
  completeness(orgSchema, org, uses, "", report);
  for (const [kind, schemas] of Object.entries(moduleSchemas)) {
    const module = org.modules?.[kind as "telemetry" | "code" | "network"];
    if (!module || !schemas[module.name]) continue;
    const config = module.config ?? {};
    const prefix = `/modules/${kind}/config`;
    report.errors.push(...check(module.name, config, prefix));
    completeness(schemas[module.name], config, uses, prefix, report);
  }
  if (org.modules && !org.modules.telemetry && !org.modules.network) report.errors.push("modules: declara telemetry o network");
  else if (org.modules && !org.modules.telemetry && uses.includes("attacks")) report.warnings.push("Sin modules.telemetry: en un ataque no se mide el impacto en los servicios");
  const zones = org.modules?.network?.config?.zones ?? [];
  for (const { name } of zones.filter((z, i) => zones.findIndex((o) => o.name === z.name) !== i)) report.errors.push(`modules.network.config.zones: '${name}' está repetida`);
  if (org.data_policy && !org.data_policy.allowed_models) report.warnings.push("Falta data_policy.allowed_models: sin esa lista no hay modelos aprobados para datos de producción");
  for (const [name, { economico }] of Object.entries(environments)) {
    if (economico && org.data_policy?.allowed_models && !org.data_policy.allowed_models.some((m) => m.toLowerCase().includes(economico))) report.warnings.push(`data_policy.allowed_models: no incluye '${economico}', el modelo económico en ${name}. Ahí quedan bloqueados ${economicAgents.join(", ")}`);
  }
  for (const layer of org.entry_layers ?? []) {
    if (!org.layers?.includes(layer)) report.errors.push(`entry_layers: la capa '${layer}' no está en layers`);
  }
  return report;
}

const minutes = (window: string) => parseInt(window) * (window.endsWith("h") ? 60 : 1);

export function validateTeam(team: Team, org: Org, uses: Use[]): Report {
  const report: Report = { errors: check("team", team), warnings: [] };
  completeness(teamSchema, team, uses, "", report);
  if (report.errors.length) return report;

  const names = team.services.map((s) => s.name);
  const known = new Set([...names, ...Object.keys(team.external_deps ?? {})]);
  for (const name of new Set(names.filter((n, i) => names.indexOf(n) !== i))) report.errors.push(`services: '${name}' está repetido`);
  for (const service of team.services) {
    if (service.layer && org.layers && !org.layers.includes(service.layer)) report.errors.push(`services.${service.name}.layer: '${service.layer}' no está en las capas de la organización`);
  }
  for (const [name, flow] of Object.entries(team.flows)) {
    for (const hop of flow.hops) if (!names.includes(hop)) report.errors.push(`flows.${name}.hops: '${hop}' no está en services`);
    for (const dep of flow.side_deps ?? []) if (!known.has(dep)) report.warnings.push(`flows.${name}.side_deps: '${dep}' no está en services ni en external_deps`);
  }
  for (const [name, owner] of Object.entries(team.external_deps ?? {})) {
    if (owner === team.team) report.errors.push(`external_deps.${name}: es de este equipo, decláralo en services`);
    else if (names.includes(name)) report.errors.push(`external_deps.${name}: también está en services`);
  }
  for (const issue of team.known_issues ?? []) {
    for (const flow of issue.flows ?? []) if (!team.flows[flow]) report.errors.push(`known_issues.${issue.id}.flows: no existe el flujo '${flow}'`);
  }

  const allowed = org.data_policy?.allowed_models;
  for (const model of team.data_policy?.allowed_models ?? []) {
    if (!allowed?.includes(model)) report.errors.push(`data_policy.allowed_models: la organización no permite '${model}'`);
  }
  const { default_window, max_window, scan_limit_gb, investigation_limit_gb } = team.budgets ?? {};
  const max = org.budgets.max_window;
  if (max_window && minutes(max_window) > minutes(max)) report.errors.push(`budgets.max_window: supera el tope de la organización (${max})`);
  if (default_window && minutes(default_window) > minutes(max_window ?? max)) report.errors.push(`budgets.default_window: supera la ventana máxima (${max_window ?? max})`);
  if (scan_limit_gb && scan_limit_gb > org.budgets.scan_limit_gb) report.errors.push(`budgets.scan_limit_gb: supera el tope de la organización (${org.budgets.scan_limit_gb})`);
  const investigation = org.budgets.investigation_limit_gb ?? investigationLimit;
  if (investigation_limit_gb && investigation_limit_gb > investigation) report.errors.push(`budgets.investigation_limit_gb: supera el tope de la organización (${investigation})`);
  return report;
}

export function validateStructure(dir: string): Report {
  const report: Report = { errors: [], warnings: [] };
  const teams = resolve(dir, "teams");
  for (const file of existsSync(teams) ? (readdirSync(teams, { recursive: true }) as string[]).filter((f) => /\.ya?ml$/i.test(f)).sort() : []) {
    if (basename(file) !== file || !file.endsWith(".yaml")) {
      report.warnings.push(`teams/${file.replaceAll("\\", "/")}: se ignora. Los equipos van directo en teams/, con extensión .yaml`);
      continue;
    }
    const name = basename(file, ".yaml");
    const { team } = (load(resolve(teams, file)) ?? {}) as Team;
    if (team && team !== name) report.errors.push(`teams/${file}: el campo team dice '${team}'. El archivo debe llamarse ${team}.yaml, o el campo debe decir '${name}'`);
  }
  const queries = resolve(dir, "network");
  for (const file of existsSync(queries) ? readdirSync(queries).filter((f) => f.endsWith(".yaml")) : []) {
    const query = load(resolve(queries, file)) as { id?: string; review?: string };
    report.errors.push(...check("network-query", query).map((e) => `network/${file}: ${e}`));
    if (query.review) report.warnings.push(`network/${file}: necesita revisión, ${query.review}`);
  }
  const cases = resolve(dir, "cases");
  for (const entry of existsSync(cases) ? readdirSync(cases, { withFileTypes: true }) : []) {
    if (!entry.isDirectory()) continue;
    if (!existsSync(resolve(cases, entry.name, "case.yaml"))) report.warnings.push(`cases/${entry.name}: se ignora, porque no tiene case.yaml`);
    else if (!/^[a-z0-9][a-z0-9-]*$/.test(entry.name)) report.warnings.push(`cases/${entry.name}: no se puede abrir. Usa minúsculas, números y guiones`);
  }
  return report;
}

export function validateCases(dir: string): Report {
  const report: Report = { errors: [], warnings: [] };
  const root = resolve(dir, "cases");
  for (const name of existsSync(root) ? readdirSync(root).filter((f) => existsSync(resolve(root, f, "case.yaml"))).sort() : []) {
    const read = (file: string): Record<string, unknown> | undefined => {
      const path = resolve(root, name, file);
      if (!existsSync(path)) return;
      const text = readFileSync(path, "utf8");
      try {
        return (parse(file.endsWith(".md") ? (/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "") : text) ?? {}) as Record<string, unknown>;
      } catch (error) {
        report.errors.push(`cases/${name}/${file}: no es YAML válido: ${(error as Error).message.split("\n")[0]}`);
      }
    };
    const add = (file: string, errors: string[]) => report.errors.push(...errors.map((e) => `cases/${name}/${file}: ${e}`));
    const found = read("case.yaml");
    if (found) add("case.yaml", [...check("case", found), ...(found.id && found.id !== name ? [`id: dice '${found.id}' y la carpeta se llama '${name}'`] : [])]);
    const diagnosis = read("diagnostico.yaml");
    if (diagnosis && found?.validated !== false) add("diagnostico.yaml", check("diagnosis", diagnosis));
    const header = read("postmortem.md");
    if (header && found?.closed) add("postmortem.md", check("postmortem", Object.fromEntries(Object.entries(header).filter(([, v]) => v !== null && v !== ""))));
    else if (header) report.warnings.push(`cases/${name}/postmortem.md: está sin cargar`);
  }
  return report;
}

export function validateCatalog(teams: Team[]): Report {
  const report: Report = { errors: [], warnings: [] };
  const owners = new Map<string, string>();
  for (const team of teams) {
    for (const { name } of team.services ?? []) {
      const owner = owners.get(name);
      if (owner && owner !== team.team) report.errors.push(`'${name}' lo declaran ${owner} y ${team.team}: debe tener un solo dueño`);
      owners.set(name, team.team);
    }
  }
  for (const team of teams) {
    for (const [name, declared] of Object.entries(team.external_deps ?? {})) {
      const owner = owners.get(name);
      if (owner && owner !== declared && owner !== team.team) report.warnings.push(`${team.team}: external_deps dice que '${name}' es de ${declared}, pero lo declara ${owner}`);
    }
  }
  return report;
}
