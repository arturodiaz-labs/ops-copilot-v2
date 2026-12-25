import { join } from "node:path";
import { azureDevops, azureDevopsAccess } from "./code/azure-devops.ts";
import type { Code } from "./code/port.ts";
import { home, orgDir, readConfig, slug, UserError } from "./home.ts";
import { generic } from "./language/generic.ts";
import { javaSpring } from "./language/java-spring.ts";
import type { Language } from "./language/port.ts";
import type { Org } from "./manifest.ts";
import type { Access } from "./setup.ts";
import { cached } from "./telemetry/cache.ts";
import { dynatrace, dynatraceAccess } from "./telemetry/dynatrace.ts";
import type { Security, Telemetry } from "./telemetry/port.ts";
import { cloudflare } from "./network/cloudflare.ts";
import { budget } from "./network/budget.ts";
import type { Network } from "./network/port.ts";
import { recordedNetwork } from "./network/recorded.ts";
import { currentToken, variable } from "./secrets.ts";
import { recorded, recorder } from "./telemetry/recorded.ts";
import { cappedTelemetry, meteredCode, meteredNetwork, meteredTelemetry } from "./usage.ts";

export const telemetryModules: Record<string, (config: Record<string, string>, security: Security) => Telemetry> = { dynatrace };
export const codeModules: Record<string, (config: Record<string, string>) => Code> = { "azure-devops": azureDevops };
const absent: Telemetry = {
  language: "ninguno",
  supports: () => false,
  run: () => Promise.reject(new UserError("telemetría: no disponible en esta organización")),
  raw: () => Promise.reject(new UserError("No hay telemetría en este equipo: solo se puede consultar la red")),
  workloads: () => Promise.reject(new UserError("No hay telemetría en este equipo")),
};

export const edgeOnly = (org: Org) => !org.modules.telemetry || (readConfig().ready?.length === 1 && readConfig().ready![0] === "network");

export const access: Record<string, Access> = { dynatrace: dynatraceAccess, "azure-devops": azureDevopsAccess };
const languages: Record<string, Language> = { "java-spring": javaSpring };

export const caseDir = (name: string) => join(orgDir(), "cases", slug(name, "el caso"), "operations");

export function telemetry(org: Org, limit?: number): Telemetry {
  const { OPS_COPILOT_CASE: replay, OPS_COPILOT_RECORD: record } = process.env;
  if (replay) return recorded(caseDir(replay));
  if (edgeOnly(org)) return absent;
  const { name, config } = org.modules.telemetry!;
  const module = telemetryModules[name](config, (org.security ?? {}) as Security);
  const live = limit ? cappedTelemetry(module, limit) : module;
  return meteredTelemetry(record ? recorder(live, caseDir(record)) : cached(live, join(home, "cache", org.org)));
}

export function network(org: Org, { extra = false, fresh = false } = {}): Network | undefined {
  const { OPS_COPILOT_CASE: replay } = process.env;
  if (replay) return recordedNetwork(caseDir(replay));
  const module = org.modules.network;
  if (!module || !readConfig().network?.[org.org]?.enabled) return;
  const token = () => currentToken(org.org)?.token ?? (() => { throw new UserError(`No hay un token de red guardado. Ejecuta network login en tu terminal, o define ${variable}`); })();
  return meteredNetwork(cloudflare(module.config, { token, dir: join(home, "cache", `${org.org}-red`), spend: budget(module.config, extra, fresh) }));
}

export function code(org: Org): Code {
  if (!org.modules.code) throw new UserError("La organización no tiene módulo de código. Declara que no se pudo revisar el código");
  return meteredCode(codeModules[org.modules.code.name](org.modules.code.config));
}

export const language = (stack?: string): Language => languages[stack ?? ""] ?? generic;
