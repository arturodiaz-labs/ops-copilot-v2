import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { home } from "../home.ts";
import type { NetworkConfig } from "../manifest.ts";
import { session } from "../usage.ts";
import { NetworkError } from "./port.ts";

const root = join(home, "usage");
const hour = 3_600_000;

function diagnosis(): { at: number; attack: boolean } {
  const dir = join(home, "evidence");
  const own = (existsSync(dir) ? readdirSync(dir) : []).map((id) => join(dir, id, "meta.json")).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, "utf8"))).filter((m) => m.session === session() && m.at);
  const last = own.sort((a, b) => b.at - a.at)[0];
  return last ? { at: last.at, attack: Boolean(last.attack) } : { at: Date.now() - hour, attack: false };
}

export function budget(config: NetworkConfig, extra: boolean, fresh: boolean): (kind: "consulta" | "exploración") => void {
  const { at, attack } = fresh ? { at: Date.now(), attack: true } : diagnosis();
  const file = join(root, `red-${session().replace(/[^\w-]/g, "")}.txt`);
  const spent = existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => l.split(" ")).filter(([time]) => Number(time) >= at) : [];
  const used = { consulta: spent.filter(([, kind]) => kind === "consulta").length, exploración: spent.filter(([, kind]) => kind === "exploración").length };
  const base = { consulta: (attack ? config.max_queries_attack : undefined) ?? (attack ? 60 : (config.max_queries ?? 30)), exploración: config.max_explorations ?? 3 };
  return (kind) => {
    const max = base[kind] * (extra ? 2 : 1);
    if (used[kind] >= max) throw new NetworkError("presupuesto", `se alcanzó el presupuesto de ${max} (${kind}) de este diagnóstico. Entrega lo que hay, di qué faltó y pide autorización a la persona para seguir con --extra`);
    used[kind]++;
    mkdirSync(root, { recursive: true, mode: 0o700 });
    appendFileSync(file, `${Date.now()} ${kind}\n`, { mode: 0o600 });
  };
}
