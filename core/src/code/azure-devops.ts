import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { UserError } from "../home.ts";
import type { Access, Run } from "../setup.ts";
import type { Code, Commit } from "./port.ts";

const api = "api-version=7.1";
const resource = "499b84ac-1321-427f-aa17-267ca6975798";

export const azureDevopsAccess: Access = {
  tools: [{ command: "az", brew: "azure-cli", windows: ["winget", "install", "--exact", "--id", "Microsoft.AzureCLI", "--accept-source-agreements", "--accept-package-agreements", "--disable-interactivity"], url: "https://learn.microsoft.com/cli/azure/install-azure-cli" }],
  ready: ({ tenant }) => ["az", "account", "get-access-token", "--resource", resource, "--tenant", tenant, "--query", "expiresOn", "-o", "tsv"],
  login: ({ tenant }) => ["az", "login", "--tenant", tenant, "--allow-no-subscriptions"],
};

export function azureDevops(config: Record<string, string>, exec: Run = promisify(execFile)): Code {
  let token: Promise<string> | undefined;

  async function login(): Promise<string> {
    try {
      const { stdout } = await exec("az", ["account", "get-access-token", "--resource", resource, "--tenant", config.tenant, "--query", "accessToken", "-o", "tsv"], { shell: process.platform === "win32" });
      return stdout.trim();
    } catch {
      throw new UserError("No hay sesión en el repositorio de código. Ejecuta /ops:setup");
    }
  }

  async function call(url: string, body?: unknown): Promise<any> {
    const response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { authorization: `Bearer ${await (token ??= login())}`, accept: "application/json", "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
    if (response.ok && response.headers.get("content-type")?.includes("json")) return response.json();
    throw new UserError(`El repositorio de código respondió ${response.status}: ${response.status === 404 ? "no existe" : "sin acceso o con error"}`);
  }

  const root = (project: string) => `https://dev.azure.com/${config.organization}/${encodeURIComponent(project)}/_apis`;
  const git = (project: string, repo: string) => `${root(project)}/git/repositories/${encodeURIComponent(repo)}`;
  const at = (commit?: string) => (commit ? `&versionDescriptor.versionType=commit&versionDescriptor.version=${encodeURIComponent(commit)}` : "");
  const buildId = (image: string) => {
    const id = new RegExp(config.build_id_pattern ?? "^(\\d+)$").exec(image)?.[1];
    if (!id) throw new UserError(`No se puede deducir el build de '${image}'. Revisa modules.code.config.build_id_pattern`);
    return id;
  };

  return {
    repos: async (project) => (await call(`${root(project)}/git/repositories?${api}`)).value.map((r: { name: string }) => r.name),
    async version(project, image) {
      const build = await call(`${root(project)}/build/builds/${buildId(image)}?${api}`);
      return { build: String(build.id), commit: build.sourceVersion, branch: build.sourceBranch, finished: build.finishTime };
    },
    files: async (project, repo, commit) => (await call(`${git(project, repo)}/items?recursionLevel=full&${api}${at(commit)}`)).value.filter((f: any) => !f.isFolder).map((f: { path: string }) => f.path.slice(1)),
    read: async (project, repo, path, commit) => (await call(`${git(project, repo)}/items?path=${encodeURIComponent(`/${path}`)}&includeContent=true&${api}${at(commit)}`)).content,
    async search(project, repo, text) {
      const { results } = await call(`https://almsearch.dev.azure.com/${config.organization}/${encodeURIComponent(project)}/_apis/search/codesearchresults?${api}`, {
        searchText: text, $top: 25, $skip: 0, filters: { Project: [project], ...(repo && { Repository: [repo] }) },
      });
      return results.map((r: any) => ({ repo: r.repository.name, path: r.path.slice(1) }));
    },
    async commits(project, repo, { from, to }) {
      const { value } = await call(`${git(project, repo)}/commits?searchCriteria.fromDate=${from}&searchCriteria.toDate=${to}&searchCriteria.$top=30&${api}`);
      return value.map((c: any): Commit => ({ commit: c.commitId, author: c.author.name, date: c.author.date, message: c.comment }));
    },
    async changes(project, build) {
      const { value } = await call(`${root(project)}/build/builds/${buildId(build)}/changes?${api}`);
      return value.map((c: any): Commit => ({ commit: c.id, author: c.author?.displayName, date: c.timestamp, message: c.message }));
    },
  };
}
