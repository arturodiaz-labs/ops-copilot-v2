import { createInterface } from "node:readline/promises";
import { environments } from "./agents.ts";
import { ensureAgents } from "./codex.ts";
import { readConfig, registerOrg, teamNames, UserError, writeConfig } from "./home.ts";
import { loadOrg } from "./manifest.ts";
import { ensureDrawer, system, type System } from "./setup.ts";

export const source = "https://github.com/arturodiaz-labs/ops-copilot-v2.git";
const plugin = "ops@ops-copilot";
const hosts = {
  "claude-code": { title: "Claude Code", command: "claude", next: "Reinicia Claude Code", prefix: "/ops:" },
  codex: { title: "Codex", command: "codex", next: "Abre /hooks y aprueba los de ops: hasta entonces no se bloquea la lectura del token ni un modelo no permitido. Después abre una sesión nueva", prefix: "$ops:" },
};
export type Host = keyof typeof hosts;
export type Steps = {
  ask(question: string): Promise<string>;
  print(text: string): void;
  addOrg(source: string): void;
  login(): Promise<void>;
  setup(uses: string): Promise<void>;
  on?: System;
};

export async function terminal(question: string): Promise<string> {
  const reader = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  const cancel = () => process.exit(130);
  reader.once("close", cancel);
  const answer = await reader.question(question);
  reader.off("close", cancel);
  reader.close();
  return answer.trim();
}

function installPlugin(host: Host, ref: string, print: Steps["print"], on: System): boolean {
  const { title, command } = hosts[host];
  print(`\n== ${title}`);
  if (host === "codex") on.works(["codex", "plugin", "remove", plugin]);
  on.works([command, "plugin", "marketplace", "remove", "ops-copilot"]);
  try {
    if (host === "claude-code") {
      on.run(["claude", "plugin", "marketplace", "add", `${source}#${ref}`]);
      on.run(["claude", "plugin", "install", plugin]);
      return true;
    }
    on.run(["codex", "plugin", "marketplace", "add", source, "--ref", ref]);
    return ensureAgents(false, print, JSON.parse(on.read(["codex", "plugin", "add", plugin, "--json"])).installedPath);
  } catch {
    print(`ERROR: no se pudo instalar en ${title}. Repite el instalador`);
    return false;
  }
}

export async function install(ref: string, { ask, print, addOrg, login, setup, on = system }: Steps): Promise<boolean> {
  if (!/^\w[\w./-]*$/.test(ref)) throw new UserError("--ref lleva el nombre de una rama");
  const present = (Object.keys(hosts) as Host[]).filter((h) => on.works([on.windows ? "where" : "which", hosts[h].command]));
  if (!present.length) throw new UserError("No encontré Claude Code ni Codex. Instala uno y repite");
  if (!on.works(["git", "ls-remote", "--exit-code", source, ref])) throw new UserError(`No pude leer la rama '${ref}' de ${source}. Revisa que git esté instalado y tu conexión`);

  const choose = async <T>(title: string, options: [string, T][], preset = 0): Promise<T> => {
    print(`\n${title}`);
    options.forEach(([label], i) => print(`  ${i + 1}. ${label}`));
    for (;;) {
      const answer = await ask(`Elige [${preset + 1}]: `);
      const picked = options[answer ? Number(answer) - 1 : preset];
      if (picked) return picked[1];
      print(`Escribe un número del 1 al ${options.length}`);
    }
  };
  const attempt = async (action: () => void | Promise<void>) => {
    try {
      await action();
      return true;
    } catch (error) {
      print(`ERROR: ${(error as Error).message.split("\n")[0]}`);
      return false;
    }
  };

  const only = (h: Host): [string, Host[]] => [present.length > 1 ? `Solo ${hosts[h].title}` : hosts[h].title, [h]];
  const chosen = await choose("¿Dónde lo instalo?", [...(present.length > 1 ? [["Claude Code y Codex", present] as [string, Host[]]] : []), ...present.map(only)]);

  const models: Record<string, string | undefined> = { ...readConfig().agent_models };
  for (const host of chosen) {
    const { alias } = environments[host];
    const current = models[host];
    const named = [...new Set([...(alias ?? []), ...(current ? [current] : [])])];
    const picked = await choose(`¿Qué modelo usan los agentes en ${hosts[host].title}?`, [
      [alias ? "El que trae cada agente: uno económico para recolectar y el de la conversación para el resto" : "El de la conversación", ""],
      ...named.map((m) => [m, m] as [string, string]),
      ...(alias ? [] : [["Otro", "?"] as [string, string]]),
    ], current ? named.indexOf(current) + 1 : 0);
    models[host] = (picked === "?" ? await ask("Nombre del modelo, como aparece en /model: ") : picked) || undefined;
  }

  let uses = await choose("¿Para qué lo usarás?", [["Bugs y ataques", "bugs,attacks"], ["Solo bugs", "bugs"], ["Solo ataques", "attacks"], ["Solo red: qué pasó en el borde", "network"]]);

  const join = async (): Promise<boolean> => {
    for (;;) {
      const { org, orgs } = readConfig();
      const names = Object.keys(orgs);
      const picked = await choose("¿Cuál es tu organización?", [...names.map((n) => [n, n] as [string, string]), ["Otra: tengo la URL de git o la carpeta", "?"], ["Todavía no tengo", ""]], Math.max(0, names.indexOf(org ?? "")));
      if (!picked) return false;
      const joined = await attempt(async () => {
        if (picked === "?") addOrg(await ask("URL o carpeta: "));
        else registerOrg(picked, orgs[picked]);
        loadOrg();
      });
      if (joined) return true;
    }
  };
  const org = (await join()) ? loadOrg() : undefined;
  if (org) {
    const teams = teamNames();
    if (teams.length) {
      const team = await choose("¿Cuál es tu equipo?", teams.map((t) => [t, t]), Math.max(0, teams.indexOf(readConfig().team ?? "")));
      writeConfig({ ...readConfig(), team });
    }
    const allowed = org.data_policy?.allowed_models;
    for (const host of chosen) {
      const model = models[host]?.toLowerCase();
      if (model && allowed && !allowed.some((m) => m.toLowerCase().includes(model))) print(`AVISO: la organización no permite '${model}'. Permitidos: ${allowed.join(", ")}. Sus consultas quedarán bloqueadas`);
    }
    if (org.modules.network && uses !== "network" && (await choose("¿Sumas la red, para ver qué se bloqueó en el borde?", [["No", false], ["Sí", true]]))) uses += ",network";
  }

  const diagrams = await choose("¿Cada diagnóstico crea un diagrama del problema?", [["Sí", true], ["No", false]], readConfig().diagrams === "manual" ? 1 : 0);
  print(`\nVoy a instalar ops desde '${ref}' en ${chosen.map((h) => hosts[h].title).join(" y ")}. Reemplaza la versión que tengas, incluida la 1.`);
  if (org) print("También instalo las herramientas de tu organización que falten, lo que acepta sus licencias, y abro el navegador si hay que iniciar sesión.");
  if (!(await choose("¿Continúo?", [["Sí", true], ["No", false]]))) throw new UserError("No instalé nada");

  const installed = chosen.filter((h) => installPlugin(h, ref, print, on));
  writeConfig({ ...readConfig(), agent_models: models, diagrams: diagrams ? "auto" : "manual" });
  if (diagrams) for (const host of installed) ensureDrawer(false, print, on, host === "codex");
  let configured = true;
  if (org) {
    print(`\n== organización ${org.org}`);
    if (uses.includes("network") && !readConfig().network?.[org.org]?.enabled) await attempt(login);
    configured = await attempt(() => setup(uses));
  }
  if (installed.length) print("\nFalta que hagas esto:");
  for (const host of installed) {
    const { title, next, prefix } = hosts[host];
    const pending = !org ? ` Crea tu organización con ${prefix}setup.` : readConfig().team ? "" : ` Crea tu equipo con ${prefix}team-new.`;
    print(`- ${title}: ${next}.${pending}`);
  }
  return configured && installed.length === chosen.length;
}
