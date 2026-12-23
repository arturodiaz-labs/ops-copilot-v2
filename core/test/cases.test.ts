import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { webUrl } from "../src/repo.ts";

const header = "type: falla\ntitle: El banco dejó de responder\nwindow: 10:00 a 10:30\ncause: El proveedor tardó 100 s\nconfidence: alta\n";
const nodes = "api | api-pagos | servicio | 33 reinicios | afectado\nbanco | api.banco.example | proveedor externo | 100 s | origen\napi -> banco | espera 100 s\n";

function machine() {
  const root = mkdtempSync(join(tmpdir(), "caso-"));
  const home = join(root, "home");
  const org = join(home, "orgs", "acme");
  mkdirSync(join(org, "teams"), { recursive: true });
  writeFileSync(join(org, "org.yaml"), "schema_version: 1\norg: acme\ntimezone: America/Bogota\n");
  writeFileSync(join(org, "teams", "pagos.yaml"), "team: pagos\n");
  mkdirSync(join(org, "cases", "viejo", "recordings"), { recursive: true });
  writeFileSync(join(org, "cases", "viejo", "case.yaml"), "id: viejo\n");
  writeFileSync(join(org, "cases", "viejo", "recordings", "crudo.json"), "{}");
  writeFileSync(join(home, "config.json"), JSON.stringify({ org: "acme", team: "pagos", orgs: { acme: org } }));
  const evidence = join(home, "evidence", "202601021530-abcd");
  mkdirSync(evidence, { recursive: true });
  writeFileSync(join(evidence, "meta.json"), JSON.stringify({ from: "2026-01-02T15:00:00Z", to: "2026-01-02T15:30:00Z", team: "pagos", flow: "pago" }));
  writeFileSync(join(evidence, "resumen.txt"), "todo");
  writeFileSync(join(evidence, "codigo.txt"), "clave");
  mkdirSync(join(evidence, "operations"));
  writeFileSync(join(evidence, "operations", "health-1.json"), "{}");
  const env = { ...process.env, OPS_COPILOT_HOME: home, GIT_AUTHOR_NAME: "p", GIT_AUTHOR_EMAIL: "p@example.com", GIT_COMMITTER_NAME: "p", GIT_COMMITTER_EMAIL: "p@example.com" };
  const cli = (args: string[], input = "") => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", env, input });
  const bare = join(root, "remoto.git");
  execFileSync("git", ["init", "--quiet", "--bare", "-b", "main", bare]);
  const uploaded = () => execFileSync("git", ["-C", bare, "ls-tree", "-r", "--name-only", "main"], { encoding: "utf8" }).trim().split("\n");
  return { root, org, bare, cli, uploaded };
}

const save = ["case", "--evidence", "202601021530-abcd"];
const folder = "2026-01-02-1000-pago";

test("sin repositorio remoto el caso queda en la máquina, y el diagrama se agrega al mismo caso", () => {
  const { org, cli } = machine();
  const first = cli(save, `${header}origin: api.banco.example\n`);
  assert.match(first.stdout, /solo en esta máquina/);
  const dir = join(org, "cases", folder);
  assert.equal(existsSync(join(dir, "diagrama.html")), false);
  assert.match(cli(save, header + nodes).stdout, /diagrama: .*diagrama\.html/);
  assert.equal(existsSync(join(org, "cases", `${folder}-2`)), false);
  const saved = parse(readFileSync(join(dir, "case.yaml"), "utf8"));
  assert.deepEqual([saved.status, saved.type, saved.team, saved.flow, saved.origin], ["propuesto", "bug", "pagos", "pago", "api.banco.example"]);
  assert.deepEqual(readdirSync(dir).sort(), ["case.yaml", "diagrama.html", "operations"]);
});

test("con repositorio remoto sube la organización, los equipos y los casos con sus mediciones", () => {
  const { root, org, bare, cli, uploaded } = machine();
  assert.match(cli(["org", "remote", bare]).stdout, /^subido a/);
  assert.deepEqual(uploaded(), [".gitignore", "cases/viejo/case.yaml", "cases/viejo/recordings/crudo.json", "org.yaml", "teams/pagos.yaml"]);

  const other = join(root, "otra-persona");
  const git = (...args: string[]) => execFileSync("git", ["-C", other, "-c", "user.name=o", "-c", "user.email=o@example.com", ...args]);
  execFileSync("git", ["clone", "--quiet", bare, other]);
  writeFileSync(join(other, "teams", "tarjetas.yaml"), "team: tarjetas\n");
  git("add", ".");
  git("commit", "--quiet", "-m", "equipo");
  git("push", "--quiet");

  assert.match(cli(save, header + nodes).stdout, /subido a/);
  assert.deepEqual(uploaded().filter((f) => f.includes(folder) || f.includes("tarjetas")), [`cases/${folder}/case.yaml`, `cases/${folder}/diagrama.html`, `cases/${folder}/operations/health-1.json`, "teams/tarjetas.yaml"]);
  assert.ok(existsSync(join(org, "teams", "tarjetas.yaml")));
  assert.match(cli(["org", "remote", bare]).stderr, /ya usa/);

  git("pull", "--quiet", "--rebase");
  writeFileSync(join(other, "teams", "tarjetas.yaml"), "team: tarjetas\ndescription: nueva\n");
  git("commit", "--quiet", "-am", "cambio");
  git("push", "--quiet");
  writeFileSync(join(org, "teams", "pagos.yaml"), "team: pagos\ndescription: editado\n");
  assert.match(cli(["org", "sync"]).stdout, /^actualizada/);
  assert.match(readFileSync(join(org, "teams", "tarjetas.yaml"), "utf8"), /nueva/);
  assert.match(cli(["org", "push"]).stdout, /subido a/);
  assert.match(execFileSync("git", ["-C", bare, "show", "main:teams/pagos.yaml"], { encoding: "utf8" }), /editado/);
});

test("si no se puede subir, el caso no se pierde y se sube después", () => {
  const { org, bare, cli, uploaded } = machine();
  cli(["org", "remote", bare]);
  execFileSync("git", ["-C", org, "remote", "set-url", "origin", `${bare}-caido`]);
  const failed = cli(save, header + nodes);
  assert.equal(failed.status, 0);
  assert.match(failed.stdout, /no se pudo subir/);
  assert.ok(existsSync(join(org, "cases", folder, "diagrama.html")));
  execFileSync("git", ["-C", org, "remote", "set-url", "origin", bare]);
  assert.match(cli(["org", "push"]).stdout, /subido a/);
  assert.ok(uploaded().includes(`cases/${folder}/case.yaml`));
});

test("la dirección para comprobar si un repositorio es público no lleva credenciales", () => {
  assert.equal(webUrl("git@github.com:acme/ops.git"), "https://github.com/acme/ops.git");
  assert.equal(webUrl("https://usuario:clave@dev.azure.com/acme/ops"), "https://dev.azure.com/acme/ops");
  assert.equal(webUrl("/tmp/remoto.git"), "/tmp/remoto.git");
});
