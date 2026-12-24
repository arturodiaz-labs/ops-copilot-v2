import assert from "node:assert/strict";
import { test } from "node:test";
import { access } from "../src/modules.ts";
import { connect, ensureDrawer, type Command, type System } from "../src/setup.ts";

const config = { context: "acme", environment: "https://acme.example.com", tenant: "t" };

function machine(windows: boolean, present: string[], signedIn = false) {
  const has = new Set(present);
  const done: string[] = [];
  const lines: string[] = [];
  const on: System = {
    windows,
    works: ([command, ...args]: Command) => (command === (windows ? "where" : "which") ? has.has(args[0]) : has.has(command) && signedIn),
    read: () => "",
    install: (command) => {
      done.push(command.join(" "));
      has.add(command.includes("Microsoft.AzureCLI") || command.includes("azure-cli") ? "az" : "dtctl");
    },
    run: (command) => {
      done.push(command.slice(0, 3).join(" "));
      signedIn = true;
    },
  };
  const go = (name: string, mode = {}) => connect(name, access[name], config, { check: false, skipLogin: false, ...mode }, (text) => lines.push(text), on);
  return { go, done, lines };
}

test("instala y conecta en Mac y en Windows con el instalador de cada sistema", () => {
  const mac = machine(false, ["brew"]);
  assert.equal(mac.go("dynatrace"), true);
  assert.deepEqual(mac.done, ["brew install dtctl", "dtctl auth login", "dtctl config set-context"]);
  const windows = machine(true, ["winget", "powershell"]);
  assert.equal(windows.go("azure-devops"), true);
  assert.match(windows.done[0], /^winget install --exact --id Microsoft\.AzureCLI /);
  assert.equal(machine(true, ["winget", "powershell"]).go("dynatrace"), true);
});

test("la revisión previa no instala ni inicia sesión", () => {
  const empty = machine(true, ["winget", "powershell"]);
  assert.equal(empty.go("azure-devops", { check: true }), false);
  assert.match(empty.lines[1], /lo instala con: winget/);
  const signedOut = machine(false, ["dtctl"]);
  assert.equal(signedOut.go("dynatrace", { check: true }), false);
  assert.match(signedOut.lines[1], /iniciar sesión: dtctl auth login/);
  assert.deepEqual([...empty.done, ...signedOut.done], []);
});

test("si no hay instalador, dice de dónde bajar la herramienta", () => {
  for (const windows of [true, false]) {
    const bare = machine(windows, []);
    assert.equal(bare.go("azure-devops"), false);
    assert.match(bare.lines[1], /a mano desde https:/);
    assert.deepEqual(bare.done, []);
  }
});

test("instala el plugin de diagramas solo si falta y no frena el setup si falla", () => {
  const place = (present: boolean, works = true) => {
    const done: string[] = [];
    const lines: string[] = [];
    const on = { read: () => (present ? '[{"id": "diagram-design@diagram-design"}]' : "[]"), run: (command: Command) => {
      if (!works) throw new Error("sin red");
      done.push(command.join(" "));
      present = done.length === 2;
    } } as unknown as System;
    return { done, lines, go: (check = false, codex = false) => ensureDrawer(check, (text) => lines.push(text), on, codex) };
  };
  const ready = place(true);
  assert.equal(ready.go(), true);
  assert.deepEqual(ready.done, []);
  const absent = place(false);
  assert.equal(absent.go(true), false);
  assert.deepEqual(absent.done, []);
  assert.equal(absent.go(), true);
  assert.deepEqual(absent.done, ["claude plugin marketplace add cathrynlavery/diagram-design", "claude plugin install diagram-design@diagram-design"]);
  const codex = place(false);
  assert.equal(codex.go(false, true), true);
  assert.deepEqual(codex.done, ["codex plugin marketplace add cathrynlavery/diagram-design", "codex plugin add diagram-design@diagram-design"]);
  const offline = place(false, false);
  assert.equal(offline.go(), false);
  assert.match(offline.lines[1], /^AVISO/);
});
