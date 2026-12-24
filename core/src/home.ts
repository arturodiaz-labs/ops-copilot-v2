import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

export const home = process.env.OPS_COPILOT_HOME ?? join(homedir(), ".ops-copilot");
const configFile = join(home, "config.json");

type Config = { org?: string; team?: string; ready?: string[]; diagrams?: "auto" | "manual"; agent_models?: Record<string, string | undefined>; network?: Record<string, { enabled: boolean; expires?: string }>; orgs: Record<string, string> };

export class UserError extends Error {}

export function readConfig(): Config {
  return existsSync(configFile) ? JSON.parse(readFileSync(configFile, "utf8")) : { orgs: {} };
}

export function writeConfig(config: Config): void {
  mkdirSync(home, { recursive: true });
  writeFileSync(configFile, `${JSON.stringify(config, null, 2)}\n`);
}

export function slug(name: string | undefined, what: string): string {
  if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new UserError(`Indica ${what} en minúsculas y con guiones`);
  return name;
}

export function orgDir(name = readConfig().org): string {
  if (!name) throw new UserError("No hay organización activa. Créala con /ops:org-new o únete con /ops:setup");
  const dir = readConfig().orgs[name];
  if (!dir) throw new UserError(`No existe la organización '${name}'`);
  return dir;
}

export function registerOrg(name: string, dir: string): void {
  const config = readConfig();
  if (config.orgs[name] && config.orgs[name] !== resolve(dir)) throw new UserError(`La organización '${name}' ya está registrada en ${config.orgs[name]}`);
  writeConfig({ ...config, org: name, team: config.org === name ? config.team : undefined, ready: config.org === name ? config.ready : undefined, orgs: { ...config.orgs, [name]: resolve(dir) } });
}

export function teamNames(dir = orgDir()): string[] {
  const teams = join(dir, "teams");
  return existsSync(teams) ? readdirSync(teams).filter((f) => f.endsWith(".yaml")).map((f) => basename(f, ".yaml")).sort() : [];
}

export function teamFile(name = readConfig().team, dir = orgDir()): string {
  if (!name) throw new UserError("No hay equipo activo. Elígelo con /ops:team o créalo con /ops:team-new");
  if (!teamNames(dir).includes(name)) throw new UserError(`No existe el equipo '${name}'`);
  return join(dir, "teams", `${name}.yaml`);
}
