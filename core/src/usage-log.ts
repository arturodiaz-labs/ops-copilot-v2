import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { home } from "./home.ts";

const root = join(home, "usage");
const lifetime = 30 * 86_400_000;
const fileOf = (name: string) => join(root, `${name.replace(/[^\w.-]/g, "")}.jsonl`);

export function append(name: string, entry: object): void {
  try {
    mkdirSync(root, { recursive: true, mode: 0o700 });
    for (const old of readdirSync(root).map((f) => join(root, f))) if (Date.now() - statSync(old).mtimeMs > lifetime) rmSync(old, { force: true });
    appendFileSync(fileOf(name), `${JSON.stringify(entry)}\n`, { mode: 0o600 });
  } catch {}
}

export function entries<T>(name: string): T[] {
  return existsSync(fileOf(name)) ? readFileSync(fileOf(name), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as T) : [];
}
