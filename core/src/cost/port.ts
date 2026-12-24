export type Tokens = { input: number; output: number; reasoning: number; cache_read: number; cache_write_5m: number; cache_write_1h: number };
export type Use = Tokens & { id: string; model: string; agent: string; at: number };
export type Reading = { environment: string; from: number; to: number; open: boolean; uses: Use[]; last_text: string };
export type Meter = { name: string; session(env: NodeJS.ProcessEnv): string | undefined; read(transcript: string, at: number): Reading | undefined };

export const none: Tokens = { input: 0, output: 0, reasoning: 0, cache_read: 0, cache_write_5m: 0, cache_write_1h: 0 };
export const prompt = (t: Tokens) => t.input + t.cache_read + t.cache_write_5m + t.cache_write_1h;
export const add = (all: Tokens, t: Tokens): Tokens => Object.fromEntries(Object.keys(none).map((k) => [k, all[k as keyof Tokens] + t[k as keyof Tokens]])) as Tokens;
