import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import environmentsFile from "./environments.json" with { type: "json" };
import contracts from "./schemas/agents.json" with { type: "json" };
import { UserError } from "./home.ts";

export const agentContracts: Record<string, string[]> = contracts.agents;
export const commonLabels = contracts.common;
export const economicAgents = contracts.economico;
export const environments: Record<string, { economico?: string; alias?: string[] }> = environmentsFile;

const plain = (text: string) => text.replace(/\*\*/g, "").replace(/^\s*[-#>]+\s*/, "").trim();

const unprefixed = (agent: string) => agent.replace(/^ops-/, "");

export function readReport(text: string, labels: string[]): Record<string, string> {
  const found: Record<string, string> = {};
  let current = "";
  for (const line of text.split("\n")) {
    const clean = plain(line);
    const label = labels.find((l) => new RegExp(`(^|\\| )${l.replace(/[/()]/g, "\\$&")}( \\([^)]*\\))?:`).test(clean));
    if (label) {
      current = label;
      found[label] = clean.slice(clean.indexOf(":", clean.indexOf(label)) + 1).trim();
    } else if (current && clean && !clean.startsWith("```")) found[current] = `${found[current]} ${clean}`.trim();
  }
  return found;
}

export function checkReport(agent: string, text: string): string[] {
  const own = agentContracts[unprefixed(agent)];
  if (!own) throw new UserError(`No hay un contrato para '${agent}'. Agentes: ${Object.keys(agentContracts).join(", ")}`);
  const labels = [...own, ...commonLabels];
  const report = readReport(text, labels);
  const errors = labels.filter((l) => !report[l]).map((l) => `Falta la línea "${l}: ..."`);
  const { Revisión: reviewed, Confianza: confidence, Faltó: missing } = report;
  if (reviewed && !/^(completa|parcial|no disponible)/i.test(reviewed)) errors.push('Revisión: usa completa, parcial o no disponible');
  if (confidence && !/^(alta|media|baja)/i.test(confidence)) errors.push("Confianza: usa alta, media o baja");
  if (/^(media|baja)[.\s]*$/i.test(confidence ?? "")) errors.push("Confianza: si no es alta, agrega el motivo después de un guion");
  if (/^(parcial|no disponible)/i.test(reviewed ?? "") && /^nada\b/i.test(missing ?? "")) errors.push("Faltó: la revisión no fue completa, di qué faltó y por qué");
  return errors;
}

type Event = { agent_id?: string; agent_type?: string; hook_event_name?: string; last_assistant_message?: string; agent_transcript_path?: string; tool_input?: { message?: string } };

export function agentHook(event: Event): string {
  const agent = unprefixed(event.agent_type?.split(":").at(-1) ?? "");
  const handed = event.tool_input?.message;
  const text = handed ?? event.last_assistant_message ?? "";
  if (!agentContracts[agent] || !event.agent_id || !text) return "";
  const transcript = event.agent_transcript_path;
  if (!handed && transcript && existsSync(transcript) && readFileSync(transcript, "utf8").includes('"SubagentHandback"')) return "";
  const retried = join(tmpdir(), `ops-agente-${event.agent_id.replace(/\W/g, "")}`);
  const errors = checkReport(agent, text);
  if (!errors.length || existsSync(retried)) return "";
  writeFileSync(retried, "", { mode: 0o600 });
  const reason = `Tu respuesta no cumple el formato. Entrégala completa otra vez, sin repetir consultas:\n${errors.map((e) => `- ${e}`).join("\n")}`;
  return JSON.stringify(handed ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } } : { decision: "block", reason });
}
