import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Command, System } from "../src/setup.ts";
import { fictitious } from "./fictitious.ts";

const home = mkdtempSync(join(tmpdir(), "instalar-"));
process.env.OPS_COPILOT_HOME = home;
process.env.CODEX_HOME = join(home, "codex");
const { install, source } = await import("../src/install.ts");
const { readConfig, registerOrg, writeConfig } = await import("../src/home.ts");

const root = join(import.meta.dirname, "..", "..");
const plugin = join(root, "plugins", "ops");

async function go(present: string[], answers: string[], { ref = "main", failing = "", invalid = false } = {}) {
  const done: string[] = [];
  const lines: string[] = [];
  const uses: string[] = [];
  const on = {
    windows: false,
    works: ([command, ...args]: Command) => {
      if (command === "which") return present.includes(args[0]);
      if (command !== "git") done.push([command, ...args].join(" "));
      return true;
    },
    read: (command: Command) => {
      done.push(command.join(" "));
      return command.includes("list") ? '[{"id": "diagram-design@diagram-design"}]' : JSON.stringify({ installedPath: plugin });
    },
    run: (command: Command) => {
      done.push(command.join(" "));
      if (failing && command[0] === failing) throw new Error("sin red");
    },
  } as unknown as System;
  const ok = await install(ref, {
    on,
    print: (text) => void lines.push(text),
    ask: async () => answers.shift() ?? assert.fail(`pregunta de más: ${lines.slice(-6).join("\n")}`),
    addOrg: (from) => registerOrg("acme", from),
    login: async () => {},
    setup: async (use) => {
      if (invalid) throw new Error("El manifiesto no es válido");
      uses.push(use);
    },
  });
  assert.deepEqual(answers, []);
  return { ok, done, uses, text: lines.join("\n") };
}

test("sin organización instala en los dos entornos, con un modelo para cada uno", async () => {
  const { ok, done, uses, text } = await go(["claude", "codex"], ["", "3", "2", "modelo-x", "", "2", "2", ""], { ref: "feat/prueba" });
  assert.equal(ok, true);
  assert.deepEqual(done, [
    "claude plugin marketplace remove ops-copilot",
    `claude plugin marketplace add ${source}#feat/prueba`,
    "claude plugin install ops@ops-copilot",
    "codex plugin remove ops@ops-copilot",
    "codex plugin marketplace remove ops-copilot",
    `codex plugin marketplace add ${source} --ref feat/prueba`,
    "codex plugin add ops@ops-copilot --json",
  ]);
  assert.deepEqual([readConfig().agent_models, readConfig().diagrams, uses], [{ "claude-code": "sonnet", codex: "modelo-x" }, "manual", []]);
  assert.match(readFileSync(join(home, "codex", "agents", "ops-logs-investigator.toml"), "utf8"), new RegExp(JSON.stringify(plugin).slice(1, -1).replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")));
  assert.match(text, /\/hooks[\s\S]*\$ops:setup/);
});

test("al repetirlo propone lo que ya estaba elegido y configura la organización", async () => {
  fictitious(home);
  writeConfig({ ...readConfig(), agent_models: { "claude-code": "sonnet" }, diagrams: "manual" });
  const { uses, text } = await go(["claude"], ["", "", "3", "", "", "2", "", ""]);
  assert.deepEqual([uses, readConfig().agent_models?.["claude-code"], readConfig().diagrams], [["attacks,network"], "sonnet", "manual"]);
  assert.doesNotMatch(text, /Codex/);
});

test("si algo falla lo dice, y si la persona no confirma no instala", async () => {
  const failed = await go(["claude", "codex"], ["", "", "", "", "", "", "", "", ""], { failing: "claude" });
  assert.equal(failed.ok, false);
  assert.match(failed.text, /no se pudo instalar en Claude Code[\s\S]*- Codex:/);
  assert.doesNotMatch(failed.text, /- Claude Code:/);
  const invalid = await go(["claude"], ["", "", "", "", "", "", "", ""], { invalid: true });
  assert.equal(invalid.ok, false);
  assert.match(invalid.text, /ERROR: El manifiesto no es válido[\s\S]*- Claude Code:/);
  await assert.rejects(go(["claude"], ["", "", "", "", "", "", "", "2"]), /No instalé nada/);
  await assert.rejects(go([], []), /No encontré Claude Code ni Codex/);
  await assert.rejects(go(["claude"], [], { ref: "main; ls" }), /nombre de una rama/);
});

test("vuelve a preguntar si la respuesta o la organización no sirven", async () => {
  writeConfig({ orgs: {} });
  const { text } = await go(["claude"], ["", "9", "1", "", "1", join(home, "no-existe"), "3", "", ""]);
  assert.match(text, /Escribe un número del 1 al 5[\s\S]*ERROR: /);
});

test("el instalador exige una terminal y sus scripts se pueden leer", () => {
  const piped = spawnSync(process.execPath, [join(root, "core/src/cli.ts"), "install"], { encoding: "utf8", input: "" });
  assert.match(piped.stderr, /ejecútalo en tu terminal/);
  if (process.platform === "win32") execFileSync("powershell", ["-NoProfile", "-Command", `[void][scriptblock]::Create((Get-Content -Raw '${join(root, "install.ps1")}'))`]);
  else execFileSync("bash", ["-n", join(root, "install.sh")]);
});
