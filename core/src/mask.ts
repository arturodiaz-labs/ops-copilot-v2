import { createHash } from "node:crypto";
import type { Kind, Row } from "./telemetry/port.ts";

const tail = (digits: string) => `***${digits.replace(/\D/g, "").slice(-2)}`;

const secrets: [RegExp, string | ((...match: string[]) => string)][] = [
  [/\bcf[a-z]{1,3}_[\w-]{20,}/g, "[token]"],
  [/eyJ[\w-]+\.[\w-]+(\.[\w-]*)?/g, "[token]"],
  [/\b(bearer|basic)\s+[\w.+/=-]{8,}/gi, "$1 [token]"],
  [/((?:password|passwd|secret|token|api[-_]?key|contraseña|clave)["']?\s*[:=]\s*["']?)(?!\$\{|\[token\])[^\s"',;&}()]{4,}(?![\w.]*\()/gi, "$1[oculto]"],
];

const personal: typeof secrets = [
  [/((?:\botp|\bpin|c[oó]digo de verificaci[oó]n)\D{0,12}?)\d{4,8}\b/gi, "$1[otp]"],
  [/[\w.+-]+(@|%40)([\w-]+\.[\w.-]+)/g, "***$1$2"],
  [/(?<![\w.])\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}(?!\w)/g, tail],
  [/\+\d{1,3}[ -]?\d{3}[ -]?\d{3}[ -]?\d{3,4}(?!\w)/g, tail],
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?<!\w)\d{7,}(?!\w)/gi, (match) => (match.includes("-") ? match : tail(match))],
  [/(?<![\w/.])(?!10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}(?![\w.])/g, "$1.x"],
];

const apply = (rules: typeof secrets, text: string) => rules.reduce((out, [pattern, by]) => out.replace(pattern, by as string), text);

export const maskSecrets = (text: string) => apply(secrets, text);
export const mask = (text: string) => apply(personal, maskSecrets(text));

function deep(value: unknown): unknown {
  if (typeof value === "string") return mask(value);
  if (Array.isArray(value)) return value.map(deep);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(v)]));
  return value;
}

export function maskRows(rows: Row[], columns?: Record<string, Kind>): Row[] {
  return rows.map((row) => Object.fromEntries(Object.entries(row).map(([name, value]) => [name, columns?.[name] === "person" ? value && createHash("sha256").update(String(value)).digest("hex").slice(0, 12) : columns && columns[name] !== "text" ? value : deep(value)])));
}
