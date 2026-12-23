import { UserError } from "./home.ts";
import { target, type Org, type Team } from "./manifest.ts";
import { maskSecrets } from "./mask.ts";
import { code, language } from "./modules.ts";

export type Suspect = { service: string; version?: string; samples: string[]; route?: string };

const knob = /time-?out|pool|retr(?:y|ies)|circuit|rate-?limit|threads?\b|max-?(?:active|idle|wait|total|connections)|open-in-view/i;

export function excerpt(content: string, line: number, around: number): string {
  const all = content.split("\n");
  const from = Math.max(1, line - around);
  return all.slice(from - 1, line + around).map((text, i) => `${from + i}\t${text}`).join("\n");
}

export const knobs = (content: string) => content.split("\n").flatMap((text, i) => (knob.test(text) && !/^\s*(#|\/\/)/.test(text) ? [`${i + 1}\t${text}`] : [])).slice(0, 40).join("\n");

export function linked(content: string, files: string[]): string[] {
  const names = new Set([...content.matchAll(/\b([A-Za-z]\w{3,})\b/g)].map(([, name]) => name[0].toUpperCase() + name.slice(1)));
  const stem = (file: string) => file.split("/").at(-1)!.replace(/\.\w+$/, "");
  const rank = (file: string) => (/(response|dto|result)$/i.test(stem(file)) ? 0 : /impl$/i.test(stem(file)) ? 1 : /service$/i.test(stem(file)) ? 2 : 3);
  return files.filter((f) => /\.\w+$/.test(f) && !/test/i.test(f) && names.has(stem(f).replace(/Impl$/, ""))).sort((a, b) => rank(a) - rank(b)).slice(0, 5);
}

const body = (content: string) => content.split("\n").map((text, i) => `${i + 1}\t${text}`).filter((l) => !/^\d+\t\s*(import\b|package\b|from\b|using\b|$)/.test(l)).slice(0, 60).join("\n");

export async function facts(org: Org, team: Team, suspects: Suspect[]): Promise<{ text: string; missing: string[] }> {
  const missing: string[] = [];
  const source = code(org);

  async function one({ service, version, samples, route }: Suspect): Promise<string> {
    const { repo, code_project: project, stack } = target(service, team, org);
    if (!project) throw new UserError("no se conoce su proyecto de código");
    const spoken = language(stack);
    const built = version ? await source.version(project, version).catch(() => undefined) : undefined;
    const files = await source.files(project, repo, built?.commit);
    const read = (path: string) => source.read(project, repo, path, built?.commit).then(maskSecrets);
    const frames = samples.flatMap((s) => spoken.frames(s).slice(0, 2)).filter((f, i, all) => all.findIndex((o) => o.path === f.path) === i).slice(0, 4);
    const flagged = frames.flatMap(({ path, line }) => files.filter((f) => f === path || f.endsWith(`/${path}`)).slice(0, 1).map((file) => ({ file, line })));
    const handlers = route ? (await source.search(project, repo, route)).map((r) => r.path).filter((f) => files.includes(f) && !/test/i.test(f)).slice(0, 4) : [];
    const near = (content: string) => {
      const line = content.split("\n").findIndex((l) => l.includes(route!) && !l.startsWith("import")) + 1;
      return excerpt(content, line || 1, 24);
    };
    const handled = await Promise.all(handlers.map(async (file) => ({ file, text: near(await read(file)) })));
    const behind = linked(handled.map((h) => h.text).join("\n"), files.filter((f) => !handlers.includes(f)));
    const parts = await Promise.all([
      ...files.filter((f) => spoken.config.test(f)).slice(0, 5).map(async (f) => [`${f}: tiempos, pools, reintentos y límites`, knobs(await read(f))]),
      ...flagged.map(async ({ file, line }) => [`${file}, línea ${line} señalada por el error`, excerpt(await read(file), line, 14)]),
      ...handled.map(({ file, text }) => [`${file}, atiende la ruta atacada`, text]),
      ...behind.map(async (file) => [`${file}, usado por la ruta atacada`, body(await read(file))]),
    ]);
    return [`# ${repo} | versión ${version ?? "desconocida"} | commit ${built?.commit ?? "no resuelto: es la rama por defecto"}`, ...parts.filter(([, body]) => body).map(([title, body]) => `## ${title}\n${body}`)].join("\n");
  }

  const read = await Promise.all(suspects.map((s) => one(s).catch((error) => {
    if (!(error instanceof UserError)) throw error;
    missing.push(`código de ${s.service}: ${error.message}`);
    return "";
  })));
  return { text: read.filter(Boolean).join("\n\n"), missing };
}
