import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parse } from "yaml";
import { economicAgents, environments } from "../src/agents.ts";
import { type File, providers } from "./providers.ts";

const source = join(import.meta.dirname, "..", "..", "plugins", "ops");
const read = (...path: string[]) => readFileSync(join(source, ...path), "utf8");
const split = (text: string) => {
  const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)!;
  return { front: parse(front) as Record<string, string>, body: body.trim() };
};

export function toolsFor(name: string, agent: string, tools: string): string[] {
  return tools.split(",").map((tool) => {
    const own = providers[name].tools[tool.trim()];
    if (!own) throw new Error(`${name} no tiene equivalente para la herramienta ${tool.trim()}, que usa ${agent}`);
    return own;
  });
}

export function buildProvider(name: string, out: string): void {
  const provider = providers[name];
  if (!provider) throw new Error(`Indica un proveedor: ${Object.keys(providers).join(", ")}`);
  const adapt = (text: string) => text.replaceAll("${CLAUDE_PLUGIN_ROOT}", provider.root);
  const agents = readdirSync(join(source, "agents")).map((file) => {
    const { front, body } = split(read("agents", file));
    return provider.agent({ name: front.name, description: front.description, model: economicAgents.includes(front.name) ? environments[name].economico : undefined, tools: toolsFor(name, front.name, front.tools), body: adapt(body) });
  });
  const commands = readdirSync(join(source, "commands")).map((file) => {
    const { front, body } = split(read("commands", file));
    return provider.command({ name: basename(file, ".md"), description: front.description, body: adapt(body).replaceAll("$ARGUMENTS", provider.args) });
  });
  const skills: File[] = (readdirSync(join(source, "skills"), { recursive: true }) as string[]).filter((f) => f.endsWith(".md")).map((file) => ({ path: join("skills", file), text: adapt(read("skills", file)) }));
  rmSync(out, { recursive: true, force: true });
  for (const kept of ["bin", "skills"]) cpSync(join(source, kept), join(out, kept), { recursive: true });
  for (const { path, text } of [...agents, ...commands, ...skills, ...provider.files(JSON.parse(read(".claude-plugin", "plugin.json")))]) {
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), text);
  }
}

if (process.argv[1] === import.meta.filename) {
  const [name = "", out = join(import.meta.dirname, "..", "..", "dist", name)] = process.argv.slice(2);
  buildProvider(name, out);
  console.log(out);
}
