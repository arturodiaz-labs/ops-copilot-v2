import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { parseArgs } from "node:util";
import { csv, local, readWindow, shift } from "../ask.ts";
import { evidenceDir } from "../evidence.ts";
import { home, readConfig, UserError, writeConfig } from "../home.ts";
import { loadOrg, type Org } from "../manifest.ts";
import { network } from "../modules.ts";
import { currentToken, saveToken, variable, vault } from "../secrets.ts";
import { cloudflare } from "./cloudflare.ts";
import { candidates, flag, forget, getLearned, learn, learned, propose } from "./learn.ts";
import { NetworkError, networkOperations, type Exploration, type Gap, type Network, type NetworkOperation, type NetworkParam, type NetworkQuery } from "./port.ts";

export const tokenUrl = `https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=${encodeURIComponent(JSON.stringify([{ key: "account_analytics", type: "read" }]))}&accountId=${encodeURIComponent("*")}&zoneId=all&name=ops-copilot`;

const params: NetworkParam[] = ["host", "route", "ip", "client", "action", "ray", "by"];
export const gapLines = (gaps: Gap[]) => gaps.map((g) => `${g.what}: ${g.why}. ${g.detail}${g.alternative ? `. Se usó ${g.alternative}` : ""}`);
const stateFile = (org: string) => join(home, "network", `${org}.json`);
type State = Record<string, { ok: boolean; at: string; detail?: string }>;
export const readState = (org: string): State => (existsSync(stateFile(org)) ? JSON.parse(readFileSync(stateFile(org), "utf8")) : {});

function configured(): Org & { modules: { network: NonNullable<Org["modules"]["network"]> } } {
  const org = loadOrg();
  if (!org.modules.network) throw new UserError("La organización no tiene módulo de red. Agrega modules.network en org.yaml con sus zonas, o sigue sin él");
  return org as ReturnType<typeof configured>;
}

const setNetwork = (org: string, value: { enabled: boolean; expires?: string }) => {
  const config = readConfig();
  writeConfig({ ...config, network: { ...config.network, [org]: value } });
};

export function expiry(org: string, now = Date.now()): string | undefined {
  const date = readConfig().network?.[org]?.expires;
  if (!date) return;
  const days = Math.ceil((Date.parse(date) - now) / 86_400_000);
  if (days < 0) return `el token de red venció el ${date}: renuévalo con network login`;
  if (days <= 14) return `el token de red vence el ${date}: renuévalo con network login`;
}

const probe = (org: ReturnType<typeof configured>, token: string): Network => cloudflare(org.modules.network.config, { token: () => token, dir: join(home, "cache", `${org.org}-red`) });

async function hidden(question: string): Promise<string> {
  if (!process.stdin.isTTY) throw new UserError("El token se escribe en tu terminal, nunca en el chat. Abre una terminal, ejecuta tú este mismo comando y pega el token ahí");
  process.stdout.write(question);
  const ask = createInterface({ input: process.stdin, output: new Writable({ write: (_chunk, _encoding, done) => done() }), terminal: true, historySize: 0 });
  try {
    return (await ask.question("")).trim();
  } finally {
    ask.close();
    process.stdout.write("\n");
  }
}

async function visible(question: string): Promise<string> {
  const ask = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  try {
    return (await ask.question(question)).trim();
  } finally {
    ask.close();
  }
}

export const guide = `Crea un token de solo lectura en Cloudflare:
1. Tipo: token personalizado.
2. Permiso: Account > Account Analytics > Read. No hace falta ningún permiso de edición.
3. Zonas: el enlace propone todas. Cámbialo a solo las zonas que vas a consultar.
4. Vencimiento: ponle fecha. Si puedes, limita también las IP desde donde se usa.
5. Copia el token: solo se muestra una vez.`;

function browse(url: string): void {
  const [command, ...args] = process.platform === "darwin" ? ["open", url] : process.platform === "win32" ? ["rundll32", "url.dll,FileProtocolHandler", url] : ["xdg-open", url];
  try {
    execFileSync(command, args, { stdio: "ignore", timeout: 10_000 });
  } catch {}
}

async function login(print: (text: string) => void): Promise<void> {
  const org = configured();
  if (!process.stdin.isTTY) await hidden("");
  if (process.env[variable]) throw new UserError(`La variable ${variable} está definida y tiene prioridad. Quítala para usar el llavero`);
  const store = vault();
  if (!store) throw new UserError(`Este sistema no tiene un llavero compatible. Define la variable ${variable} y ejecuta network on. No se guarda en texto plano`);
  if (store.get(org.org)) {
    const choice = await visible("Ya hay un token guardado. ¿Qué hago? [probar / reemplazar / eliminar]: ");
    if (/^p/i.test(choice)) return void (await status(print));
    if (/^e/i.test(choice)) return logout(print);
    if (!/^r/i.test(choice)) throw new UserError("No cambié nada");
  }
  print(guide);
  print(`\nSe abre el navegador. Si no abre, usa este enlace:\n${tokenUrl}\n`);
  browse(tokenUrl);
  const token = await hidden("Pega el token y presiona Enter (no se ve al escribir): ");
  if (!token) throw new UserError("No escribiste ningún token. No cambié nada");
  const zones = await probe(org, token).verify();
  for (const z of zones) print(`${z.ok ? "OK" : "FALLA"} ${z.zone}: ${z.detail}`);
  if (!zones.some((z) => z.ok)) throw new UserError("El token no se guardó, porque no respondió ninguna zona. Corrígelo y repite el comando, o sigue sin el módulo de red");
  const expires = await visible("Fecha de vencimiento del token, como AAAA-MM-DD. Enter si no tiene: ");
  if (expires && Number.isNaN(Date.parse(expires))) print("Fecha no válida: no la guardé, y no podré avisarte antes de que venza");
  print(`Token guardado en: ${saveToken(org.org, token, store)}`);
  setNetwork(org.org, { enabled: true, expires: expires && !Number.isNaN(Date.parse(expires)) ? expires : undefined });
  print("Módulo de red activado en este equipo. Ejecuta network check para comprobar cada consulta");
}

function logout(print: (text: string) => void): void {
  const { org } = configured();
  const removed = vault()?.remove(org) ?? false;
  setNetwork(org, { enabled: false });
  print(`${removed ? "Token eliminado del llavero" : "No había un token en el llavero"}. Módulo de red apagado. Recuerda revocarlo en Cloudflare: https://dash.cloudflare.com/profile/api-tokens`);
}

export async function status(print: (text: string) => void): Promise<boolean> {
  const org = configured();
  const found = currentToken(org.org);
  const enabled = readConfig().network?.[org.org]?.enabled ?? false;
  print(`== red: ${org.modules.network.name}, ${enabled ? "activado" : "apagado"} en este equipo`);
  if (!found) {
    print(`FALTA el token. En tu terminal ejecuta: node "${process.argv[1]}" network login`);
    return false;
  }
  const warning = expiry(org.org);
  if (warning) print(`AVISO: ${warning}`);
  const source = probe(org, found.token);
  const zones = await source.verify();
  for (const z of zones) print(`${z.ok ? "OK" : "FALLA"} ${z.zone}: ${z.detail}`);
  const { rows, gaps } = await source.capabilities();
  if (rows.length) print(csv(rows, ["zone", "dataset", "enabled", "days", "hours", "page"]));
  for (const r of rows.filter((r) => !r.enabled)) print(`LIMITADO en ${r.zone}: sin ${r.dataset}. Los eventos de seguridad se verán como una muestra, sin su volumen`);
  for (const g of gapLines(gaps)) print(`AVISO ${g}`);
  return enabled && zones.some((z) => z.ok);
}

async function check(print: (text: string) => void): Promise<void> {
  const org = configured();
  const found = currentToken(org.org);
  if (!found) throw new UserError("No hay token. Ejecuta network login en tu terminal");
  const to = new Date(Math.floor(Date.now() / 300_000) * 300_000 - 900_000);
  const window = { from: new Date(to.getTime() - 900_000).toISOString(), to: to.toISOString() };
  const state: State = {};
  const lines: string[] = [];
  for (const [i, zone] of org.modules.network.config.zones.entries()) {
    const source = cloudflare({ zones: [{ ...zone, name: `zona-${i + 1}` }] }, { token: () => found.token, dir: join(home, "cache", `${org.org}-red-comprobar`) });
    for (const operation of Object.keys(networkOperations) as NetworkOperation[]) {
      for (const extra of operation === "top" ? ["ip", "asn", "country", "host", "route", "client"].map((by) => ({ by })) : operation === "ray" ? [{ ray: "0000000000000000" }] : [{}]) {
        const { rows, gaps } = await source.run(operation, { ...window, base: shift(window, 1), ...extra });
        const name = "by" in extra ? `${operation} por ${extra.by}` : operation;
        const failed = gaps.filter((g) => g.what === `${operation} en zona-${i + 1}` && !g.alternative && g.why !== "muestreo");
        const detail = gaps.map((g) => `${g.why}: ${g.detail}`).join("; ");
        lines.push(`${failed.length ? "FALLA" : "OK"} zona-${i + 1} ${name}: ${rows.length} filas${detail ? `. ${detail}` : ""}`);
        state[name] = { ok: !failed.length && (state[name]?.ok ?? true), at: new Date().toISOString().slice(0, 10), detail: failed[0]?.detail };
      }
    }
  }
  mkdirSync(join(home, "network"), { recursive: true, mode: 0o700 });
  writeFileSync(stateFile(org.org), JSON.stringify(state, null, 1), { mode: 0o600 });
  print("Reporte para compartir. No trae el token, IP, dominios ni nombres de zona.");
  for (const line of lines) print(line);
}

function help(org: Org): string {
  const state = readState(org.org);
  const mark = (name: string) => {
    const own = Object.entries(state).filter(([key]) => key === name || key.startsWith(`${name} por `));
    if (!own.length) return "sin validar";
    return own.every(([, s]) => s.ok) ? `validada el ${own[0][1].at}` : `con fallas el ${own[0][1].at}`;
  };
  return [
    "Todas llevan --from y --to en ISO-8601 con zona horaria. --days elige la línea base: 1 o 7 días antes. --zone limita a una zona.",
    ...Object.entries(networkOperations).map(([name, o]) => `${name} ${[...("needs" in o ? o.needs.map((p) => `--${p}`) : []), ...("accepts" in o ? o.accepts.map((p) => `[--${p}]`) : [])].join(" ")}: ${o.about} Cómo leerla: ${o.read} Límite: ${o.limits} Estado: ${mark(name)}.`),
  ].join("\n");
}

export async function askNetwork(args: string[], print: (text: string) => void): Promise<void> {
  const option = { type: "string" } as const;
  const { values, positionals: [verb = "status", subject] } = parseArgs({ args, allowPositionals: true, options: { from: option, to: option, host: option, route: option, ip: option, client: option, action: option, ray: option, by: option, days: { type: "string", default: "1" }, services: option, zone: option, extra: { type: "boolean", default: false }, text: option, name: option, purpose: option, dataset: option, select: option, where: { type: "string", multiple: true, default: [] }, limit: { type: "string", default: "50" }, evidence: option, query: option, interpretation: option, limits: option } });
  switch (verb) {
    case "status": return void (process.exitCode = (await status(print)) ? 0 : 1);
    case "login": return login(print);
    case "logout": return logout(print);
    case "check": return check(print);
    case "list": return print(help(loadOrg()));
    case "candidates": return print(candidates(subject));
    case "learn": return print(learn(subject, values.query, values.interpretation, values.limits));
    case "forget": return print(forget(subject));
    case "learned": {
      const all = learned();
      return print(all.length ? all.map((q) => `${q.id}: ${q.purpose} Cómo leerla: ${q.interpretation} Límite: ${q.limits}${q.filters?.length ? ` Filtros: ${q.filters.join(", ")}.` : ""}${q.review ? ` NECESITA REVISIÓN: ${q.review}` : ""}`).join("\n") : "No hay consultas aprendidas");
    }
    case "on": {
      const { org } = configured();
      if (!currentToken(org)) throw new UserError("Falta el token. Ejecuta network login en tu terminal");
      setNetwork(org, { ...readConfig().network?.[org], enabled: true });
      return print("Módulo de red activado en este equipo");
    }
    case "off": {
      const { org } = configured();
      setNetwork(org, { ...readConfig().network?.[org], enabled: false });
      return print("Módulo de red apagado. El token sigue en el llavero: bórralo con network logout y revócalo en Cloudflare si ya no lo usas");
    }
  }
  const spec = (networkOperations as Record<string, { needs?: NetworkParam[]; accepts?: NetworkParam[]; compares?: boolean; columns: Record<string, unknown> }>)[verb];
  const free = ["schema", "explore", "use"].includes(verb);
  if (!spec && !free) throw new UserError(`No existe '${verb}'. Usa network list, learned, schema, explore, status, login, check, on, off o logout`);
  const org = loadOrg();
  const source = network(org, { extra: values.extra });
  if (!source) throw new UserError("El módulo de red está apagado en este equipo. Declara que el borde no se consultó: eso no significa que no hubo ataque");
  if (verb === "schema") {
    if (!values.text) throw new UserError("Indica --text con una palabra del dato que buscas");
    return print(await source.schema(values.text));
  }
  const pairs = (list: string[], what: string) => Object.fromEntries(list.filter(Boolean).map((item) => {
    const [, name, value] = /^\s*(\w+)=(.+)$/.exec(item) ?? [];
    if (!name) throw new UserError(`${what} va como nombre=valor`);
    return [name, value.trim()];
  }));
  if (free) {
    const known = verb === "use" ? getLearned(subject) : undefined;
    if (!known && !(values.name && values.purpose && values.dataset && values.select && values.evidence)) throw new UserError("explore lleva --evidence <id> --name <nombre> --purpose <qué falta saber y por qué> --dataset <dato> --select nombre=campo,... [--where campo=valor] --from --to");
    const window = readWindow(values.from, values.to);
    const plan: Exploration = { purpose: known?.purpose ?? values.purpose!, dataset: known?.dataset ?? values.dataset!, select: known?.select ?? pairs(values.select!.split(","), "--select"), where: pairs(values.where, "--where"), limit: Math.max(1, Math.min(100, Number(values.limit) || 50)), zone: values.zone };
    if (!known) evidenceDir(values.evidence!);
    try {
      const { rows, gaps } = await source.explore(plan, window, known ? "consulta" : "exploración");
      if (!known) propose(values.evidence!, values.name!, plan, rows.length, rows.length ? undefined : (gaps[0]?.detail ?? "no devolvió filas"));
      print(`${known ? `consulta aprendida ${known.id}. Cómo leerla: ${known.interpretation}` : "CONSULTA EXPLORATORIA, sin validar: dilo en el diagnóstico"}\n${csv(rows, ["zone", ...Object.keys(plan.select)])}${gaps.length ? `\nno medido o con límites:\n${gapLines(gaps).join("\n")}` : ""}`);
    } catch (error) {
      if (!(error instanceof NetworkError)) throw error;
      if (known && error.why === "cambio de esquema") flag(known.id, error.message);
      if (!known && error.why !== "presupuesto") propose(values.evidence!, values.name!, plan, 0, error.message);
      throw error;
    }
    return;
  }
  const missing = spec.needs?.filter((p) => !values[p]);
  if (missing?.length) throw new UserError(`Falta ${missing.map((p) => `--${p}`).join(", ")}`);
  const extra = params.filter((p) => values[p] && !spec.needs?.includes(p) && !spec.accepts?.includes(p));
  if (extra.length) throw new UserError(`${verb} no usa ${extra.map((p) => `--${p}`).join(", ")}`);
  if (!/^[1-9]\d?$/.test(values.days)) throw new UserError("--days debe ser un número de días");
  const window = readWindow(values.from, values.to, org.budgets.max_window);
  const query: NetworkQuery = { ...window, ...Object.fromEntries(params.map((p) => [p, values[p]]).filter(([, v]) => v)), base: spec.compares ? shift(window, Number(values.days)) : undefined, services: values.services?.split(","), zone: values.zone };
  const { rows, gaps, cached } = await source.run(verb as NetworkOperation, query);
  const zone = org.timezone as string;
  const shown = rows.map((r) => ({ ...r, ...(r.time ? { time: local(String(r.time), zone) } : {}) }));
  print(`ventana: ${local(window.from, zone)} a ${local(window.to, zone)} | filas: ${shown.length}${cached ? " | de caché" : ""}`);
  print(csv(shown, Object.keys(spec.columns)));
  if (gaps.length) print(`no medido o con límites:\n${gapLines(gaps).join("\n")}`);
}
