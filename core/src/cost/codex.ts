import { append, entries } from "../usage-log.ts";
import type { Meter, Use } from "./port.ts";

type Request = {
  session_id?: string; turn_id?: string; model?: string; agent_id?: string; agent_type?: string;
  token_usage?: { input_tokens?: number; cached_input_tokens?: number; cache_write_input_tokens?: number; output_tokens?: number; reasoning_output_tokens?: number } | null;
};
type Entry = Use & { turn: string };

const log = (session: string) => `${session}.requests`;

export function requestHook({ session_id, turn_id, model, agent_id, agent_type, token_usage: t }: Request): string {
  if (!session_id || !model || !t) return "";
  const at = Date.now();
  const cached = t.cached_input_tokens ?? 0;
  const written = t.cache_write_input_tokens ?? 0;
  append(log(session_id), {
    id: `${turn_id}-${at}`, turn: turn_id, at, model, agent: agent_id ? (agent_type ?? "agente").replace(/^ops-/, "") : "principal",
    input: (t.input_tokens ?? 0) - cached - written, output: t.output_tokens ?? 0, reasoning: t.reasoning_output_tokens ?? 0, cache_read: cached, cache_write_5m: written, cache_write_1h: 0,
  });
  return "";
}

export const codex: Meter = {
  name: "codex",
  session: (env) => env.CODEX_SESSION_ID ?? env.CODEX_THREAD_ID,
  read(session, at) {
    const all = entries<Entry>(log(session));
    const main = all.filter((u) => u.agent === "principal");
    const starts = [...new Map(main.toReversed().map((u) => [u.turn, u.at])).values()].sort((a, b) => a - b);
    const from = starts.filter((t) => t <= at).at(-1);
    if (from === undefined) return;
    const next = starts.find((t) => t > at);
    const uses = all.filter((u) => u.at >= from && (next === undefined || u.at < next));
    return { environment: "codex", from, to: Math.max(...uses.map((u) => u.at)), open: next === undefined, uses };
  },
};
