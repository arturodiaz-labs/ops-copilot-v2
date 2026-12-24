import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { caseDir, readCase } from "../cases.ts";
import { evidenceDir } from "../evidence-store.ts";
import { orgDir, slug, UserError } from "../home.ts";
import { mask } from "../mask.ts";
import { publish } from "../repo.ts";
import { reviewer } from "../review.ts";
import { check } from "../validate.ts";
import type { Exploration } from "./port.ts";

export type Candidate = { id: string; purpose: string; dataset: string; select: Record<string, string>; filters: string[]; rows: number; worked: boolean; note?: string };
export type Learned = { schema_version: 1; id: string; purpose: string; dataset: string; select: Record<string, string>; filters?: string[]; interpretation: string; limits: string; approved_by: string; approved_at: string; cases: string[]; review?: string };

export const candidatesFile = "consultas.yaml";
const most = 30;
const folder = () => join(orgDir(), "network");
const fileOf = (id: string) => join(folder(), `${slug(id, "la consulta")}.yaml`);
const read = (file: string): Candidate[] => (existsSync(file) ? (parse(readFileSync(file, "utf8")) as Candidate[]) : []);
const shape = (q: { dataset: string; select: Record<string, string>; filters?: string[] }) => JSON.stringify([q.dataset, Object.values(q.select).sort(), [...(q.filters ?? [])].sort()]);

const sensitive: [RegExp, string][] = [
  [/\b\d{1,3}(\.\d{1,3}){2}\.(\d{1,3}|x)\b|\b(?:[0-9a-f]{1,4}:){3,}[0-9a-f:]*/i, "una IP"], [/\b(?!example\.(?:com|org|net)\b)(?:[a-z0-9-]+\.)+(?:com|net|org|pe|io|app|dev|co|cloud|example)\b/i, "un dominio"],
  [/\b[0-9a-f]{16,}\b/i, "un identificador"], [/@/, "un correo"], [/\*{3}|\[(token|oculto|otp)\]/, "un dato enmascarado"],
];

export function clean(text: string, what: string): string {
  const masked = mask(text);
  const found = sensitive.find(([pattern]) => pattern.test(text) || pattern.test(masked));
  if (found) throw new UserError(`${what} trae ${found[1]}. Escríbelo de forma general, sin datos de nadie`);
  return text.trim();
}

export function propose(evidence: string, name: string, { purpose, dataset, select, where }: Exploration, rows: number, failure?: string): void {
  const file = join(evidenceDir(evidence), candidatesFile);
  const next: Candidate = { id: slug(name, "el nombre de la consulta"), purpose: mask(purpose), dataset, select, filters: Object.keys(where), rows, worked: !failure, ...(failure ? { note: mask(failure).slice(0, 200) } : {}) };
  writeFileSync(file, stringify([...read(file).filter((c) => c.id !== next.id), next], { lineWidth: 0 }), { mode: 0o600 });
}

export function learned(): Learned[] {
  return existsSync(folder()) ? readdirSync(folder()).filter((f) => f.endsWith(".yaml")).sort().map((f) => parse(readFileSync(join(folder(), f), "utf8")) as Learned) : [];
}

export function getLearned(id: string | undefined): Learned {
  const found = learned().find((q) => q.id === id);
  if (!found) throw new UserError(`No hay una consulta aprendida '${id ?? ""}'. Míralas con network learned`);
  return found;
}

const save = (q: Learned) => {
  const errors = check("network-query", q);
  if (errors.length) throw new UserError(`La consulta no cumple el formato:\n${errors.map((e) => `- ${e}`).join("\n")}`);
  mkdirSync(folder(), { recursive: true });
  writeFileSync(fileOf(q.id), stringify(q, { lineWidth: 0 }));
};

export function candidates(id: string | undefined): string {
  const all = read(join(caseDir(readCase(id).id), candidatesFile));
  return all.length ? stringify(all, { lineWidth: 0 }).trimEnd() : "Ese caso no tiene consultas nuevas";
}

export function learn(id: string | undefined, query: string | undefined, interpretation: string | undefined, limits = "sin límites anotados"): string {
  const c = readCase(id);
  if (!["aprobado", "corregido"].includes(c.status ?? "")) throw new UserError(`El caso está '${c.status ?? "sin revisar"}'. Primero una persona aprueba o corrige el diagnóstico con case review`);
  const found = read(join(caseDir(c.id), candidatesFile)).find((q) => q.id === query);
  if (!found) throw new UserError(`Ese caso no tiene la consulta '${query ?? ""}'. Míralas con network candidates ${c.id}`);
  if (!found.worked) throw new UserError(`Esa consulta no funcionó: ${found.note}. Queda en el caso como referencia`);
  if (!interpretation) throw new UserError("Indica --interpretation con cómo se lee su resultado");
  const by = reviewer(c.team);
  const same = learned().find((q) => shape(q) === shape(found));
  if (!same && existsSync(fileOf(found.id))) throw new UserError(`Ya existe otra consulta con el nombre '${found.id}'`);
  if (!same && learned().length >= most) throw new UserError(`Ya hay ${most} consultas aprendidas. Retira o une alguna antes con network forget, para no encarecer cada diagnóstico`);
  const next: Learned = {
    schema_version: 1, id: same?.id ?? found.id, purpose: same?.purpose ?? clean(found.purpose, "El propósito"), dataset: found.dataset, select: found.select, filters: found.filters,
    interpretation: clean(interpretation, "La interpretación"), limits: clean(limits, "El límite"), approved_by: by, approved_at: new Date().toISOString().slice(0, 10), cases: [...new Set([...(same?.cases ?? []), c.id])],
  };
  save(next);
  return `${same ? `Ya existía una igual: se actualizó '${same.id}'` : `Consulta aprendida: ${next.id}`}\n${publish(orgDir(), ["network"], `consulta de red ${next.id}`)}`;
}

export function flag(id: string, reason: string): void {
  save({ ...getLearned(id), review: `${new Date().toISOString().slice(0, 10)}: ${mask(reason).slice(0, 200)}` });
}

export function forget(id: string | undefined): string {
  const found = getLearned(id);
  rmSync(fileOf(found.id));
  return `Consulta retirada: ${found.id}\n${publish(orgDir(), ["network"], `retira la consulta de red ${found.id}`)}`;
}
