import { execFileSync } from "node:child_process";
import { UserError } from "./home.ts";

export type Run = (command: string, args: string[], input?: string) => string;
export type Vault = { name: string; get(account: string): string | undefined; set(account: string, secret: string): void; remove(account: string): boolean };

export const service = "ops-copilot.cloudflare";
export const variable = "CLOUDFLARE_API_TOKEN";

const execute: Run = (command, args, input) => execFileSync(command, args, { input: input ?? "", encoding: "utf8", stdio: ["pipe", "pipe", "ignore"], timeout: 60_000 });

const safe = (value: string, what: string) => {
  if (!/^[\w.-]+$/.test(value)) throw new UserError(`${what} tiene caracteres que no se esperaban`);
  return value;
};

const attempt = <T>(action: () => T): T | undefined => {
  try {
    return action();
  } catch {
    return undefined;
  }
};

const keychain = (run: Run): Vault => ({
  name: "Llavero de macOS",
  get: (account) => attempt(() => run("security", ["find-generic-password", "-a", safe(account, "La organización"), "-s", service, "-w"]).trim()) || undefined,
  set: (account, secret) => void run("security", ["-i"], `add-generic-password -U -a ${safe(account, "La organización")} -s ${service} -w ${safe(secret, "El token")}\n`),
  remove: (account) => attempt(() => run("security", ["delete-generic-password", "-a", safe(account, "La organización"), "-s", service])) !== undefined,
});

const load = "$ErrorActionPreference='Stop';[void][Windows.Security.Credentials.PasswordVault,Windows.Security.Credentials,ContentType=WindowsRuntime];$v=New-Object Windows.Security.Credentials.PasswordVault;";

const credentials = (run: Run): Vault => {
  const shell = (script: string, input?: string) => run("powershell", ["-NoProfile", "-NonInteractive", "-Command", load + script], input);
  const at = (account: string) => `'${service}','${safe(account, "La organización")}'`;
  return {
    name: "Administrador de credenciales de Windows",
    get: (account) => attempt(() => shell(`$c=$v.Retrieve(${at(account)});$c.RetrievePassword();[Console]::Out.Write($c.Password)`).trim()) || undefined,
    set: (account, secret) => void shell(`$s=[Console]::In.ReadLine();$v.Add((New-Object Windows.Security.Credentials.PasswordCredential(${at(account)},$s)))`, `${safe(secret, "El token")}\n`),
    remove: (account) => attempt(() => shell(`$v.Remove($v.Retrieve(${at(account)}))`)) !== undefined,
  };
};

export function vault(platform = process.platform, run: Run = execute): Vault | undefined {
  if (run === execute && process.env.OPS_COPILOT_KEYCHAIN === "off") return undefined;
  if (platform === "darwin") return keychain(run);
  if (platform === "win32") return credentials(run);
  return undefined;
}

export function readToken(account: string, env: NodeJS.ProcessEnv, store: () => Vault | undefined): { token: string; from: string } | undefined {
  const fixed = env[variable]?.trim();
  if (fixed) return { token: fixed, from: `la variable ${variable}` };
  const kept = store();
  const token = kept?.get(account);
  return token ? { token, from: kept!.name } : undefined;
}

export const currentToken = (account: string) => readToken(account, process.env, vault);

export function saveToken(account: string, secret: string, store: Vault | undefined): string {
  if (!store) throw new UserError(`Este sistema no tiene un llavero compatible. Usa la variable de entorno ${variable}: no se guarda en texto plano`);
  try {
    store.set(account, secret);
  } catch (error) {
    if (error instanceof UserError) throw error;
    throw new UserError(`No se pudo escribir en ${store.name}. Usa la variable de entorno ${variable}: no se guarda en texto plano`);
  }
  if (store.get(account) !== secret) throw new UserError(`${store.name} no devolvió el token guardado. Usa la variable de entorno ${variable}`);
  return store.name;
}
