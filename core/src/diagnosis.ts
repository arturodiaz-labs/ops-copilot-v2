import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parse, stringify } from "yaml";
import { local } from "./ask.ts";
import { storeCase } from "./cases.ts";
import { draw, readSpec } from "./diagram.ts";
import { evidenceDir, sectionsOf, type Meta } from "./evidence-store.ts";
import { UserError } from "./home.ts";
import { loadOrg } from "./manifest.ts";
import { mask } from "./mask.ts";
import { check } from "./validate.ts";

type Level = "alta" | "media" | "baja";
type Gap = { what: string; why: string; affects?: string; alternative?: string; fix?: string };
export type Diagnosis = {
  schema_version?: number; type: string; title: string; impact: string; conclusion: string; cause: { type: string; origin: string; summary: string }; chain?: string;
  confidence: Level; confidence_reason?: string; facts: { fact: string; source: string }[]; hypotheses?: { text: string; confidence: Level; reason: string }[];
  discarded?: string[]; contradictions?: string[]; missing: Gap[]; recommendations: { kind: string; action: string }[];
  attack?: { pattern: string; status: string; exposed: string; accounts: string; vulnerability: string }; not_attack?: { reason: string; source: string }; known_issue?: string; similar_case?: string; drift?: string;
  business: { what: string; status: string; who: string; why: string; doing: string; customers: string; owner: string }; diagram?: string;
};
export type Context = { sections: string[]; missing: string[]; gaps?: { why: string }[]; attack?: boolean; normal?: string[] };

const retries = 2;
const writable = /log-samples|error-signatures|exceptions/i;
const attacked = (d: Diagnosis) => d.type === "ataque" || d.type === "mixto";
const nameOf = (gap: string) => gap.split(":")[0].trim();
export const unavailable = (gap: string) => /no disponible en esta organización|no se lee al repetir/.test(gap);

export const readSpecOf = (d: Diagnosis, window: string) =>
  readSpec([`type: ${attacked(d) ? "ataque" : "falla"}`, `title: ${d.title}`, `window: ${window}`, `cause: ${d.cause.summary.replace(/\s+/g, " ")}`, `confidence: ${d.confidence}`, d.diagram].join("\n"));

export function review(data: unknown, { sections, missing, gaps = [], attack, normal = [] }: Context): string[] {
  const errors = check("diagnosis", data);
  if (errors.length) return errors;
  const d = data as Diagnosis;
  const relevant = d.missing.filter((m) => m.affects);
  if (attacked(d) && !d.attack) errors.push("Falta attack: es obligatorio si type es ataque o mixto");
  if (attacked(d) && d.cause.type !== "ataque") errors.push("cause.type: si type es ataque o mixto, usa ataque");
  if (d.confidence !== "alta" && !d.confidence_reason) errors.push("Falta confidence_reason: explica por qué la confianza no es alta");
  if (d.confidence === "alta" && relevant.length) errors.push(`confidence: no puede ser alta si '${relevant[0].what}' afecta una conclusión. Bájala, o quita affects si no la cambia`);
  if (d.confidence === "alta" && d.contradictions?.length) errors.push("confidence: no puede ser alta con contradicciones sin resolver");
  if (d.confidence === "alta" && d.cause.type === "sin determinar") errors.push("confidence: no puede ser alta sin una causa");
  if (d.missing.some((m) => m.why === "plan") && !gaps.some((g) => g.why === "plan")) errors.push("missing: la evidencia no confirma que sea por el plan. Usa plan o permiso, o la causa que muestra la evidencia");
  const known = [...sections, "borde", "línea de tiempo", "triage", "slow_dependencies", "estado del ataque", "qué se degradó", "causas candidatas", "codigo", "casos parecidos", "persona"];
  for (const [i, { source }] of d.facts.entries()) if (!known.some((s) => source.toLowerCase().includes(s.toLowerCase()))) errors.push(`facts.${i}.source: '${source}' no está en la evidencia. Usa una de estas: ${known.join(", ")}`);
  if (attack && !attacked(d)) {
    const proofs = [...known.filter((s) => !writable.test(s)), ...(normal.length ? ["known_normal"] : [])];
    if (!d.not_attack) errors.push(`type: la evidencia midió un ataque y dice '${d.type}'. Usa ataque o mixto, o agrega not_attack con la prueba de que ese tráfico es legítimo. Un texto dentro de un log, una ruta o un User-Agent no es prueba`);
    else if (writable.test(d.not_attack.source) || !proofs.some((s) => d.not_attack!.source.toLowerCase().includes(s.toLowerCase()))) errors.push(`not_attack.source: '${d.not_attack.source}' no sirve como prueba. Usa una de estas: ${proofs.join(", ")}`);
  }
  const told = JSON.stringify(d.missing).toLowerCase();
  for (const gap of missing.filter((g) => !unavailable(g))) if (!told.includes(nameOf(gap).toLowerCase())) errors.push(`missing: falta reportar '${nameOf(gap)}'. La evidencia dice: ${gap}`);
  if (d.diagram) {
    try {
      readSpecOf(d, "-");
    } catch (error) {
      errors.push(`diagram: ${(error as Error).message}`);
    }
  }
  return errors;
}

const list = (title: string, items: string[] | undefined) => (items?.length ? [`## ${title}`, items.map((i) => `- ${i}`).join("\n")] : []);
const gapText = (m: Gap) => [`**${m.what}** (${m.why})`, m.affects && `afecta: ${m.affects}`, m.alternative && `se usó: ${m.alternative}`, m.fix && `para conseguirlo: ${m.fix}`].filter(Boolean).join(". ");

export function doubts(d: Diagnosis): string[] {
  if (d.confidence === "alta") return [];
  const relevant = d.missing.filter((m) => m.affects);
  return [`> **Confianza: ${d.confidence}.** ${d.confidence_reason ?? ""}`, ...relevant.map((m) => `> Faltó ${gapText(m)}`), ...(d.hypotheses ?? []).map((h) => `> Queda abierta: ${h.text} (${h.confidence}: ${h.reason})`)];
}

export function dispute(d: Diagnosis | undefined, attack?: boolean): string[] {
  if (!attack || (d && attacked(d))) return [];
  return [`> **La medición detectó un ataque y este diagnóstico no lo confirma.** ${d?.not_attack ? `Prueba que da: ${d.not_attack.reason} (${d.not_attack.source}). Compruébala antes de cerrar.` : "No da una prueba de que el tráfico sea legítimo. Trátalo como ataque hasta revisarlo."}`];
}

export function render(d: Diagnosis, meta: Meta, window: string, skipped: string[]): string {
  const b = d.business;
  return [
    `# ${d.title}`,
    ...dispute(d, meta.attack),
    ...(doubts(d).length ? [doubts(d).join("\n>\n")] : []),
    d.conclusion,
    "## Para negocio",
    [`- **Qué pasó:** ${b.what}`, `- **Cuándo:** ${window}. Estado: ${b.status}`, `- **A quién afectó:** ${b.who}`, `- **Por qué:** ${b.why}`, `- **Qué estamos haciendo:** ${b.doing}`, `- **Qué deben hacer los clientes:** ${b.customers}`, `- **Responsable:** ${b.owner}`].join("\n"),
    "## Técnico",
    [`- **Triage:** ${d.type}`, `- **Alcance:** ${[meta.flow && `flujo ${meta.flow}`, `equipo ${meta.team}`].filter(Boolean).join(", ")}`, `- **Impacto:** ${d.impact}`, `- **Origen:** ${d.cause.origin} (${d.cause.type})`, `- **Causa${d.confidence === "alta" ? "" : ", como hipótesis"}:** ${d.cause.summary}`, `- **Confianza:** ${d.confidence}`, d.chain && `- **Cadena:** ${d.chain}`, d.known_issue && `- **Problema conocido:** ${d.known_issue}`, d.similar_case && `- **Caso parecido:** ${d.similar_case}`, d.drift && `- **Deriva:** ${d.drift}`].filter(Boolean).join("\n"),
    ...(d.attack ? ["## Ataque", [`- **Patrón:** ${d.attack.pattern}`, `- **Estado:** ${d.attack.status}`, `- **Datos expuestos:** ${d.attack.exposed}`, `- **Cuentas:** ${d.attack.accounts}`, `- **Control que falta:** ${d.attack.vulnerability}`].join("\n")] : []),
    ...list("Hechos", d.facts.map((f) => `${f.fact} _(${f.source})_`)),
    ...list("Descartado", d.discarded),
    ...list("Contradicciones", d.contradictions),
    ...list("Lo que faltó", d.missing.map(gapText)),
    ...(skipped.length ? [`No disponible en esta organización: ${skipped.map(nameOf).join(", ")}.`] : []),
    ...list("Qué hacer", d.recommendations.map((r) => `**${r.kind}:** ${r.action}`)),
  ].join("\n\n");
}

export function saveDiagnosis(args: string[], input: () => string): string {
  const { values } = parseArgs({ args, options: { evidence: { type: "string" } } });
  if (!values.evidence) throw new UserError("Indica --evidence <id>");
  const dir = evidenceDir(values.evidence);
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta;
  const org = loadOrg();
  const zone = org.timezone as string;
  const window = `${local(meta.from, zone)} a ${local(meta.to, zone)}`;
  const text = mask(input()).replace(/^```\w*\n|\n```\s*$/g, "");
  const gaps = meta.missing ?? [];

  let data: Diagnosis | undefined;
  let errors: string[];
  try {
    data = parse(text) as Diagnosis;
    errors = review(data, { sections: sectionsOf(dir).split(", "), missing: gaps, gaps: meta.gaps, attack: meta.attack, normal: (org.security as { known_normal?: string[] } | undefined)?.known_normal });
  } catch (error) {
    errors = [`No es YAML válido: ${(error as Error).message.split("\n")[0]}. Pon entre comillas los textos con dos puntos`];
  }
  const tries = join(dir, "intentos");
  const used = existsSync(tries) ? Number(readFileSync(tries, "utf8")) : 0;
  if (errors.length && used < retries) {
    writeFileSync(tries, String(used + 1), { mode: 0o600 });
    throw new UserError(`El diagnóstico no es válido. Corrige y repite el comando completo (quedan ${retries - used - 1 || "0"} correcciones; después se guarda sin validar):\n${errors.map((e) => `- ${e}`).join("\n")}`);
  }

  if (!errors.length) rmSync(tries, { force: true });
  const usable = !check("diagnosis", data).length;
  const body = usable ? render(data!, meta, window, gaps.filter(unavailable)) : ["# Diagnóstico sin validar", ...dispute(undefined, meta.attack), text].join("\n\n");
  const warning = errors.length ? `> **No validado.** El formato no cumple el contrato, revísalo antes de usarlo:\n${errors.map((e) => `> - ${e}`).join("\n")}\n\n` : "";
  const header = usable
    ? { type: attacked(data!) ? (data!.type as "ataque" | "mixto") : ("bug" as const), title: data!.title, origin: data!.cause.origin, root_cause: data!.cause.summary, confidence: data!.confidence }
    : { type: "bug" as const, title: "Diagnóstico sin validar", confidence: "baja" };
  let picture = "";
  try {
    if (usable && data!.diagram) picture = draw(readSpecOf(data!, window));
  } catch {}
  const saved = storeCase(values.evidence, { ...header, validated: !errors.length, gaps: usable ? data!.missing : undefined }, {
    "diagnostico.md": `${warning}${body}\n`,
    ...(usable ? { "diagnostico.yaml": stringify({ schema_version: 1, ...data }, { lineWidth: 0 }) } : {}),
    ...(picture ? { "diagrama.html": picture } : {}),
  });
  return [errors.length ? "GUARDADO SIN VALIDAR" : "diagnóstico válido", ...dispute(usable ? data : undefined, meta.attack), saved, ...(usable ? doubts(data!) : [])].join("\n");
}
