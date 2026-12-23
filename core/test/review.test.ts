import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse, stringify } from "yaml";
import { fingerprint, similar } from "../src/similar.ts";

const base = { id: "2026-01-02-1000-pago", status: "propuesto", type: "bug", team: "pagos", flow: "pago", evidence: "e1", title: "Fallan los pagos", origin: "api-pagos", root_cause: "Pool agotado", started_at: "2026-01-02T10:05:00-05:00", fingerprint: ["proveedor externo @ api.banco.example, llamado por api-pagos"] };

function machine(cases: object[] = [base], team = "team: pagos\n") {
  const home = mkdtempSync(join(tmpdir(), "revision-"));
  const org = join(home, "orgs", "acme");
  mkdirSync(join(org, "teams"), { recursive: true });
  writeFileSync(join(org, "org.yaml"), "org: acme\ntimezone: America/Bogota\n");
  writeFileSync(join(org, "teams", "pagos.yaml"), team);
  writeFileSync(join(home, "config.json"), JSON.stringify({ org: "acme", team: "pagos", orgs: { acme: org } }));
  for (const c of cases as { id: string }[]) {
    mkdirSync(join(org, "cases", c.id), { recursive: true });
    writeFileSync(join(org, "cases", c.id, "case.yaml"), stringify(c));
  }
  const cli = (...args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], { encoding: "utf8", env: { ...process.env, OPS_COPILOT_HOME: home } });
  const read = (id = base.id) => parse(readFileSync(join(org, "cases", id, "case.yaml"), "utf8"));
  return { home, org, cli, read };
}

const postmortem = (changes: Record<string, string> = {}, solution = "Se bajó el tiempo de espera a 3 s") => {
  const header = { id: base.id, type: "bug", status: "resuelto", team: "pagos", started_at: "2026-01-02T10:05:00-05:00", resolved_at: "2026-01-02T11:00:00-05:00", origin_service: "api-pagos", root_cause_type: "dependencia", root_cause: "Pool agotado", diagnosis_was: "correcto", ...changes };
  return `---\n${Object.entries(header).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n\n## Causa raíz\n\nEl banco tardó. Llamar al 987654321\n\n## Solución aplicada\n\n${solution}\n`;
};

test("aprobar, corregir y rechazar cambia el estado y conserva lo que se propuso", () => {
  const { cli, read } = machine();
  assert.match(cli("case", "list", "--pending").stdout, /propuesto \| sin post-mortem/);
  assert.match(cli("case", "review", base.id, "--verdict", "aprobado", "--worked", "Reinicio").stdout, /aprobado/);
  assert.deepEqual([read().status, read().worked], ["aprobado", "Reinicio"]);
  assert.match(cli("case", "review", base.id, "--verdict", "corregido").stderr, /--cause/);
  cli("case", "review", base.id, "--verdict", "corregido", "--cause", "El banco cayó", "--origin", "banco");
  assert.deepEqual([read().origin, read().root_cause, read().proposed.origin, read().proposed.root_cause], ["banco", "El banco cayó", "api-pagos", "Pool agotado"]);
  assert.match(cli("case", "review", base.id, "--verdict", "rechazado").stderr, /--note/);
  cli("case", "review", base.id, "--verdict", "rechazado", "--note", "No era eso");
  assert.deepEqual([read().status, read().reviews.length], ["rechazado", 3]);
});

test("solo aprueba quien está en approvers, si el equipo los definió", () => {
  const { cli, read } = machine([base], "team: pagos\napprovers: [otra-persona@example.com]\n");
  assert.match(cli("case", "review", base.id, "--verdict", "aprobado").stderr, /no está en approvers/);
  assert.equal(read().status, "propuesto");
});

test("la plantilla trae lo medido y no confirma nada por la persona", () => {
  const { org, cli } = machine();
  cli("postmortem", "new", base.id);
  const text = readFileSync(join(org, "cases", base.id, "postmortem.md"), "utf8");
  assert.match(text, /^root_cause:  #/m);
  assert.match(text, /^flows: \[pago\]$/m);
  assert.match(text, /Propuesto: api-pagos/);
  assert.match(cli("postmortem", "new", base.id).stderr, /Ya existe/);
  const incomplete = cli("postmortem", "load", base.id).stderr;
  for (const field of ["root_cause", "resolved_at", "diagnosis_was", 'sección "Solución aplicada"']) assert.ok(incomplete.includes(field), field);
});

test("un post-mortem que contradice el diagnóstico corrige el caso, y sus datos personales se ocultan", () => {
  const { home, org, cli, read } = machine();
  cli("case", "review", base.id, "--verdict", "aprobado");
  const file = join(home, "pm.md");
  writeFileSync(file, postmortem({ origin_service: "banco", root_cause: "El banco cayó", diagnosis_was: "parcial" }));
  assert.match(cli("postmortem", "load", file, "--check").stdout, /No se guardó nada/);
  assert.equal(existsSync(join(org, "cases", base.id, "postmortem.md")), false);
  assert.match(cli("postmortem", "load", file).stdout, /AVISO: el caso estaba aprobado[\s\S]*se ocultaron datos personales/);
  assert.deepEqual([read().status, read().closed, read().origin, read().proposed.origin], ["corregido", true, "banco", "api-pagos"]);
  assert.doesNotMatch(readFileSync(join(org, "cases", base.id, "postmortem.md"), "utf8"), /987654321/);
  assert.match(cli("case", "list").stdout, /0 correctos, 1 parciales/);
  assert.match(cli("case", "review", base.id, "--verdict", "aprobado").stderr, /cerrado con su post-mortem/);
});

test("decir que fue correcto con otro origen no lo da por bueno", () => {
  const { home, cli, read } = machine();
  writeFileSync(join(home, "pm.md"), postmortem({ origin_service: "banco" }));
  assert.match(cli("postmortem", "load", join(home, "pm.md")).stdout, /AVISO: dice que el diagnóstico fue correcto/);
  assert.equal(read().status, "corregido");
});

test("acepta un incidente sin diagnóstico y rechaza fechas, equipos y formatos inválidos", () => {
  const { home, cli, read } = machine([]);
  const file = join(home, "pm.md");
  const load = (changes: Record<string, string>) => {
    writeFileSync(file, postmortem(changes));
    return cli("postmortem", "load", file);
  };
  assert.match(load({}).stderr, /sin-diagnostico/);
  assert.match(load({ diagnosis_was: "sin-diagnostico", resolved_at: "2026-01-02T09:00:00-05:00" }).stderr, /orden/);
  assert.match(load({ diagnosis_was: "sin-diagnostico", started_at: "2026-01-02 10:00" }).stderr, /zona/);
  assert.match(load({ diagnosis_was: "sin-diagnostico", team: "otro" }).stderr, /no existe 'otro'/);
  assert.match(load({ diagnosis_was: "sin-diagnostico", type: "ataque" }).stderr, /attack_pattern/);
  assert.equal(load({ diagnosis_was: "sin-diagnostico" }).status, 0);
  assert.deepEqual([read().status, read().closed], ["aprobado", true]);
  assert.equal(load({ diagnosis_was: "sin-diagnostico", root_cause: "Otra causa" }).status, 0);
  assert.equal(read().root_cause, "Otra causa");
  assert.match(cli("postmortem", "load", "informe.pdf").stderr, /Markdown/);
});

test("un incidente que se repite trae el caso aprobado, y nunca uno sin revisar, y de los errores solo avisa", async () => {
  const signals = fingerprint([{ type: "proveedor externo", role: "origen posible", where: "api.banco.example, llamado por api-pagos" }, { type: "reinicios de pods", role: "consecuencia probable", where: "api-pagos" }], []);
  assert.deepEqual(signals, base.fingerprint);
  const as = (status: string, more = {}) => [{ ...base, status, story: "", ...more }];
  assert.deepEqual(await similar(signals, as("propuesto")), []);
  const [rejected] = await similar(signals, as("rechazado", { reviews: [{ note: "Era un despliegue" }] }));
  assert.deepEqual([rejected.cause, rejected.origin, rejected.wrong_before], ["", "", "Pool agotado. Motivo: Era un despliegue"]);
  const [corrected] = await similar(signals, as("corregido", { root_cause: "El banco cayó", proposed: { root_cause: "Pool agotado" } }));
  assert.deepEqual([corrected.cause, corrected.wrong_before], ["El banco cayó", "Pool agotado"]);
  assert.match(String((await similar(signals, as("aprobado")))[0].match), /misma causa medida/);
  assert.match(String((await similar(signals, as("corregido", { fingerprint: undefined, story: "api.banco.example no respondió" })))[0].match), /solo por texto/);
  const symptom = "error @ api-pagos: sin conexión libre";
  assert.match(String((await similar([symptom], as("aprobado", { fingerprint: [symptom] })))[0].match), /el origen puede ser otro/);
  assert.deepEqual(await similar(["error @ otro-servicio: archivo ausente"], as("aprobado")), []);
});

test("si el diagnóstico midió varias causas, el post-mortem deja solo la verdadera", () => {
  const marks = ["proveedor externo @ banco, llamado por api-pagos", "cola @ avisos en api-correo", "error @ api-pagos: sin conexión"];
  const { home, cli, read } = machine([{ ...base, fingerprint: marks }]);
  const file = join(home, "pm.md");
  writeFileSync(file, postmortem({ origin_service: "banco", diagnosis_was: "parcial" }));
  assert.match(cli("postmortem", "load", file).stdout, /de 2 causas medidas, la real fue: proveedor externo @ banco.*No lo eran: cola/);
  assert.deepEqual([read().fingerprint, read().discarded], [[marks[0], marks[2]], [marks[1]]]);
  writeFileSync(file, postmortem({ origin_service: "otro", diagnosis_was: "incorrecto" }));
  assert.match(cli("postmortem", "load", file).stdout, /no estaba entre las 2/);
  assert.deepEqual(read().fingerprint, [marks[2]]);
});
