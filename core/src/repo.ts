import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { UserError } from "./home.ts";

const ignored = [".DS_Store"];
const limits: Record<string, number> = { push: 300_000, pull: 8_000 };
const quiet = { ...process.env, GIT_TERMINAL_PROMPT: "0" };

export const git = (dir: string, ...args: string[]) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", timeout: limits[args[0]] ?? 15_000, stdio: ["ignore", "pipe", "ignore"], env: quiet }).trim();

const attempt = (action: () => unknown) => {
  try {
    action();
    return true;
  } catch {
    return false;
  }
};

export const remoteOf = (dir: string): string | undefined => {
  if (!existsSync(join(dir, ".git"))) return undefined;
  try {
    return git(dir, "remote", "get-url", "origin").replace(/\/\/[^/@]*@/, "//");
  } catch {
    return undefined;
  }
};

function protect(dir: string): void {
  const file = join(dir, ".gitignore");
  const lines = existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean) : [];
  const missing = ignored.filter((l) => !lines.includes(l));
  if (missing.length) writeFileSync(file, `${[...lines, ...missing].join("\n")}\n`);
}

export function pull(dir: string): boolean {
  if (attempt(() => git(dir, "pull", "--rebase", "--autostash", "--quiet"))) return true;
  if (existsSync(join(dir, ".git", "rebase-merge")) || existsSync(join(dir, ".git", "rebase-apply"))) attempt(() => git(dir, "rebase", "--abort"));
  return false;
}

export function publish(dir: string, paths: string[], message: string): string {
  const remote = remoteOf(dir);
  if (!remote) return "guardado solo en esta máquina: la organización no tiene repositorio remoto";
  protect(dir);
  const pending = `guardado en esta máquina, pero no se pudo subir a ${remote}. Se sube con el próximo caso o con org push`;
  const committed = attempt(() => {
    git(dir, "add", "--", ".gitignore", ...paths);
    if (git(dir, "status", "--porcelain", "--", ".gitignore", ...paths)) git(dir, "commit", "--quiet", "-m", message, "--", ".gitignore", ...paths);
  });
  if (!committed) return pending;
  return push(dir) ? `subido a ${remote}` : pending;
}

export const push = (dir: string): boolean => {
  const send = () => attempt(() => git(dir, "push", "--quiet", "-u", "origin", "HEAD"));
  return send() || (pull(dir) && send());
};

export const webUrl = (url: string) => url.replace(/^(?:ssh:\/\/)?git@([^:/]+)[:/]/, "https://$1/").replace(/\/\/[^/@]*@/, "//");

const isPublic = (url: string): boolean =>
  /^https?:/.test(webUrl(url)) && attempt(() => execFileSync("git", ["-c", "credential.helper=", "ls-remote", "--heads", "--", webUrl(url)], { timeout: 15_000, stdio: "ignore", env: { ...quiet, GIT_ASKPASS: "true" } }));

export function link(dir: string, url: string, org: string): string {
  if (!url) throw new UserError("Indica la url del repositorio privado");
  if (remoteOf(dir)) throw new UserError(`La organización ya usa ${remoteOf(dir)}`);
  if (isPublic(url)) throw new UserError("Ese repositorio es público: cualquiera vería los casos y las fallas de seguridad de la organización. Usa uno privado");
  let heads: string;
  try {
    heads = git(dir, "ls-remote", "--heads", "--", url);
  } catch {
    throw new UserError("No se pudo leer ese repositorio. Revisa la url y tu acceso");
  }
  if (heads) throw new UserError("Ese repositorio ya tiene contenido. Si es el de tu organización, únete con org add <url>");
  if (!existsSync(join(dir, ".git"))) git(dir, "init", "--quiet", "-b", "main");
  protect(dir);
  git(dir, "remote", "add", "origin", url);
  git(dir, "add", "--", ...[".gitignore", "org.yaml", "teams", "cases"].filter((p) => existsSync(join(dir, p))));
  if (git(dir, "status", "--porcelain", "--untracked-files=no")) git(dir, "commit", "--quiet", "-m", `Organización ${org}`);
  if (!push(dir)) throw new UserError(`Quedó enlazado, pero no se pudo subir. Revisa tu permiso de escritura y ejecuta org push`);
  return `subido a ${remoteOf(dir)}`;
}
