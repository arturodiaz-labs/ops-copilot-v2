import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const plugin = join(import.meta.dirname, "..");
const installed = () => join(process.env.CODEX_HOME ?? join(homedir(), ".codex"), "agents");

export const inCodex = () => (process.env.CODEX_THREAD_ID ?? process.env.PLUGIN_ROOT) !== undefined;
export const environment = () => (inCodex() ? "codex" : "claude-code");
export const named = (text: string) => (inCodex() ? text.replaceAll("/ops:", () => "$ops:") : text);

export function pendingAgents(from = plugin, to = installed()): { file: string; text: string }[] {
  const own = join(from, "codex", "agents");
  return readdirSync(own)
    .map((file) => ({ file: join(to, file), text: readFileSync(join(own, file), "utf8").replaceAll("<raíz>", () => from) }))
    .filter(({ file, text }) => !existsSync(file) || readFileSync(file, "utf8") !== text);
}

export function ensureAgents(check: boolean, print: (text: string) => void, from = plugin, to = installed()): boolean {
  const pending = pendingAgents(from, to);
  if (!pending.length) print("OK: los agentes están al día");
  else if (check) print(`FALTA instalar ${pending.length} agentes en ${to}`);
  else {
    mkdirSync(to, { recursive: true });
    for (const { file, text } of pending) writeFileSync(file, text);
    print(`OK: ${pending.length} agentes instalados en ${to}. Abre una sesión nueva para usarlos`);
  }
  return !check || !pending.length;
}
