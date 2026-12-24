import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { economicAgents, environments } from "../src/agents.ts";

const { gemini } = environments;
const source = join(import.meta.dirname, "..", "..", "plugins", "ops");
const tools: Record<string, string[]> = { Bash: ["run_shell_command"], Read: ["read_file"], Write: ["write_file"], Grep: ["grep_search"], Glob: ["glob"], Skill: ["activate_skill"] };

const adapt = (text: string) => text.replaceAll("${CLAUDE_PLUGIN_ROOT}", "$HOME/.gemini/extensions/ops");
const split = (text: string) => {
  const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)!;
  return { front: parse(front) as Record<string, string>, body: adapt(body).trim() };
};

export function buildGemini(out: string): void {
  rmSync(out, { recursive: true, force: true });
  for (const dir of ["agents", "commands/ops", "hooks", "bin"]) mkdirSync(join(out, dir), { recursive: true });
  const { version, description } = JSON.parse(readFileSync(join(source, ".claude-plugin", "plugin.json"), "utf8"));
  writeFileSync(join(out, "gemini-extension.json"), `${JSON.stringify({ name: "ops", version, description }, null, 2)}\n`);
  cpSync(join(source, "bin", "cli.mjs"), join(out, "bin", "cli.mjs"));
  cpSync(join(source, "skills"), join(out, "skills"), { recursive: true });
  for (const file of (readdirSync(join(out, "skills"), { recursive: true }) as string[]).filter((f) => f.endsWith(".md"))) {
    const path = join(out, "skills", file);
    writeFileSync(path, adapt(readFileSync(path, "utf8")));
  }
  for (const file of readdirSync(join(source, "agents"))) {
    const { front, body } = split(readFileSync(join(source, "agents", file), "utf8"));
    const own = front.tools.split(",").flatMap((t) => tools[t.trim()] ?? []);
    writeFileSync(join(out, "agents", file), `---\n${stringify({ name: front.name, description: front.description, kind: "local", ...(gemini.economico && economicAgents.includes(front.name) ? { model: gemini.economico } : {}), tools: own }, { lineWidth: 0 })}---\n\n${body}\n`);
  }
  for (const file of readdirSync(join(source, "commands"))) {
    const { front, body } = split(readFileSync(join(source, "commands", file), "utf8"));
    writeFileSync(join(out, "commands", "ops", file.replace(/\.md$/, ".toml")), `description = ${JSON.stringify(front.description)}\nprompt = ${JSON.stringify(body.replaceAll("$ARGUMENTS", "{{args}}"))}\n`);
  }
  const start = { type: "command", command: 'node "${extensionPath}/bin/cli.mjs" session --json', timeout: 10_000 };
  writeFileSync(join(out, "hooks", "hooks.json"), `${JSON.stringify({ hooks: { SessionStart: [{ matcher: "startup", hooks: [start] }] } }, null, 2)}\n`);
}

if (process.argv[1] === import.meta.filename) {
  const out = process.argv[2] ?? join(import.meta.dirname, "..", "..", "dist", "gemini");
  buildGemini(out);
  console.log(out);
}
