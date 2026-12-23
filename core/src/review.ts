import { userInfo } from "node:os";
import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { allCases, publishCase, readCase, writeCase, type Case } from "./cases.ts";
import { orgDir, teamNames, UserError } from "./home.ts";
import { loadTeam } from "./manifest.ts";
import { mask } from "./mask.ts";
import { git } from "./repo.ts";

const verdicts = ["aprobado", "corregido", "rechazado"];

export function reviewer(team?: string): string {
  const setting = (key: string) => {
    try {
      return git(orgDir(), "config", key);
    } catch {
      return "";
    }
  };
  const [name, email] = [setting("user.name") || userInfo().username, setting("user.email")];
  const approvers = team && teamNames().includes(team) ? (loadTeam(team).approvers as string[] | undefined) : undefined;
  if (approvers && !approvers.some((a) => [name, email].map((v) => v.toLowerCase()).includes(a.toLowerCase()))) throw new UserError(`'${name}' no está en approvers del equipo '${team}'. Aprueban: ${approvers.join(", ")}`);
  return name;
}

export const proposal = (c: Case) => c.proposed ?? { type: c.type, origin: c.origin, root_cause: c.root_cause };

export function review(args: string[]): string {
  const option = { type: "string" } as const;
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { verdict: option, type: option, origin: option, cause: option, worked: option, note: option } });
  const c = readCase(positionals[0]);
  const { verdict, type, origin, cause, worked, note } = values;
  if (!verdict || !verdicts.includes(verdict)) throw new UserError(`--verdict lleva ${verdicts.join(", ")}`);
  if (!c.status) throw new UserError(`'${c.id}' no es un diagnóstico por revisar`);
  if (c.closed && verdict !== "rechazado") throw new UserError("Ese caso está cerrado con su post-mortem. Corrige el post-mortem y cárgalo de nuevo");
  if (verdict === "corregido" && !cause) throw new UserError("Para corregir indica --cause con la causa real, y --origin o --type si también cambian");
  if (verdict === "rechazado" && !note) throw new UserError("Para rechazar indica --note con el motivo");
  if (verdict !== "corregido" && (type || origin || cause)) throw new UserError("--type, --origin y --cause solo van con --verdict corregido");
  if (type && !["bug", "incidente", "ataque"].includes(type)) throw new UserError("--type lleva bug, incidente o ataque");
  const real = Object.fromEntries(Object.entries({ type, origin, root_cause: cause, worked }).filter(([, v]) => v).map(([k, v]) => [k, mask(v!)]));
  writeCase({ ...c, ...real, status: verdict, ...(verdict === "corregido" ? { proposed: proposal(c) } : {}), reviews: [...(c.reviews ?? []), { verdict, by: reviewer(c.team), at: new Date().toISOString(), ...(note ? { note: mask(note) } : {}) }] });
  return [`caso ${c.id}: ${verdict}`, verdict === "rechazado" ? "su causa no se usará. En un incidente parecido se avisará que no era esa" : "se usará como hipótesis en incidentes parecidos", publishCase(c.id)].join("\n");
}

export function listCases(args: string[]): string {
  const { values } = parseArgs({ args, options: { pending: { type: "boolean", default: false } } });
  const cases = allCases().filter((c) => c.status);
  const shown = cases.filter((c) => !values.pending || c.status === "propuesto" || !c.closed);
  const judged = cases.map((c) => c.diagnosis_was).filter((d) => d && d !== "sin-diagnostico");
  const count = (value: string) => judged.filter((d) => d === value).length;
  return [
    ...shown.map((c) => [c.id, c.status, c.closed ? "con post-mortem" : "sin post-mortem", c.type, c.title ?? c.root_cause?.slice(0, 80)].join(" | ")),
    ...(shown.length ? [] : ["No hay casos"]),
    ...(judged.length ? [`precisión según los post-mortem: ${count("correcto")} correctos, ${count("parcial")} parciales y ${count("incorrecto")} incorrectos`] : []),
  ].join("\n");
}

export const showCase = (id: string) => stringify(readCase(id), { lineWidth: 0 }).trimEnd();
