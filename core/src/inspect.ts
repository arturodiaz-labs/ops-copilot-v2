import { parseArgs } from "node:util";
import { csv, local, readWindow, setting } from "./ask.ts";
import { UserError } from "./home.ts";
import { target } from "./manifest.ts";
import { maskSecrets } from "./mask.ts";
import { code, language } from "./modules.ts";

export const codeUsage = `Todas llevan --service, que ya resuelve proyecto y repo. --at <commit> lee esa versión; sin él, la rama por defecto.
version --version <versión desplegada>: build, commit y rama de esa versión.
changes --version <versión desplegada>: cambios que entraron en ese build.
commits --from --to: cambios del repo en ese periodo.
read --path <ruta o final de la ruta> [--at] [--lines 80-160]: archivo con números de línea.
config [--at]: archivos de configuración productiva, según el lenguaje.
files [--text parte de la ruta] [--at]: rutas del repo.
search --text <texto>: archivos que lo contienen. Con --project en vez de --service busca en todo el proyecto.
language: cómo leer los errores de ese lenguaje.
repos --project <proyecto>: repos del proyecto.`;

const numbered = (content: string, lines?: string) => {
  const all = maskSecrets(content).split("\n");
  const [from, to] = lines ? lines.split("-").map(Number) : [1, Math.min(all.length, 400)];
  if (!(from >= 1 && to >= from)) throw new UserError("--lines va como 80-160");
  return `líneas ${from} a ${Math.min(to, all.length)} de ${all.length}\n${all.slice(from - 1, to).map((l, i) => `${from + i}\t${l}`).join("\n")}`;
};

export async function inspect(args: string[]): Promise<string> {
  const option = { type: "string" } as const;
  const { values, positionals: [action] } = parseArgs({
    args, allowPositionals: true,
    options: { service: option, project: option, version: option, path: option, at: option, lines: option, text: option, from: option, to: option },
  });
  if (!action || action === "list") return codeUsage;
  const need = (name: keyof typeof values) => values[name] ?? (() => { throw new UserError(`Falta --${name}`); })();
  const { org, team } = setting();
  if (values.at && values.at.length < 40) throw new UserError("--at lleva el commit completo, como lo entregan version, commits y evidence");
  const source = action === "language" ? undefined! : code(org);
  if (action === "repos") return (await source.repos(need("project"))).join("\n");
  if (action === "search" && values.project) return csv(await source.search(values.project, undefined, need("text")), ["repo", "path"]);

  const { repo, code_project: project, stack } = target(need("service"), team, org);
  const spoken = language(stack);
  if (action === "language") return `módulo ${spoken.name}, confianza ${spoken.confidence}\nerrores que delatan un ataque:\n${Object.entries(spoken.injection).map(([error, means]) => `${error}: ${means}`).join("\n")}`;
  if (!project) throw new UserError(`No se conoce el proyecto de código de '${values.service}'. Falta code_project en el manifiesto`);
  const resolvePath = async (path: string) => {
    const files = await source.files(project, repo, values.at);
    const found = files.filter((f) => f === path || f.endsWith(`/${path}`));
    if (found.length === 1) return found[0];
    throw new UserError(found.length ? `Hay varios archivos: ${found.join(", ")}` : `No existe ${path} en ${repo}. Búscalo con search`);
  };
  const history = (rows: { date: string }[]) => csv(rows.map((r) => ({ ...r, date: local(r.date, org.timezone as string) })), ["commit", "author", "date", "message"]);
  switch (action) {
    case "version": {
      const { build, commit, branch, finished } = await source.version(project, need("version"));
      return `proyecto: ${project}\nrepo: ${repo}\nbuild: ${build}\ncommit: ${commit}\nrama o tag: ${branch}\nterminó: ${finished ? local(finished, org.timezone as string) : "desconocido"}`;
    }
    case "changes": return history(await source.changes(project, need("version")));
    case "commits": return history(await source.commits(project, repo, readWindow(values.from, values.to)));
    case "read": {
      const path = await resolvePath(need("path"));
      return `${repo}/${path}@${values.at?? "rama por defecto"}, ${numbered(await source.read(project, repo, path, values.at), values.lines)}`;
    }
    case "files": return (await source.files(project, repo, values.at)).filter((f) => !values.text || f.toLowerCase().includes(values.text.toLowerCase())).slice(0, 300).join("\n");
    case "config": {
      const paths = (await source.files(project, repo, values.at)).filter((f) => spoken.config.test(f)).slice(0, 5);
      if (!paths.length) return `No hay archivos de configuración conocidos para ${spoken.name}. Búscalos con files`;
      return (await Promise.all(paths.map(async (p) => `${repo}/${p}, ${numbered(await source.read(project, repo, p, values.at))}`))).join("\n\n");
    }
    case "search": return csv(await source.search(project, repo, need("text")), ["repo", "path"]);
    default: throw new UserError(`No existe la operación '${action}'.\n${codeUsage}`);
  }
}
