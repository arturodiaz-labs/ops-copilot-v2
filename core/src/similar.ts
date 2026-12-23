import type { Cause } from "./causes.ts";
import type { Case } from "./cases.ts";
import type { Row } from "./telemetry/port.ts";

const steady = (text: string) => text.replace(/\d{3,}/g, "#").replace(/\s+/g, " ").trim();

export const fingerprint = (candidates: Pick<Cause, "type" | "role" | "where">[], errors: { service: string; text: string }[]): string[] =>
  [...new Set([...candidates.filter((c) => c.role === "origen posible").slice(0, 5).map((c) => `${c.type} @ ${c.where}`), ...errors.map((e) => `error @ ${e.service}: ${e.text}`)].map(steady))];

const reviewed = ["aprobado", "corregido", "rechazado"];

function mistake(c: Case): string {
  if (c.status === "rechazado") return `${c.root_cause ?? ""}. Motivo: ${c.reviews?.at(-1)?.note ?? "sin registrar"}`.slice(0, 300);
  return c.proposed?.root_cause && c.proposed.root_cause !== c.root_cause ? c.proposed.root_cause.slice(0, 300) : "";
}

const words = (signals: string[]) => [...new Set(signals.flatMap((s) => s.split(/[\s@,|;:"'()[\]{}=]+/)).filter((w) => w.length >= 6 && /[a-z]/i.test(w)))].slice(0, 60);

export async function similar(signals: string[], cases: (Case & { story: string })[]): Promise<Row[]> {
  const known = cases.filter((c) => reviewed.includes(c.status!));
  if (!known.length || !signals.length) return [];
  process.removeAllListeners("warning");
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(":memory:");
  db.exec("create table mark (id text, value text); create virtual table story using fts5(id unindexed, body, tokenize = 'unicode61 remove_diacritics 2')");
  const [mark, story] = [db.prepare("insert into mark values (?, ?)"), db.prepare("insert into story values (?, ?)")];
  for (const c of known) {
    for (const value of c.fingerprint ?? []) mark.run(c.id, value);
    story.run(c.id, [c.title, c.origin, c.root_cause, c.signature, ...(c.fingerprint ?? []), c.story].filter(Boolean).join("\n"));
  }
  const hits = new Map(known.map((c) => [c.id, { cause: [] as string[], errors: [] as string[], loose: [] as string[] }]));
  const same = db.prepare("select distinct id from mark where value = ?");
  const near = db.prepare("select id from story where story match ?");
  for (const s of signals) for (const { id } of same.all(s)) hits.get(String(id))![s.startsWith("error @") ? "errors" : "cause"].push(s);
  for (const w of words(signals)) for (const { id } of near.all(`"${w}"`)) hits.get(String(id))!.loose.push(w);
  db.close();
  return known.map((c) => ({ c, ...hits.get(c.id)! }))
    .filter(({ cause, errors, loose }) => cause.length || errors.length || loose.length >= 2)
    .sort((a, b) => b.cause.length - a.cause.length || b.errors.length - a.errors.length || b.loose.length - a.loose.length)
    .slice(0, 3)
    .map(({ c, cause, errors, loose }) => ({
      case: c.id, status: c.closed ? `${c.status}, con post-mortem` : c.status, type: c.type,
      ...(c.status === "rechazado" ? { origin: "", cause: "", worked: "", fixed_in: "" } : { origin: c.origin ?? "", cause: (c.root_cause ?? "").slice(0, 300), worked: (c.worked ?? "sin registrar").slice(0, 300), fixed_in: c.fixed_in ?? "" }),
      wrong_before: mistake(c),
      match: cause.length ? `misma causa medida: ${cause.slice(0, 3).join("; ")}` : errors.length ? `solo los mismos errores, el origen puede ser otro: ${errors.slice(0, 3).join("; ")}` : `solo por texto: ${loose.slice(0, 5).join(", ")}`,
    }));
}
