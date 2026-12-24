import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { buildProvider, toolsFor } from "../scripts/build-providers.ts";
import { providers } from "../scripts/providers.ts";
import { economicAgents, environments } from "../src/agents.ts";
import { blockedModel, type Org } from "../src/manifest.ts";
import { fictitious, span } from "./fictitious.ts";

const plugin = join(import.meta.dirname, "..", "..", "plugins", "ops");
const cli = (home: string, args: string[], env = {}, input = "") => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", input, env: { ...process.env, OPS_COPILOT_HOME: home, ...env } });

test("los casos ficticios dan la causa esperada sin conexión ni modelo", () => {
  const home = mkdtempSync(join(tmpdir(), "ficticio-"));
  for (const [name, { flow, type, cause, origin }] of Object.entries(fictitious(home))) {
    const { stdout, stderr } = cli(home, ["evidence", "--flow", flow, "--from", span.from, "--to", span.to], { OPS_COPILOT_CASE: name });
    const id = /^evidencia (\S+)/.exec(stdout)?.[1];
    assert.ok(id, stderr);
    const [first] = JSON.parse(readFileSync(join(home, "evidence", id, "meta.json"), "utf8")).fingerprint;
    assert.ok(first.startsWith(`${cause} @ ${origin}`), `${name}: ${first}`);
    assert.match(stdout, type === "ataque" && !origin.startsWith("borde") ? /result: ataque/ : /result: sin_senales_de_ataque/);
  }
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

test("el modelo de los agentes se configura y llega al contexto", () => {
  const home = mkdtempSync(join(tmpdir(), "modelos-"));
  fictitious(home);
  assert.match(cli(home, ["models"]).stdout, /el que trae cada agente[\s\S]*no se comprueba ninguno/);
  assert.match(cli(home, ["models", "economico"]).stdout, /AVISO: claude-code solo acepta un alias/);
  assert.doesNotMatch(cli(home, ["models", "sonnet"]).stdout, /AVISO/);
  assert.match(cli(home, ["context", "pago"]).stdout, /agent_model: sonnet/);
  cli(home, ["models", "inherit"]);
  assert.doesNotMatch(cli(home, ["context", "pago"]).stdout, /agent_model/);
});
