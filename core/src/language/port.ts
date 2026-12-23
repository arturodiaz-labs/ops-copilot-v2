export type Frame = { symbol: string; path: string; line: number };
export type Failures = { type: string; pattern: RegExp; discard_if: string }[];
export type Language = {
  name: string;
  confidence: "alta" | "baja";
  frames(text: string): Frame[];
  config: RegExp;
  injection: Record<string, string>;
  failures: Failures;
};
