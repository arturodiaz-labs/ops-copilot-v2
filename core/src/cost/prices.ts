import { existsSync } from "node:fs";
import { join } from "node:path";
import { home, orgDir, UserError } from "../home.ts";
import { load } from "../manifest.ts";
import { check } from "../validate.ts";
import { prompt, type Use } from "./port.ts";

type Price = { model: string; provider: string; input: number; output: number; cache_read?: number; cache_write_5m?: number; cache_write_1h?: number; up_to_prompt_tokens?: number };
export type Prices = { version: string; currency: string; billing: "consumo" | "suscripcion"; models: Price[]; telemetry?: { per_gib: number } };

export const pricesFiles = () => [join(orgDir(), "prices.yaml"), join(home, "prices.yaml")];

export function loadPrices(): Prices | undefined {
  const file = pricesFiles().find((f) => existsSync(f));
  if (!file) return;
  const data = load(file);
  const errors = check("prices", data);
  if (errors.length) throw new UserError(`${file}:\n${errors.map((e) => `- ${e}`).join("\n")}`);
  return data as Prices;
}

const base = (model: string) => model.replace(/\[.*\]$/, "").replace(/-\d{8}$/, "");

export function charge(use: Use, prices: Prices | undefined): number | undefined {
  const row = prices?.models.filter((p) => p.model === base(use.model) && prompt(use) <= (p.up_to_prompt_tokens ?? Infinity)).sort((a, b) => (a.up_to_prompt_tokens ?? Infinity) - (b.up_to_prompt_tokens ?? Infinity))[0];
  if (!row) return;
  const parts: [number, number | undefined][] = [[use.input, row.input], [use.output, row.output], [use.cache_read, row.cache_read], [use.cache_write_5m, row.cache_write_5m], [use.cache_write_1h, row.cache_write_1h]];
  if (parts.some(([tokens, price]) => tokens > 0 && price === undefined)) return;
  return parts.reduce((sum, [tokens, price]) => sum + (tokens * (price ?? 0)) / 1e6, 0);
}
