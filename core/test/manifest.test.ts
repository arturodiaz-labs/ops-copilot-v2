import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse, stringify } from "yaml";
import { context, resolveService, type Org, type Team } from "../src/manifest.ts";
import { validateCatalog, validateOrg, validateStructure, validateTeam } from "../src/validate.ts";

const org = (): Org => ({
  schema_version: 1,
  org: "acme",
  timezone: "America/Bogota",
  language: "es",
  modules: {
    telemetry: { name: "dynatrace", config: { environment: "https://acme.example.com", context: "acme", service_pattern: "{service}-svc-*", error_filter: "x", client_ip_field: "ip", user_agent_field: "ua" } },
    code: { name: "azure-devops", config: { organization: "acme", tenant: "00000000-0000-0000-0000-000000000000" } },
  },
  naming: { workload_suffix: "-svc" },
  layers: ["web", "core"],
  entry_layers: ["web"],
  default_stack: "node",
  security: { trusted_images: ["registry.acme.example/"] },
  data_policy: { allowed_models: ["modelo-a"], mask: ["email"] },
  budgets: { default_window: "1h", max_window: "6h", scan_limit_gb: 50 },
});

const team = (): Team => ({
  schema_version: 1,
  team: "pagos",
  description: "Pagos con tarjeta",
  code_project: "Pagos",
  services: [{ name: "api-pagos", layer: "web" }, { name: "cobros", layer: "core", stack: "java-spring" }, { name: "reportes", layer: "core" }],
  flows: {
    pago: { description: "Paga", hops: ["api-pagos", "cobros"], side_deps: ["avisos"] },
    reporte: { description: "Descarga", hops: ["reportes"] },
  },
  external_deps: { avisos: "plataforma", otro: "plataforma" },
  known_issues: [{ id: "k1", flows: ["reporte"], signature: "a", cause: "b", action: "c" } as never],
});

const both = ["bugs", "attacks"] as const;
const orgErrors = (o: Org, uses = [...both] as ("bugs" | "attacks")[]) => validateOrg(o, uses).errors;
const teamErrors = (t: Team) => validateTeam(t, org(), [...both]).errors;

test("la estructura avisa de lo que se ignora y exige que el archivo se llame como el equipo", () => {
  const dir = mkdtempSync(join(tmpdir(), "estructura-"));
  assert.deepEqual(validateStructure(dir), { errors: [], warnings: [] });
  for (const folder of ["teams/sub", "cases/2026-01-15-pago", "cases/suelto", "cases/Caso_Uno"]) mkdirSync(join(dir, folder), { recursive: true });
  for (const [file, text] of [["teams/pagos.yaml", "team: pagos"], ["teams/cobros.yaml", "team: tarjetas"], ["teams/otro.yml", "team: otro"], ["teams/sub/hondo.yaml", "team: hondo"], ["teams/notas.md", "x"], ["cases/2026-01-15-pago/case.yaml", "id: a"], ["cases/Caso_Uno/case.yaml", "id: b"], ["cases/leeme.md", "x"]]) writeFileSync(join(dir, file), text);
  const { errors, warnings } = validateStructure(dir);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^teams\/cobros\.yaml: .*'tarjetas'/);
  assert.deepEqual(warnings.map((w) => w.split(":")[0]).sort(), ["cases/Caso_Uno", "cases/suelto", "teams/otro.yml", "teams/sub/hondo.yaml"]);
});

test("manifiestos completos son válidos", () => {
  assert.deepEqual(orgErrors(org()), []);
  assert.deepEqual(teamErrors(team()), []);
});

test("nombra el campo exacto que falta o sobra", () => {
  const o = org();
  delete o.timezone;
  delete (o.modules.telemetry!.config as Record<string, string>).context;
  (o as Record<string, unknown>).tymezone = "x";
  assert.deepEqual(orgErrors(o), ["Falta el campo obligatorio timezone", "Campo desconocido tymezone", "Falta el campo obligatorio modules.telemetry.config.context"]);
});

test("rechaza una zona horaria inexistente", () => {
  assert.match(orgErrors({ ...org(), timezone: "Marte/Base" })[0], /timezone/);
});

test("el módulo de código solo es obligatorio para bugs", () => {
  const o = org();
  delete o.modules.code;
  assert.deepEqual(orgErrors(o, ["attacks"]), []);
  assert.deepEqual(orgErrors(o, ["bugs"]), ["Falta modules.code: es obligatorio para bugs"]);
});

test("rechaza valores que podrían inyectar comandos", () => {
  const o = org();
  o.modules.code!.config.organization = "acme & calc";
  o.modules.telemetry!.config.context = "a;b";
  assert.equal(orgErrors(o).length, 2);
});

test("un hop sin declarar es un error", () => {
  const t = team();
  t.flows.pago.hops.push("fantasma");
  assert.deepEqual(teamErrors(t), ["flows.pago.hops: 'fantasma' no está en services"]);
});

test("un equipo no puede relajar las reglas de la organización", () => {
  const t = { ...team(), budgets: { max_window: "12h", scan_limit_gb: 80, investigation_limit_gb: 601 }, data_policy: { allowed_models: ["modelo-b"] } };
  assert.equal(teamErrors(t).length, 4);
  assert.deepEqual(teamErrors({ ...team(), budgets: { max_window: "90m" } }), []);
});

test("avisa si la organización no permite el modelo económico de un entorno", () => {
  const warned = (allowed_models: string[]) => validateOrg({ ...org(), data_policy: { allowed_models } }, [...both]).warnings.some((w) => /modelo económico en claude-code/.test(w));
  assert.deepEqual([warned(["modelo-a"]), warned(["claude-haiku-4-5"])], [true, false]);
});

test("un servicio tiene un solo dueño", () => {
  const other = { ...team(), team: "otro", services: [{ name: "cobros" }], external_deps: { "api-pagos": "nadie" } };
  const report = validateCatalog([team(), other]);
  assert.equal(report.errors.length, 1);
  assert.equal(report.warnings.length, 1);
});

test("el contexto trae solo lo del flujo, ya resuelto", () => {
  const result = context(org(), { ...team(), data_policy: { mask: ["documento"] } }, "pago") as any;
  assert.deepEqual(result.services.map((s: any) => [s.name, s.stack, s.workload, s.telemetry_service]), [["api-pagos", "node", "api-pagos-svc", "api-pagos-svc-*"], ["cobros", "java-spring", "cobros-svc", "cobros-svc-*"]]);
  assert.deepEqual(result.external_deps, { avisos: "plataforma" });
  assert.equal(result.known_issues, undefined);
  assert.deepEqual(result.organization.data_policy.mask, ["email", "documento"]);
});

test("el servicio tiene prioridad sobre equipo y organización", () => {
  const t = { ...team(), default_stack: "python" };
  assert.equal(resolveService(t.services[0], t, org()).stack, "python");
  assert.equal(resolveService(t.services[1], t, org()).stack, "java-spring");
});

function cli(home: string, ...args: string[]) {
  return spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", env: { ...process.env, OPS_COPILOT_HOME: home, CLAUDE_ENV_FILE: "" } });
}

test("sin organización no hay contexto ni valores por defecto", () => {
  const home = mkdtempSync(join(tmpdir(), "home-"));
  assert.equal(cli(home, "context").status, 1);
  assert.match(cli(home, "session").stdout, /Sin organización configurada/);
});

test("las plantillas se generan, no se sobrescriben y se validan", () => {
  const home = mkdtempSync(join(tmpdir(), "home-"));
  const file = cli(home, "org", "new", "acme", "--telemetry", "dynatrace").stdout.trim();
  assert.equal(parse(readFileSync(file, "utf8")).modules.code, undefined);
  assert.equal(cli(home, "org", "new", "acme", "--telemetry", "dynatrace").status, 1);
  const invalid = cli(home, "validate");
  assert.equal(invalid.status, 1);
  assert.match(invalid.stdout, /modules\.telemetry\.config\.environment/);
  writeFileSync(file, stringify(org()));
  const created = cli(home, "team", "new", "pagos").stdout.trim();
  assert.equal(parse(readFileSync(created, "utf8")).budgets.max_window, null);
  writeFileSync(created, stringify(team()));
  assert.equal(cli(home, "validate").status, 0);
  assert.equal(cli(home, "team", "new", "../fuera").status, 1);
});

test("se une a una organización desde git", () => {
  const home = mkdtempSync(join(tmpdir(), "home-"));
  const repo = mkdtempSync(join(tmpdir(), "repo-"));
  mkdirSync(join(repo, "teams"));
  writeFileSync(join(repo, "org.yaml"), stringify(org()));
  writeFileSync(join(repo, "teams/pagos.yaml"), stringify(team()));
  for (const args of [["init", "-q"], ["add", "."], ["-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "x"]]) spawnSync("git", ["-C", repo, ...args]);
  assert.match(cli(home, "org", "add", `file://${repo}`).stdout, /organización activa: acme/);
  assert.equal(cli(home, "team", "use", "pagos").status, 0);
  assert.match(cli(home, "session").stdout, /acme \(actualizada.*pagos/);
});
