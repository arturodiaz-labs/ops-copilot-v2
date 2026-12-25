import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { home, slug, UserError } from "./home.ts";
import type { Gap } from "./network/port.ts";
import type { Window } from "./telemetry/port.ts";

export const root = join(home, "evidence");

export const sectionsOf = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".txt")).map((f) => f.replace(/\.txt$/, "")).filter((f) => f !== "resumen").join(", ");

export type Meta = Window & { team: string; flow?: string; gb: number; started?: string; fingerprint: string[]; missing?: string[]; org?: string; session?: string; at?: number; end?: number; kind?: string; attack?: boolean; gaps?: Gap[] };

export function evidenceDir(id: string): string {
  const dir = join(root, slug(id, "el id de la evidencia"));
  if (!existsSync(dir)) throw new UserError(`No existe la evidencia '${id}'. Se guarda 7 días`);
  return dir;
}

export const evidences = (): { id: string; meta: Meta }[] =>
  (existsSync(root) ? readdirSync(root) : []).filter((id) => existsSync(join(root, id, "meta.json"))).map((id) => ({ id, meta: JSON.parse(readFileSync(join(root, id, "meta.json"), "utf8")) as Meta }));
