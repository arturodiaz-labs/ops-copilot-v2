import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Meter, Use } from "./port.ts";

type Block = { type: string; text?: string };
type Line = {
  type?: string; timestamp?: string; isMeta?: boolean; isSidechain?: boolean; origin?: { kind?: string } | null; toolUseResult?: unknown;
  message?: { id?: string; model?: string; content?: string | Block[]; usage?: Record<string, any> };
};

function lines(file: string): Line[] {
  return readFileSync(file, "utf8").split("\n").flatMap((text) => {
    try {
      return text ? [JSON.parse(text) as Line] : [];
    } catch {
      return [];
    }
  });
}

const texts = ({ message }: Line) => (typeof message?.content === "string" ? message.content : (message?.content ?? []).filter((b) => b.type === "text").map((b) => b.text).join("\n"));

const asked = (l: Line) =>
  l.type === "user" && !l.isMeta && !l.isSidechain && l.toolUseResult === undefined && (l.origin?.kind ?? "human") === "human"
  && !(Array.isArray(l.message?.content) && l.message.content.some((b) => b.type === "tool_result"))
  && !/^(<task-notification>|This session is being continued)/.test(texts(l));

function uses(all: Line[], agent: string): Use[] {
  const seen = new Map<string, Use>();
  for (const { type, timestamp, message } of all) {
    const u = message?.usage;
    if (type !== "assistant" || !u || !message.id || !message.model || message.model === "<synthetic>") continue;
    const written = u.cache_creation ?? {};
    const hour = written.ephemeral_1h_input_tokens ?? 0;
    seen.set(message.id, {
      id: message.id, model: message.model, agent, at: Date.parse(timestamp!), input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, reasoning: u.output_tokens_details?.thinking_tokens ?? 0,
      cache_read: u.cache_read_input_tokens ?? 0, cache_write_1h: hour, cache_write_5m: written.ephemeral_5m_input_tokens ?? (u.cache_creation_input_tokens ?? 0) - hour,
    });
  }
  return [...seen.values()];
}

export const claudeCode: Meter = {
  name: "claude-code",
  session: (env) => env.CLAUDE_CODE_SESSION_ID,
  read(transcript, at) {
    if (!existsSync(transcript)) return;
    const main = lines(transcript);
    const turns = main.filter(asked).map((l) => Date.parse(l.timestamp!)).sort((a, b) => a - b);
    const from = turns.filter((t) => t <= at).at(-1);
    if (from === undefined) return;
    const next = turns.find((t) => t > at);
    const inside = (time: number) => time >= from && (next === undefined || time < next);
    const spent = uses(main, "principal").filter((u) => inside(u.at));
    const folder = join(transcript.replace(/\.jsonl$/, ""), "subagents");
    for (const file of existsSync(folder) ? readdirSync(folder).filter((f) => /^agent-.*\.jsonl$/.test(f)) : []) {
      const own = lines(join(folder, file));
      if (!own[0]?.timestamp || !inside(Date.parse(own[0].timestamp))) continue;
      const meta = join(folder, file.replace(/\.jsonl$/, ".meta.json"));
      const name = existsSync(meta) ? String(JSON.parse(readFileSync(meta, "utf8")).agentType) : "agente";
      spent.push(...uses(own, name.split(":").at(-1)!));
    }
    const answers = main.filter((l) => l.type === "assistant" && inside(Date.parse(l.timestamp!)) && texts(l));
    return { environment: "claude-code", from, to: Math.max(from, ...spent.map((u) => u.at)), open: next === undefined, uses: spent, last_text: answers.length ? texts(answers.at(-1)!) : "" };
  },
};
