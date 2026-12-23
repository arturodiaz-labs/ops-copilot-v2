import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";
import { caseDir, publishCase, readCase, writeCase, type Case } from "./cases.ts";
import { slug, teamNames, UserError } from "./home.ts";
import { mask } from "./mask.ts";
import { proposal, reviewer } from "./review.ts";

type Header = Record<string, string | string[] | number | undefined>;

const options: Record<string, string[]> = {
  type: ["bug", "incidente", "ataque"],
  status: ["mitigado", "resuelto"],
  root_cause_type: ["codigo", "infra", "configuracion", "dependencia", "ataque"],
  diagnosis_was: ["correcto", "parcial", "incorrecto", "sin-diagnostico"],
};
const required = ["id", "type", "status", "team", "started_at", "resolved_at", "origin_service", "root_cause_type", "root_cause", "diagnosis_was"];
const recommended = ["detected_at", "flows", "signature", "affected_users", "fixed_in"];
const times = ["started_at", "detected_at", "resolved_at"];
const sections = ["Qué pasó", "Línea de tiempo", "Causa raíz", "Qué intervino", "Cómo se llegó a la solución", "Qué se probó y no sirvió", "Solución aplicada", "Cómo prevenirlo", "Acciones pendientes"];
const needed = ["Causa raíz", "Solución aplicada"];
const empty = (value: unknown) => value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);
const file = (id: string) => join(caseDir(id), "postmortem.md");
const same = (a = "", b = "") => a.trim().toLowerCase() === b.trim().toLowerCase();

export function template(id: string, c?: Case): string {
  const row = (key: string, value: unknown, note?: string) => `${key}:${empty(value) ? "" : ` ${typeof value === "string" ? JSON.stringify(value) : value}`}${note ? `  # ${note}` : ""}`;
  const pick = (key: string, proposed?: string) => `${options[key].join(" | ")}${proposed ? `. Propuesto: ${proposed}` : ""}`;
  const guess = c && proposal(c);
  const hints: Record<string, string | undefined> = {
    "Qué pasó": c?.title && `Según el diagnóstico: ${c.title}`,
    "Causa raíz": guess?.root_cause && `Causa propuesta, sin confirmar: ${guess.root_cause}`,
    "Solución aplicada": c?.worked && `Anotado en la revisión: ${c.worked}`,
  };
  return [
    "---",
    row("schema_version", 1),
    row("id", id),
    row("type", undefined, pick("type", guess?.type)),
    row("status", undefined, pick("status")),
    row("team", c?.team),
    row("flows", c?.flow ? `[${c.flow}]` : "[]").replace(/"/g, ""),
    row("started_at", undefined, c?.started_at ? `Con zona horaria. Primera degradación medida: ${c.started_at}` : "Con zona horaria, por ejemplo 2026-01-15T10:30:00-05:00"),
    row("detected_at", undefined),
    row("resolved_at", undefined),
    row("origin_service", undefined, guess?.origin ? `Propuesto: ${guess.origin}` : undefined),
    row("root_cause_type", undefined, pick("root_cause_type")),
    row("root_cause", undefined, "Una línea con la causa confirmada"),
    row("attack_pattern", undefined, "Obligatorio si type es ataque"),
    row("signature", undefined, "Texto o código de error que lo identifica"),
    row("affected_users", undefined),
    row("fixed_in", undefined, "Versión que lo corrige"),
    row("diagnosis_was", c ? undefined : "sin-diagnostico", pick("diagnosis_was")),
    "---",
    "",
    "<!-- No incluyas nombres de clientes, documentos, teléfonos, correos ni credenciales. Lo que no sepas, déjalo vacío. -->",
    "",
    ...sections.flatMap((title) => [`## ${title}`, "", ...(hints[title] ? [`<!-- ${hints[title]!.replace(/--+>?/g, "-")} -->`, ""] : [])]),
  ].join("\n");
}

export function readPostmortem(text: string): { header: Header; body: Record<string, string>; missing: string[]; warnings: string[] } {
  const [, front, rest] = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text) ?? [];
  if (front === undefined) throw new UserError("El post-mortem empieza con una cabecera YAML entre dos líneas ---. Genera la plantilla con postmortem new <caso>");
  let header: Header;
  try {
    header = (parse(front) ?? {}) as Header;
  } catch (error) {
    throw new UserError(`La cabecera no es YAML válido: ${(error as Error).message.split("\n")[0]}`);
  }
  const body = Object.fromEntries(rest.replace(/<!--[\s\S]*?-->/g, "").split(/^## /m).slice(1).map((part) => {
    const [title, ...lines] = part.split("\n");
    return [title.trim(), lines.join("\n").trim()];
  }));
  const missing = [...required, ...(header.type === "ataque" ? ["attack_pattern"] : [])].filter((k) => empty(header[k]));
  missing.push(...needed.filter((title) => !body[title]).map((title) => `sección "${title}"`));
  const wrong = Object.entries(options).filter(([k, valid]) => !empty(header[k]) && !valid.includes(String(header[k]))).map(([k, valid]) => `${k}: usa ${valid.join(", ")}`);
  for (const k of times) if (!empty(header[k]) && (!/T\d{2}:\d{2}.*(Z|[+-]\d{2}:\d{2})$/.test(String(header[k])) || Number.isNaN(Date.parse(String(header[k]))))) wrong.push(`${k}: usa fecha, hora y zona, por ejemplo 2026-01-15T10:30:00-05:00`);
  const order = times.map((k) => header[k]).filter((t) => !empty(t)).map((t) => Date.parse(String(t)));
  if (order.some((t, i) => i && t < order[i - 1])) wrong.push("las horas no están en orden: started_at, detected_at, resolved_at");
  if (!empty(header.team) && !teamNames().includes(String(header.team))) wrong.push(`team: no existe '${header.team}'. Equipos: ${teamNames().join(", ")}`);
  if (wrong.length) throw new UserError(`El post-mortem tiene errores:\n${wrong.map((w) => `- ${w}`).join("\n")}`);
  return { header, body, missing, warnings: [...recommended.filter((k) => empty(header[k])), ...sections.filter((t) => !needed.includes(t) && !body[t]).map((t) => `sección "${t}"`)] };
}

export function settle(marks: string[], origin: string): { kept: string[]; discarded: string[]; note?: string } {
  const measured = marks.filter((m) => !m.startsWith("error @"));
  const real = measured.filter((m) => m.toLowerCase().includes(origin.toLowerCase()));
  if (!measured.length) return { kept: marks, discarded: [] };
  if (!real.length) return { kept: marks.filter((m) => !measured.includes(m)), discarded: measured, note: `la causa real no estaba entre las ${measured.length} que midió el diagnóstico` };
  const discarded = measured.filter((m) => !real.includes(m));
  return { kept: marks.filter((m) => !discarded.includes(m)), discarded, note: `de ${measured.length} causas medidas, la real fue: ${real.join("; ")}${discarded.length ? `. No lo eran: ${discarded.join("; ")}` : ""}` };
}

export function newPostmortem(id: string | undefined): string {
  const path = file(slug(id, "el caso"));
  if (existsSync(path)) throw new UserError(`Ya existe ${path}`);
  const c = existsSync(join(caseDir(id!), "case.yaml")) ? readCase(id) : undefined;
  mkdirSync(caseDir(id!), { recursive: true });
  writeFileSync(path, template(id!, c));
  return `post-mortem: ${path}`;
}

export function loadPostmortem(args: string[]): string {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { check: { type: "boolean", default: false } } });
  const [source] = positionals;
  if (!source) throw new UserError("Indica el caso o el archivo del post-mortem");
  const path = /^[a-z0-9][a-z0-9-]*$/.test(source) && existsSync(file(source)) ? file(source) : source;
  if (!path.endsWith(".md") || !existsSync(path)) throw new UserError(`No existe el post-mortem '${source}'. Solo se acepta Markdown (.md)`);
  const raw = readFileSync(path, "utf8");
  const text = mask(raw);
  const { header, body, missing, warnings } = readPostmortem(text);
  const notes = [...(warnings.length ? [`vacíos, no obligatorios: ${warnings.join(", ")}`] : []), ...(text === raw ? [] : ["se ocultaron datos personales o credenciales del texto"])];
  if (missing.length) throw new UserError(`Falta completar: ${missing.join(", ")}`);
  const id = slug(String(header.id), "el id del post-mortem");
  const before = existsSync(join(caseDir(id), "case.yaml")) ? readCase(id) : undefined;
  if (before && !before.status) throw new UserError(`'${id}' no es un caso de un incidente`);
  const diagnosed = before?.evidence || before?.proposed || (before && !before.closed);
  if (diagnosed && header.diagnosis_was === "sin-diagnostico") throw new UserError("Ese caso sí tiene un diagnóstico: indica en diagnosis_was si fue correcto, parcial o incorrecto");
  if (!diagnosed && header.diagnosis_was !== "sin-diagnostico") throw new UserError(`No hay un diagnóstico guardado para '${id}': usa diagnosis_was: sin-diagnostico, o el id del caso`);
  const field = (key: string) => (empty(header[key]) ? undefined : String(header[key]));
  const guess = diagnosed ? proposal(before!) : undefined;
  const compared = guess ? [["tipo", guess.type, field("type")], ["origen", guess.origin, field("origin_service")], ["causa", guess.root_cause, field("root_cause")]].map(([what, was, real]) => `${what}: propuesto "${was ?? "nada"}" | real "${real}"`) : [];
  const clash = guess && header.diagnosis_was === "correcto" && !same(guess.origin, field("origin_service"));
  const status = !guess || (header.diagnosis_was === "correcto" && !clash) ? "aprobado" : "corregido";
  const alerts = [
    ...(clash ? ["AVISO: dice que el diagnóstico fue correcto, pero el servicio origen es otro. El caso queda como corregido"] : []),
    ...(before && ["aprobado", "rechazado"].includes(before.status!) && status === "corregido" ? [`AVISO: el caso estaba ${before.status}. El post-mortem lo corrige`] : []),
  ];
  const settled = settle([...(before?.fingerprint ?? []), ...(before?.discarded ?? [])], field("origin_service")!);
  const summary = [...compared, ...(settled.note ? [settled.note] : []), ...alerts, ...notes];
  if (values.check) return [`post-mortem válido: ${id}`, ...summary, `quedaría: ${status}. No se guardó nada`].join("\n");
  const by = reviewer(field("team"));
  mkdirSync(caseDir(id), { recursive: true });
  writeFileSync(file(id), text);
  writeCase({
    schema_version: 1, ...before, id, status, closed: true, team: field("team"), flow: before?.flow ?? (header.flows as string[] | undefined)?.[0], title: before?.title ?? field("root_cause"),
    type: field("type"), origin: field("origin_service"), root_cause: field("root_cause"), root_cause_type: field("root_cause_type"), attack_pattern: field("attack_pattern"), signature: field("signature"),
    affected_users: field("affected_users"), started_at: field("started_at"), resolved_at: field("resolved_at"), fixed_in: field("fixed_in"), worked: body["Solución aplicada"].slice(0, 600), diagnosis_was: field("diagnosis_was"),
    fingerprint: settled.kept, discarded: settled.discarded, ...(guess ? { proposed: guess } : {}), reviews: [...(before?.reviews ?? []), { verdict: status, by, at: new Date().toISOString(), note: "post-mortem" }],
  });
  return [`caso ${id}: ${status} y cerrado con su post-mortem`, ...summary, publishCase(id)].join("\n");
}
