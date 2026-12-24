import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parse } from "yaml";
import { type File, providers } from "./providers.ts";

const repo = join(import.meta.dirname, "..", "..");
const source = join(repo, "plugins", "ops");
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

export function buildProvider(name: string, out = join(repo, providers[name]?.home ?? "")): string {
  const provider = providers[name];
  if (!provider) throw new Error(`Indica un proveedor: ${Object.keys(providers).join(", ")}`);
  const agents = readdirSync(join(source, "agents")).map((file) => {
    const { front, body } = split(read("agents", file));
    return provider.agent({ name: front.name, description: front.description, tools: toolsFor(name, front.name, front.tools), body: provider.text(body) });
  });
  const commands = readdirSync(join(source, "commands")).flatMap((file) => {
    const { front, body } = split(read("commands", file));
    return provider.command({ name: basename(file, ".md"), description: front.description, hint: front["argument-hint"], body: provider.text(body) });
  });
  const skills: File[] = (readdirSync(join(source, "skills"), { recursive: true }) as string[]).filter((f) => f.endsWith(".md")).map((file) => provider.skill({ path: `skills/${file.replaceAll("\\", "/")}`, text: provider.text(read("skills", file)) }));
  for (const owned of provider.owns) rmSync(join(out, owned), { recursive: true, force: true });
  for (const kept of provider.copies) cpSync(join(source, kept), join(out, kept), { recursive: true });
  for (const { path, text } of [...agents, ...commands, ...skills, ...provider.files(JSON.parse(read(".claude-plugin", "plugin.json")))]) {
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), text);
  }
  return out;
}

if (process.argv[1] === import.meta.filename) console.log(buildProvider(process.argv[2], process.argv[3]));
