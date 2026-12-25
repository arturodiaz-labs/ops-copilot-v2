import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { agentHook, checkReport, environments } from "./agents.ts";
import { saveCase } from "./cases.ts";
import { ensureAgents, environment, inCodex, named, pendingAgents } from "./codex.ts";
import { requestHook } from "./cost/codex.ts";
import { costCommand, costHook } from "./cost/report.ts";
import { saveDiagnosis } from "./diagnosis.ts";
import { ask, readWindow, setting } from "./ask.ts";
import { assess } from "./assess.ts";
import { evidence } from "./evidence.ts";
import { home, orgDir, readConfig, registerOrg, slug, teamFile, teamNames, UserError, writeConfig } from "./home.ts";
import { install, terminal } from "./install.ts";
import { validateLive } from "./live.ts";
import { blockedModel, context, load, loadOrg, loadTeam, type Org, type Team } from "./manifest.ts";
import { migrateOrg, migrateTeam } from "./migrate.ts";
import { access, telemetry } from "./modules.ts";
import { askNetwork, expiry, status as networkStatus } from "./network/ask.ts";
import { service, variable } from "./secrets.ts";
import { inspect } from "./inspect.ts";
import { patterns } from "./patterns.ts";
import { loadPostmortem, newPostmortem } from "./postmortem.ts";
import { git, link, publish, pull, remoteOf } from "./repo.ts";
import { listCases, review, showCase } from "./review.ts";
import { scan } from "./scan.ts";
import { connect, ensureDrawer } from "./setup.ts";
import { moduleSchemas, orgSchema, teamSchema } from "./schema.ts";
import { template } from "./template.ts";
import { validateCases, validateCatalog, validateOrg, validateStructure, validateTeam, type Report, type Use } from "./validate.ts";

const usage = `uso:
  org list | path | use <org> | add <carpeta o url de git> | sync | remote [url] | push
  org new <org> [--telemetry <módulo>] [--code <módulo>] [--network <módulo>] [--dir <carpeta>]
  team list | path [equipo] | use <equipo> | new <equipo>
  validate [archivo] [--dir <carpeta de la organización>] [--use bugs,attacks] [--live]
  context [flujo]
  triage --from <ISO-8601> --to <ISO-8601>
  evidence --flow <flujo> | --services <a,b> --from <ISO-8601> --to <ISO-8601>
  evidence --id <id> [--section <operación>]
  scan [--from <ISO-8601> --to <ISO-8601>]   (sin fechas, revisa lo último que permite max_window)
  patterns ["<patrón>, <patrón>"]
  diagnosis --evidence <id>   (lee el diagnóstico en YAML por la entrada estándar, lo valida y lo guarda)
  agent-check <agente>   (valida por la entrada estándar la respuesta de un agente)
  case --evidence <id>   (lee la descripción por la entrada estándar)
  case --evidence <id> --attach <archivo>.html
  case list [--pending] | show <caso>
  case review <caso> --verdict aprobado|corregido|rechazado [--cause <texto>] [--origin <servicio>] [--type bug|incidente|ataque] [--worked <texto>] [--note <texto>]
  postmortem new <caso>
  postmortem load <caso o archivo.md> [--check]
  cost [last | show <caso o evidencia> | summary [--by tipo|equipo|modelo|mes|entorno] [--from] [--to]]
  diagrams [auto | manual]
  telemetry [list | <operación>]
  code [list | <operación>]
  network [status | login | check | on | off | logout | list | <operación>] [--extra]
  network schema --text <palabra>
  network explore --evidence <id> --name <nombre> --purpose <pregunta> --dataset <dato> --select nombre=campo,... [--where campo=valor] --from --to
  network learned | use <consulta> | candidates <caso> | learn <caso> --query <consulta> --interpretation <texto> [--limits <texto>] | forget <consulta>
  install [--ref <rama>]   (instala el plugin y configura esta máquina, en tu terminal)
  setup [--use bugs,attacks,network] [--check] [--skip-login] [--diagrams yes|no]
  models [<modelo de los agentes> | inherit]   (del entorno actual)
  agents [--check]   (instala los agentes en Codex)
  get <campo de la organización>
  modules
  migrate <org> --from <carpeta del plugin V1> [--dir <carpeta>]`;

const forwarded = ["telemetry", "code", "evidence", "scan", "case", "diagnosis", "postmortem", "cost", "network"].includes(process.argv[2]);
const wrongFlag = (error: unknown) => (error as NodeJS.ErrnoException).code?.startsWith("ERR_PARSE_ARGS");
const fail = (error: unknown): void => {
  const command = process.argv[2];
  const hint = usage.split("\n").filter((l) => l.trimStart().startsWith(`${command} `)).join("\n");
  process.stderr.write(wrongFlag(error) ? `Opción no válida en '${command}': ${(error as Error).message.split(".")[0]}${hint ? `. Uso:\n${hint}` : ""}\n` : `${named((error as Error).message)}\n`);
};
const read = () => parseArgs({
  args: process.argv.slice(2, forwarded ? 3 : undefined),
  allowPositionals: true,
  options: {
    telemetry: { type: "string" },
    code: { type: "string" },
    network: { type: "string" },
    dir: { type: "string" },
    diagrams: { type: "string" },
    from: { type: "string" },
    to: { type: "string" },
    use: { type: "string", default: "bugs,attacks" },
    ref: { type: "string", default: "main" },
    live: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    check: { type: "boolean", default: false },
    "skip-login": { type: "boolean", default: false },
  },
});
let parsed: ReturnType<typeof read>;
try {
  parsed = read();
} catch (error) {
  fail(error);
  process.exit(1);
}
const { values: flags, positionals } = parsed;
const [command, action, name] = positionals;

const print = (text: string): void => void process.stdout.write(`${named(text)}\n`);

function create(file: string, content: string): void {
  if (existsSync(file)) throw new UserError(`Ya existe ${file}`);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
}

function pick(kind: string, module?: string): string {
  const options = Object.keys(moduleSchemas[kind]);
  if (!module || !options.includes(module)) throw new UserError(`Indica --${kind} con una de estas opciones: ${options.join(", ")}`);
  return module;
}

function newOrgDir(org: string): string {
  return resolve(flags.dir ?? join(home, "orgs", org));
}

function addOrg(source: string): void {
  if (!source) throw new UserError("Indica la carpeta o la url de git de la organización");
  if (existsSync(source)) {
    registerOrg(slug((load(join(source, "org.yaml")) as Org).org, "el campo org de org.yaml"), source);
    return;
  }
  const orgs = join(home, "orgs");
  mkdirSync(orgs, { recursive: true });
  const temp = mkdtempSync(join(orgs, ".nueva-"));
  try {
    execFileSync("git", ["clone", "--quiet", "--", source, temp], { stdio: "inherit" });
    const org = slug((load(join(temp, "org.yaml")) as Org).org, "el campo org de org.yaml");
    const dir = join(orgs, org);
    if (existsSync(dir)) throw new UserError(`Ya existe ${dir}`);
    renameSync(temp, dir);
    registerOrg(org, dir);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function sync(dir: string): string {
  if (!remoteOf(dir)) return "carpeta local";
  const state = pull(dir) ? "actualizada" : "sin actualizar";
  try {
    return `${state}, última versión del ${git(dir, "log", "-1", "--format=%cs")}`;
  } catch {
    return "sin commits";
  }
}

function org(): void {
  switch (action) {
    case "list":
      for (const [org, dir] of Object.entries(readConfig().orgs)) print(`${org === readConfig().org ? "* " : "  "}${org}: ${dir}`);
      return;
    case "path": return print(orgDir());
    case "use": {
      orgDir(name);
      writeConfig({ ...readConfig(), org: name, team: undefined, ready: undefined });
      return print(`organización activa: ${name}`);
    }
    case "add":
      addOrg(name);
      return print(`organización activa: ${readConfig().org} (${orgDir()})`);
    case "sync": return print(sync(orgDir()));
    case "remote": return print(name ? link(orgDir(), name, readConfig().org!) : remoteOf(orgDir()) ?? "sin repositorio remoto");
    case "push": {
      if (!remoteOf(orgDir())) throw new UserError("La organización no tiene repositorio remoto. Enlázalo con org remote <url>");
      return print(publish(orgDir(), ["org.yaml", "teams"], "Actualiza la organización y sus equipos"));
    }
    case "new": {
      const dir = newOrgDir(slug(name, "la organización"));
      const picks: Record<string, string> = flags.network ? { network: pick("network", flags.network) } : {};
      if (flags.telemetry || !flags.network) picks.telemetry = pick("telemetry", flags.telemetry);
      if (flags.code) picks.code = pick("code", flags.code);
      create(join(dir, "org.yaml"), template(orgSchema, { org: name }, picks));
      registerOrg(name, dir);
      return print(join(dir, "org.yaml"));
    }
    default: throw new UserError(usage);
  }
}

function team(): void {
  switch (action) {
    case "list":
      for (const team of teamNames()) print(`${team === readConfig().team ? "* " : "  "}${team}: ${teamFile(team)}`);
      return;
    case "path": return print(teamFile(name));
    case "use":
      teamFile(name);
      writeConfig({ ...readConfig(), team: name });
      return print(`equipo activo: ${name}`);
    case "new": {
      const file = join(orgDir(), "teams", `${slug(name, "el equipo")}.yaml`);
      create(file, template(teamSchema, { team: name }));
      writeConfig({ ...readConfig(), team: name });
      return print(file);
    }
    default: throw new UserError(usage);
  }
}

function show(title: string, { errors, warnings }: Report): boolean {
  print(`${title}: ${errors.length ? `${errors.length} errores` : "válido"}${warnings.length ? `, ${warnings.length} avisos` : ""}`);
  for (const error of new Set(errors)) print(`  ERROR ${error}`);
  for (const warning of new Set(warnings)) print(`  aviso ${warning}`);
  return errors.length === 0;
}

function readUses(): Use[] {
  const uses = flags.use.split(",") as Use[];
  if (uses.some((u) => !["bugs", "attacks", "network"].includes(u))) throw new UserError("--use acepta bugs, attacks y network, separados por coma");
  return uses;
}

async function validate(file?: string): Promise<void> {
  const uses = readUses();
  const dir = flags.dir ? resolve(flags.dir) : undefined;
  if (dir && file) throw new UserError("Usa un archivo o --dir, no ambos");
  const data = file ? (load(file) as Org | Team) : undefined;
  const isOrg = data && "modules" in data;
  const org = isOrg ? (data as Org) : loadOrg(dir);
  let ok = file && !isOrg ? true : show(`organización ${org.org}`, validateOrg(org, uses));
  const tidy = file ? true : [show("estructura", validateStructure(dir ?? orgDir())), show("casos", validateCases(dir ?? orgDir()))].every(Boolean);
  if (!ok || isOrg) {
    process.exitCode = ok ? 0 : 1;
    return;
  }
  ok = tidy;
  const active = teamNames(dir).map((t) => loadTeam(t, dir));
  const teams = data ? [data as Team] : active;
  for (const team of teams) {
    const report = validateTeam(team, org, uses);
    if (flags.live && !report.errors.length) {
      report.errors.push(...(await validateLive(org, team)).errors);
    }
    ok = show(`equipo ${team.team}`, report) && ok;
  }
  ok = show("catálogo de servicios", validateCatalog(data ? [...active.filter((t) => t.team !== (data as Team).team), data as Team] : active)) && ok;
  process.exitCode = ok ? 0 : 1;
}

function migrate(): void {
  const from = flags.from;
  if (!from) throw new UserError("Indica --from con la carpeta del plugin V1");
  const dir = newOrgDir(slug(action, "la organización"));
  create(join(dir, "org.yaml"), stringify(migrateOrg(load(join(from, "config", "org.yaml")) as object, action)));
  for (const team of teamNames(from).filter((t) => t !== "_template")) {
    create(join(dir, "teams", `${team}.yaml`), stringify(migrateTeam(load(join(from, "teams", `${team}.yaml`)) as object)));
  }
  registerOrg(action, dir);
  print(dir);
}

const greeting = (): string => {
  const config = readConfig();
  if (!config.org) return "Sin organización configurada. No se puede diagnosticar: sugiere /ops:setup.";
  const state = sync(orgDir());
  const org = loadOrg();
  const { errors } = validateOrg(org, []);
  if (errors.length) return `El manifiesto de la organización '${config.org}' tiene errores. Sugiere /ops:validate.`;
  const warning = expiry(org.org);
  if (!config.team) return `Organización activa: ${config.org} (${state}). Sin equipo activo: sugiere /ops:team.`;
  return `Organización activa: ${config.org} (${state}). Equipo activo: ${config.team}.${config.ready ? ` Listo para: ${config.ready.join(", ") || "nada, sugiere /ops:setup"}.` : ""} Para incidentes productivos usa la skill flow-diagnosis.${warning ? ` AVISO: ${warning}.` : ""}`;
};

async function runTriage(): Promise<void> {
  const { org, budgets } = setting();
  const { report } = await assess(telemetry(org), readWindow(flags.from, flags.to, budgets.max_window), budgets.scan_limit_gb, org.timezone as string);
  print(stringify(report, { lineWidth: 0 }).trimEnd());
}

async function setup(): Promise<void> {
  if (flags.diagrams && !["yes", "no"].includes(flags.diagrams)) throw new UserError("--diagrams lleva yes o no");
  const uses = readUses();
  const org = loadOrg();
  if (validateOrg(org, uses).errors.length) throw new UserError(`El manifiesto no es válido para ese uso. Ejecuta validate --use ${flags.use}`);
  const { telemetry, code } = org.modules;
  const mode = { check: flags.check, skipLogin: flags["skip-login"] };
  const link = (m: NonNullable<typeof telemetry>) => connect(m.name, access[m.name], m.config, mode, print);
  const edge = uses.includes("network") && (await networkStatus(print).catch((error) => {
    if (!(error instanceof UserError)) throw error;
    print(`== red\nFALTA: ${error.message}`);
    return false;
  }));
  const measured = uses.some((u) => u !== "network") && telemetry !== undefined && link(telemetry);
  const readable = uses.includes("bugs") && code !== undefined && link(code);
  if (flags.diagrams === "yes") ensureDrawer(flags.check, print);
  const ready = uses.filter((u) => (u === "network" ? edge : measured && (u === "attacks" || readable)));
  if (ready.join() === "network") print("Solo red: verás qué pasó en el borde. El impacto en los servicios queda sin medir");
  else if (!uses.includes("bugs")) print("Sin acceso al código: en un ataque, la vulnerabilidad queda sin confirmar");
  print(`Listo para: ${ready.join(", ") || "nada"}`);
  if (ready.length < uses.length) print(`No está listo para: ${uses.filter((u) => !ready.includes(u)).join(", ")}`);
  const config = readConfig();
  if (!config.team) print("Falta elegir equipo: team list y team use <equipo>, o team new <equipo>");
  if (!flags.check) writeConfig({ ...config, ready, ...(flags.diagrams ? { diagrams: flags.diagrams === "yes" ? "auto" : "manual" } : {}) });
  process.exitCode = ready.length < uses.length || !config.team ? 1 : 0;
}

async function installHere(): Promise<void> {
  if (!process.stdin.isTTY) throw new UserError("install hace preguntas: ejecútalo en tu terminal");
  const done = await install(flags.ref, {
    ask: terminal,
    print,
    addOrg,
    login: () => askNetwork(["login"], print),
    setup: (uses) => {
      flags.use = uses;
      return setup();
    },
  });
  if (!done) process.exitCode = 1;
}

const stdin = () => readFileSync(0, "utf8");

function agentCheck(agent?: string): void {
  const errors = checkReport(agent ?? "", stdin());
  print(errors.length ? errors.map((e) => `ERROR ${e}`).join("\n") : "válido");
  process.exitCode = errors.length ? 1 : 0;
}

const deny = (reason: string) => reason && JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } });
type Shell = { model?: string; tool_input?: { command?: string } };

const guardToken = ({ tool_input }: Shell) => deny([service, variable].some((name) => tool_input?.command?.includes(name)) ? "El token de red no se lee desde el agente. Usa las operaciones de network" : "");
const guardCheck = ({ tool_input }: Shell) => deny(/cli\.mjs["']? hook check\b/.test(tool_input?.command ?? "") ? "Los bloqueos están activos" : "");
const guardCommand = (event: Shell) => guardCheck(event) || guardToken(event) || guardModel(event);

function hook(event?: string): void {
  if (event === "check") return print("AVISO: los bloqueos no están activos. Aprueba los hooks de ops en /hooks");
  const run = { agent: agentHook, stop: costHook, request: requestHook, secrets: guardToken, model: guardModel, command: guardCommand }[event ?? ""];
  if (!run) throw new UserError("Usa hook agent, stop, request, secrets, model, command o check");
  try {
    const answer = run(JSON.parse(stdin()));
    if (answer) print(answer);
  } catch {}
}

function cases([verb, ...rest]: string[]): string {
  if (verb === "list") return listCases(rest);
  if (verb === "show") return showCase(rest[0]);
  if (verb === "review") return review(rest);
  return saveCase(process.argv.slice(3), stdin);
}

function postmortem([verb, ...rest]: string[]): string {
  if (verb === "new") return newPostmortem(rest[0]);
  if (verb === "load") return loadPostmortem(rest);
  throw new UserError("Usa postmortem new <caso> o postmortem load <caso o archivo.md> [--check]");
}

function diagrams(mode?: string): void {
  if (mode && mode !== "auto" && mode !== "manual") throw new UserError("Usa auto o manual");
  if (mode) writeConfig({ ...readConfig(), diagrams: mode as "auto" | "manual" });
  print(`diagramas: ${readConfig().diagrams ?? "auto"}`);
}

function models(agent?: string): void {
  const name = environment();
  const { alias } = environments[name];
  if (agent) writeConfig({ ...readConfig(), agent_models: { ...readConfig().agent_models, [name]: agent === "inherit" ? undefined : agent } });
  if (agent && agent !== "inherit" && alias && !alias.includes(agent)) print(`AVISO: ${name} solo acepta un alias al lanzar un agente: ${alias.join(", ")}`);
  print(`modelo de los agentes en ${name}: ${readConfig().agent_models?.[name] ?? "el que trae cada agente"}\nmodelos permitidos: ${loadOrg().data_policy?.allowed_models?.join(", ") ?? "sin lista en data_policy.allowed_models: no se comprueba ninguno"}`);
}

const guardModel = ({ model, tool_input }: Shell) => {
  if (!readConfig().org || !/cli\.mjs["']? (evidence|scan|telemetry|code|network|diagnosis|triage)\b/.test(tool_input?.command ?? "")) return "";
  return deny(blockedModel(model ?? process.env.OPS_COPILOT_MODEL, loadOrg(), readConfig().team ? loadTeam() : undefined));
};

function get(path?: string): void {
  const value = path?.split(".").reduce<any>((node, key) => node?.[key], loadOrg());
  if (value !== undefined) print(typeof value === "object" ? stringify(value).trimEnd() : String(value));
}

try {
  switch (command) {
    case "org": org(); break;
    case "team": team(); break;
    case "validate": await validate(action); break;
    case "context": print(stringify({ ready_for: readConfig().ready, diagrams: readConfig().diagrams ?? "auto", agent_model: readConfig().agent_models?.[environment()], ...(inCodex() && pendingAgents().length ? { agents: "sin instalar o de otra versión: haz su trabajo en secuencia y sugiere ejecutar cli agents" } : {}), ...(context(loadOrg(), loadTeam(), action) as object) }, { lineWidth: 0 }).trimEnd()); break;
    case "triage": await runTriage(); break;
    case "evidence": print(await evidence(process.argv.slice(3))); break;
    case "scan": print(await scan(process.argv.slice(3))); break;
    case "patterns": print(patterns(positionals.slice(1))); break;
    case "case": print(cases(process.argv.slice(3))); break;
    case "diagnosis": print(saveDiagnosis(process.argv.slice(3), stdin)); break;
    case "agent-check": agentCheck(action); break;
    case "hook": hook(action); break;
    case "cost": print(costCommand(process.argv.slice(3))); break;
    case "postmortem": print(postmortem(process.argv.slice(3))); break;
    case "diagrams": diagrams(action); break;
    case "models": models(action); break;
    case "agents": ensureAgents(flags.check, print); break;
    case "telemetry": print(await ask(process.argv.slice(3))); break;
    case "code": print(await inspect(process.argv.slice(3))); break;
    case "install": await installHere(); break;
    case "setup": await setup(); break;
    case "network": await askNetwork(process.argv.slice(3), print); break;
    case "get": get(action); break;
    case "modules": for (const [kind, options] of Object.entries(moduleSchemas)) print(`${kind}: ${Object.keys(options).join(", ")}`); break;
    case "migrate": migrate(); break;
    case "session": print(flags.json ? JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: `ops: ${greeting()}` } }) : greeting()); break;
    default: throw new UserError(usage);
  }
} catch (error) {
  if (!(error instanceof UserError) && !wrongFlag(error)) throw error;
  fail(error);
  process.exitCode = 1;
}
