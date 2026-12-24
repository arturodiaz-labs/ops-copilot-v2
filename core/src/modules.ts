import { join } from "node:path";
import { azureDevops, azureDevopsAccess } from "./code/azure-devops.ts";
import type { Code } from "./code/port.ts";
import { home, orgDir, slug, UserError } from "./home.ts";
import { generic } from "./language/generic.ts";
import { javaSpring } from "./language/java-spring.ts";
import type { Language } from "./language/port.ts";
import type { Org } from "./manifest.ts";
import type { Access } from "./setup.ts";
import { cached } from "./telemetry/cache.ts";
import { dynatrace, dynatraceAccess } from "./telemetry/dynatrace.ts";
import type { Security, Telemetry } from "./telemetry/port.ts";
import { recorded, recorder } from "./telemetry/recorded.ts";
import { meteredCode, meteredTelemetry } from "./usage.ts";

export const telemetryModules: Record<string, (config: Record<string, string>, security: Security) => Telemetry> = { dynatrace };
export const codeModules: Record<string, (config: Record<string, string>) => Code> = { "azure-devops": azureDevops };
export const access: Record<string, Access> = { dynatrace: dynatraceAccess, "azure-devops": azureDevopsAccess };
const languages: Record<string, Language> = { "java-spring": javaSpring };

export const caseDir = (name: string) => join(orgDir(), "cases", slug(name, "el caso"), "operations");

export function telemetry(org: Org): Telemetry {
  const { OPS_COPILOT_CASE: replay, OPS_COPILOT_RECORD: record } = process.env;
  if (replay) return recorded(caseDir(replay));
  const { name, config } = org.modules.telemetry;
  const live = telemetryModules[name](config, (org.security ?? {}) as Security);
  return meteredTelemetry(record ? recorder(live, caseDir(record)) : cached(live, join(home, "cache", org.org)));
}

export function code(org: Org): Code {
  if (!org.modules.code) throw new UserError("La organización no tiene módulo de código. Declara que no se pudo revisar el código");
  return meteredCode(codeModules[org.modules.code.name](org.modules.code.config));
}

export const language = (stack?: string): Language => languages[stack ?? ""] ?? generic;
