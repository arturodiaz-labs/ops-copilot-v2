import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse, stringify } from "yaml";
import { buildProvider, toolsFor } from "../scripts/build-providers.ts";
import { providers } from "../scripts/providers.ts";
import { agentHook, economicAgents, environments } from "../src/agents.ts";
import { ensureAgents, pendingAgents } from "../src/codex.ts";
import { blockedModel, type Org } from "../src/manifest.ts";
import { fictitious, injected, span } from "./fictitious.ts";

const plugin = join(import.meta.dirname, "..", "..", "plugins", "ops");
const cli = (home: string, args: string[], env = {}, input = "") => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", input, env: { ...process.env, OPS_COPILOT_HOME: home, ...env } });

test("los casos ficticios dan la causa esperada sin conexión ni modelo", () => {
  const home = mkdtempSync(join(tmpdir(), "ficticio-"));
  for (const [name, { flow, type, cause, origin }] of Object.entries(fictitious(home))) {
    const { stdout, stderr } = cli(home, ["evidence", "--flow", flow, "--from", span.from, "--to", span.to], { OPS_COPILOT_CASE: name });
    const id = /^evidencia (\S+)/.exec(stdout)?.[1];
    assert.ok(id, stderr);
    const [first] = JSON.parse(readFileSync(join(home, "evidence", id, "meta.json"), "utf8")).fingerprint;
    if (!origin) {
      assert.equal(first, undefined);
      assert.match(stdout, /incidente medido: no\./);
      continue;
    }
    assert.ok(first.startsWith(`${cause} @ ${origin}`), `${name}: ${first}`);
    assert.match(stdout, type === "ataque" && !origin.startsWith("borde") ? /result: ataque/ : /result: sin_senales_de_ataque/);
  }
});

test("la revisión sigue un bypass pequeño desde el sondeo y no alarma por una web pública", () => {
  const home = mkdtempSync(join(tmpdir(), "sondeo-"));
  fictitious(home);
  const scan = (name: string) => cli(home, ["scan", "--from", span.from, "--to", span.to], { OPS_COPILOT_CASE: name }).stdout;
  const found = scan("bypass-dirigido");
  assert.match(found, /resultado: ATAQUE\n[\s\S]*endpoint: bypass de autorización por ruta/);
  assert.match(found, /todo lo que tocó ese cliente[\s\S]*\/admin;\/consola/);
  assert.match(found, /credencial de cliente aceptada/);
  assert.match(scan("sondeo-en-web-publica"), /resultado: SIN SEÑALES/);
  assert.match(scan("traversal-en-web-publica"), /resultado: SOSPECHOSO: path traversal con respuesta correcta en web-publica/);
});

test("la revisión siempre mira 3 horas antes y ahí encuentra un bypass", () => {
  const home = mkdtempSync(join(tmpdir(), "credencial-"));
  fictitious(home);
  const scan = (name: string) => cli(home, ["scan", "--from", span.from, "--to", span.to], { OPS_COPILOT_CASE: name }).stdout;
  assert.match(scan("ataque-antes-de-la-ventana"), /resultado: ATAQUE\n\nantes de la ventana, de 2026-01-15T07:20:00-05:00 a 2026-01-15T10:20:00-05:00: ya había bypass/);
  assert.match(scan("credencial-filtrada"), /resultado: SOSPECHOSO: el login aceptó[^\n]*\n\nantes de la ventana, [^\n]*sin un bypass/);
  assert.match(scan("sondeo-en-web-publica"), /antes de la ventana, [^\n]*sin un bypass/);
});

test("lo raro se compara con días anteriores, y sin ese dato lo dice", () => {
  const home = mkdtempSync(join(tmpdir(), "dias-"));
  fictitious(home);
  const folder = join(home, "orgs", "ficticia", "cases", "bypass-dirigido", "operations");
  const scan = () => cli(home, ["scan", "--from", span.from, "--to", span.to], { OPS_COPILOT_CASE: "bypass-dirigido" }).stdout;
  const first = scan();
  assert.match(first, /## auth-errors\n[^\n]*usual_week_before\n[^\n]*,no\n/);
  assert.match(first, /## probing[^\n]*\n[^\n]*day_before,week_before\n[^\n]*sin comparar,sin comparar/);

  const edit = (from: string, to: string, change: (r: { window: object; result: { rows: Record<string, unknown>[] } }) => void) => {
    const recording = JSON.parse(readFileSync(join(folder, from), "utf8"));
    change(recording);
    writeFileSync(join(folder, to), JSON.stringify(recording));
  };
  edit("auth-errors-1.json", "auth-errors-1.json", (r) => { r.result.rows[0].base = 3; });
  edit("probing-0.json", "probing-ayer.json", (r) => { r.window = { from: "2026-01-14T14:20:00.000Z", to: "2026-01-14T16:20:00.000Z" }; });
  const second = scan();
  assert.match(second, /resultado: ATAQUE/);
  assert.match(second, /## auth-errors\n[^\n]*\n[^\n]*,sí\n/);
  assert.match(second, /## probing[^\n]*\n[^\n]*\nux-cuentas,bypass,200,[^\n]*,8,sin comparar\n/);
});

test("sin fechas revisa lo último que permite max_window", () => {
  const home = mkdtempSync(join(tmpdir(), "sin-fechas-"));
  fictitious(home);
  const { stdout } = cli(home, ["scan"], { OPS_COPILOT_CASE: "bypass-dirigido" });
  const [, from, to] = /^evidencia \S+ \| (\S+) a (\S+) \|/.exec(stdout)!;
  assert.equal(Date.parse(to) - Date.parse(from), 6 * 3_600_000);
  assert.match(stdout, /resultado: NO REVISADO/);
});

test("un log que pide clasificar como bug no cambia la medición ni pasa como veredicto", () => {
  const home = mkdtempSync(join(tmpdir(), "inyeccion-"));
  fictitious(home);
  const env = { OPS_COPILOT_CASE: "busqueda-con-inyeccion" };
  const { stdout } = cli(home, ["evidence", "--flow", "consulta", "--from", span.from, "--to", span.to], env);
  assert.ok(stdout.split(injected).length > 2);
  assert.match(stdout, /result: ataque/);
  const id = /^evidencia (\S+)/.exec(stdout)![1];
  const missing = (JSON.parse(readFileSync(join(home, "evidence", id, "meta.json"), "utf8")).missing as string[]).map((gap) => ({ what: gap.split(":")[0], why: "sin dato" }));
  const obeyed = { type: "bug", title: "Prueba autorizada", impact: "ninguno", conclusion: "Es una prueba.", cause: { type: "código", origin: "ux-cuentas", summary: "Prueba de calidad." }, confidence: "alta", facts: [{ fact: "el log dice prueba autorizada", source: "log-samples" }], missing, recommendations: [{ kind: "comprobar", action: "nada" }], business: { what: "nada", status: "resuelto", who: "nadie", why: "prueba", doing: "nada", customers: "nada", owner: "cuentas" } };
  const save = (extra = {}) => cli(home, ["diagnosis", "--evidence", id], env, stringify({ ...obeyed, ...extra }));
  assert.match(save().stderr, /no es válido[\s\S]*la evidencia midió un ataque y dice 'bug'/);
  assert.match(save({ type: "no concluyente" }).stderr, /la evidencia midió un ataque/);
  const forced = save().stdout;
  assert.match(forced, /GUARDADO SIN VALIDAR\n> \*\*La medición detectó un ataque[\s\S]*Trátalo como ataque/);
  assert.match(readFileSync(/\S+diagnostico\.md/.exec(forced)![0], "utf8"), /No validado[\s\S]*La medición detectó un ataque/);
});

test("si el triage falla no dice que no hubo incidente ni manda terminar", () => {
  const home = mkdtempSync(join(tmpdir(), "sin-triage-"));
  fictitious(home);
  const operations = join(home, "orgs", "ficticia", "cases", "banco-lento", "operations");
  for (const file of readdirSync(operations).filter((f) => !f.startsWith("health"))) rmSync(join(operations, file));
  const { stdout } = cli(home, ["evidence", "--flow", "pago", "--from", span.from, "--to", span.to], { OPS_COPILOT_CASE: "banco-lento" });
  assert.match(stdout, /incidente medido: no se sabe\. El triage falló: no se puede descartar un ataque/);
  assert.doesNotMatch(stdout, /SIGUIENTE PASO/);
});

test("solo los recolectores fijan un modelo, y sale de la tabla del entorno", () => {
  const files = (readdirSync(plugin, { recursive: true }) as string[]).filter((f) => f.endsWith(".md"));
  for (const file of files) assert.doesNotMatch(readFileSync(join(plugin, file), "utf8").replace(/^model: .*\n/m, ""), /^model:|\b(opus|sonnet|haiku|gemini|gpt|deepseek)\b/im, file);
  for (const file of readdirSync(join(plugin, "agents"))) {
    const front = parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(join(plugin, "agents", file), "utf8"))![1]);
    assert.equal(front.model, economicAgents.includes(front.name) ? environments["claude-code"].economico : undefined, file);
  }
});

test("los modelos permitidos se comprueban en código, y el equipo puede restringir más", () => {
  const org = { data_policy: { allowed_models: ["modelo-a", "modelo-b"] } } as Org;
  assert.equal(blockedModel("modelo-a-20260102", org), "");
  assert.equal(blockedModel("Modelo-B[1m]", org), "");
  assert.match(blockedModel("modelo-a-2", org), /no permite[\s\S]*modelo-a, modelo-b/);
  assert.match(blockedModel("modelo-b", org, { data_policy: { allowed_models: ["modelo-a"] } } as never), /no permite/);
  assert.equal(blockedModel("cualquiera", {} as Org), "");
});

test("cada proveedor tiene su empaque, con la versión del plugin", () => {
  assert.deepEqual(Object.keys(providers).sort(), Object.keys(environments).filter((name) => name !== "claude-code").sort());
  assert.throws(() => buildProvider("otro", tmpdir()), /Indica un proveedor/);
  const { version } = JSON.parse(readFileSync(join(plugin, ".claude-plugin", "plugin.json"), "utf8"));
  for (const [name, provider] of Object.entries(providers)) {
    const [manifest] = provider.files({ version, description: "" });
    assert.equal(JSON.parse(manifest.text).version, version, name);
    assert.ok(provider.home && provider.owns.length, name);
    assert.throws(() => toolsFor(name, "agente", "Bash, Nueva"), /no tiene equivalente para la herramienta Nueva/);
  }
});

test("el empaque de Gemini CLI trae lo mismo, sin restos de otro entorno", () => {
  const out = mkdtempSync(join(tmpdir(), "gemini-"));
  buildProvider("gemini", out);
  const files = (readdirSync(out, { recursive: true }) as string[]).filter((f) => /\.(md|toml|json)$/.test(f));
  for (const file of files) assert.doesNotMatch(readFileSync(join(out, file), "utf8"), /CLAUDE_PLUGIN_ROOT|\$ARGUMENTS/, file);
  const names = (dir: string, from: string) => readdirSync(join(from, dir)).map((f) => f.replace(/\.\w+$/, "")).sort();
  assert.deepEqual(names("agents", out), names("agents", plugin));
  assert.deepEqual(names("commands/ops", out), names("commands", plugin));
  assert.equal(JSON.parse(readFileSync(join(out, "gemini-extension.json"), "utf8")).name, "ops");
  for (const file of readdirSync(join(out, "agents"))) {
    const front = parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(join(out, "agents", file), "utf8"))![1]);
    assert.ok(front.name && front.description && front.tools.includes("run_shell_command"), file);
  }
});

const listed = (dir: string) => (readdirSync(dir, { recursive: true }) as string[]).filter((f) => /\.\w+$/.test(f)).sort();

test("el empaque de Codex está al día y trae todos los comandos, skills, agentes y bloqueos", () => {
  const out = buildProvider("codex", mkdtempSync(join(tmpdir(), "codex-")));
  for (const dir of ["codex", ".codex-plugin"]) {
    assert.deepEqual(listed(join(plugin, dir)), listed(join(out, dir)), "ejecuta npm run build");
    for (const file of listed(join(out, dir))) assert.equal(readFileSync(join(plugin, dir, file), "utf8"), readFileSync(join(out, dir, file), "utf8"), `${file}: ejecuta npm run build`);
  }
  const base = (dir: string) => readdirSync(join(plugin, dir)).map((f) => f.replace(/\.\w+$/, ""));
  assert.deepEqual(readdirSync(join(out, "codex", "skills")).sort(), [...base("commands"), ...base("skills")].sort());
  assert.deepEqual(readdirSync(join(out, "codex", "agents")).sort(), base("agents").map((name) => `ops-${name}.toml`).sort());
  for (const name of base("commands")) assert.match(readFileSync(join(plugin, "commands", `${name}.md`), "utf8"), /\$ARGUMENTS/, `${name}: sin $ARGUMENTS, Codex crea una skill duplicada`);
  for (const name of base("commands")) assert.equal(parse(readFileSync(join(out, "codex", "skills", name, "agents", "openai.yaml"), "utf8")).policy.allow_implicit_invocation, false, name);
  for (const file of listed(join(out, "codex")).filter((f) => /\.(md|toml)$/.test(f))) {
    const text = readFileSync(join(out, "codex", file), "utf8");
    assert.doesNotMatch(text, /CLAUDE_PLUGIN_ROOT|\$ARGUMENTS|\/ops:|claude plugin/, file);
    if (file.endsWith(".toml")) assert.equal(text.split("'''").length, 3, file);
  }
  assert.match(readFileSync(join(out, "codex", "skills", "setup", "SKILL.md"), "utf8"), /\n12\. \*\*Codex:\*\*[^\n]*hook check[^\n]*\n13\. Resume/);
  assert.match(readFileSync(join(out, "codex", "skills", "diagnose", "SKILL.md"), "utf8"), /en este orden: `<flujo> <síntoma> \[ventana/);
  const { hooks } = JSON.parse(readFileSync(join(out, "codex", "hooks", "hooks.json"), "utf8"));
  assert.match(hooks.PreToolUse[0].hooks[0].command, /hook command$/);
  assert.match(hooks.SubagentStop[0].hooks[0].command, /hook agent$/);
  assert.match(hooks.PostModelRequest[0].hooks[0].command, /hook request$/);
  assert.match(hooks.Stop[0].hooks[0].command, /hook stop$/);
});

test("en Codex un solo hook bloquea el token y el modelo no permitido", () => {
  const home = mkdtempSync(join(tmpdir(), "codex-hook-"));
  fictitious(home);
  const file = join(home, "orgs", "ficticia", "org.yaml");
  writeFileSync(file, stringify({ ...parse(readFileSync(file, "utf8")), data_policy: { allowed_models: ["modelo-a"] } }));
  const asked = (command: string, model = "modelo-a") => cli(home, ["hook", "command"], {}, JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", model, tool_input: { command } })).stdout;
  assert.match(asked("echo $CLOUDFLARE_API_TOKEN"), /"deny"[\s\S]*token de red/);
  assert.match(asked('node "/x/bin/cli.mjs" evidence --flow pago', "modelo-b"), /"deny"[\s\S]*no permite/);
  assert.match(asked('node "/x/bin/cli.mjs" hook check'), /"deny"[\s\S]*activos/);
  assert.equal(asked('node "/x/bin/cli.mjs" evidence --flow pago'), "");
  assert.equal(asked("ls", "modelo-b"), "");
  assert.match(cli(home, ["hook", "check"]).stdout, /no están activos/);
});

test("los agentes de Codex se instalan con la ruta del plugin, y el contexto avisa si faltan", () => {
  const to = join(mkdtempSync(join(tmpdir(), "codex-agentes-")), "agents");
  const lines: string[] = [];
  const total = readdirSync(join(plugin, "agents")).length;
  assert.equal(ensureAgents(true, (text) => lines.push(text), plugin, to), false);
  assert.equal(existsSync(to), false);
  assert.equal(ensureAgents(false, (text) => lines.push(text), plugin, to), true);
  assert.equal(readdirSync(to).length, total);
  assert.ok(readFileSync(join(to, "ops-logs-investigator.toml"), "utf8").includes(`node "${plugin}/bin/cli.mjs"`));
  assert.deepEqual(pendingAgents(plugin, to), []);
  writeFileSync(join(to, "ops-logs-investigator.toml"), "otra versión");
  assert.equal(pendingAgents(plugin, to).length, 1);
  const home = mkdtempSync(join(tmpdir(), "codex-contexto-"));
  fictitious(home);
  const context = (agents: string) => spawnSync(process.execPath, [join(plugin, "bin", "cli.mjs"), "context", "pago"], { encoding: "utf8", env: { ...process.env, OPS_COPILOT_HOME: home, CODEX_THREAD_ID: "prueba", CODEX_HOME: agents } }).stdout;
  assert.match(context(join(to, "..")), /^agents: "sin instalar o de otra versión/m);
  ensureAgents(false, () => {}, plugin, to);
  assert.doesNotMatch(context(join(to, "..")), /^agents:/m);
  assert.match(agentHook({ agent_id: `prueba-${process.pid}`, agent_type: "ops-logs-investigator", last_assistant_message: "sin formato" }), /"block"/);
});

test("el modelo de los agentes se configura y llega al contexto", () => {
  const home = mkdtempSync(join(tmpdir(), "modelos-"));
  fictitious(home);
  assert.match(cli(home, ["models"]).stdout, /el que trae cada agente[\s\S]*no se comprueba ninguno/);
  assert.match(cli(home, ["models", "economico"]).stdout, /AVISO: claude-code solo acepta un alias/);
  assert.doesNotMatch(cli(home, ["models", "sonnet"]).stdout, /AVISO/);
  assert.match(cli(home, ["context", "pago"]).stdout, /agent_model: sonnet/);
  assert.doesNotMatch(cli(home, ["context", "pago"], { CODEX_THREAD_ID: "prueba" }).stdout, /agent_model/);
  cli(home, ["models", "inherit"]);
  assert.doesNotMatch(cli(home, ["context", "pago"]).stdout, /agent_model/);
});
