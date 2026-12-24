import { execFileSync, type ExecFileOptions } from "node:child_process";
import { inCodex } from "./codex.ts";

export type Command = [string, ...string[]];
type Tool = { command: string; brew: string; windows: Command; url: string };
export type Run = (command: string, args: string[], options: ExecFileOptions) => Promise<{ stdout: string }>;
export type Access = {
  tools: Tool[];
  ready(config: Record<string, string>): Command;
  login(config: Record<string, string>): Command;
  prepare?(config: Record<string, string>): Command;
};
export type System = { windows: boolean; works(command: Command): boolean; read(command: Command): string; run(command: Command): void; install(command: Command): void };
export type Mode = { check: boolean; skipLogin: boolean };

const windows = process.platform === "win32";
const savedPath = "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')";

export const system: System = {
  windows,
  works([command, ...args]) {
    try {
      execFileSync(command, args, { stdio: "ignore", shell: windows, timeout: 60_000 });
      return true;
    } catch {
      return false;
    }
  },
  read([command, ...args]) {
    try {
      return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], shell: windows, timeout: 60_000 });
    } catch {
      return "";
    }
  },
  run: ([command, ...args]) => void execFileSync(command, args, { stdio: "inherit", shell: windows }),
  install([command, ...args]) {
    execFileSync(command, args, { stdio: "inherit" });
    if (windows) process.env.PATH = `${execFileSync("powershell", ["-NoProfile", "-Command", savedPath], { encoding: "utf8" }).trim()};${process.env.PATH}`;
  },
};

export function connect(name: string, access: Access, config: Record<string, string>, { check, skipLogin }: Mode, print: (text: string) => void, on: System = system): boolean {
  const installed = (command: string) => on.works([on.windows ? "where" : "which", command]);
  const attempt = (action: () => void) => {
    try {
      action();
      return true;
    } catch {
      return false;
    }
  };
  print(`== ${name}`);
  const missing = access.tools.filter((t) => !installed(t.command));
  for (const tool of missing) {
    const command: Command = on.windows ? tool.windows : ["brew", "install", tool.brew];
    if (!installed(command[0])) print(`FALTA ${tool.command}: instálalo a mano desde ${tool.url}`);
    else if (check) print(`FALTA ${tool.command}: el setup lo instala con: ${command.join(" ")}`);
    else if (!attempt(() => on.install(command))) print(`ERROR: no se pudo instalar ${tool.command}. Instálalo a mano desde ${tool.url}`);
    else if (!installed(tool.command)) print(`FALTA ${tool.command}: quedó instalado, pero esta terminal no lo ve. Reiníciala y repite el setup`);
  }
  if (missing.some((t) => check || !installed(t.command))) return false;

  const login = access.login(config);
  if (!on.works(access.ready(config))) {
    if (check || skipLogin) {
      print(`FALTA iniciar sesión: ${login.join(" ")}`);
      return false;
    }
    print("Abriendo el navegador para iniciar sesión...");
    if (!attempt(() => on.run(login))) {
      print(`ERROR: falló el inicio de sesión. Ejecuta: ${login.join(" ")}`);
      return false;
    }
  }
  if (!check && access.prepare) on.run(access.prepare(config));
  const ok = on.works(access.ready(config));
  print(ok ? "OK: responde" : "ERROR: no responde después de iniciar sesión");
  return ok;
}

const drawer = "diagram-design@diagram-design";

export function ensureDrawer(check: boolean, print: (text: string) => void, on: System = system, codex = inCodex()): boolean {
  const host = codex ? "codex" : "claude";
  const install: Command[] = [[host, "plugin", "marketplace", "add", "cathrynlavery/diagram-design"], [host, "plugin", codex ? "add" : "install", drawer]];
  const installed = () => on.read([host, "plugin", "list", "--json"]).includes(`"${drawer}"`);
  const manual = install.map((c) => c.join(" ")).join(" y luego ");
  print("== diagramas");
  if (installed()) {
    print("OK: el plugin ya está instalado");
    return true;
  }
  if (check) {
    print(`FALTA el plugin de diagramas: el setup lo instala con: ${manual}`);
    return false;
  }
  try {
    for (const command of install) on.run(command);
  } catch {}
  const ok = installed();
  print(ok ? "OK: plugin instalado. Reinicia la sesión para usarlo" : `AVISO: no se pudo instalar el plugin de diagramas. El diagnóstico y el diagrama normal funcionan igual. Para instalarlo a mano: ${manual}`);
  return ok;
}
