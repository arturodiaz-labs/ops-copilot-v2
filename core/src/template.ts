import { deref, moduleSchemas, type Schema } from "./schema.ts";

type Values = Record<string, unknown>;

function note(schema: Schema, required: boolean): string {
  const tags = [];
  if (required) tags.push("Obligatorio.");
  else if (schema["x-required-for"]) tags.push(`Obligatorio para ${schema["x-required-for"].map((u) => (u === "bugs" ? "bugs" : "ataques")).join(" y ")}.`);
  else if (schema["x-recommended"]) tags.push("Recomendado.");
  if (schema.enum) tags.push(`Opciones: ${schema.enum.join(", ")}.`);
  return [schema.description, ...tags].filter(Boolean).join(" ");
}

function render(schema: Schema, values: Values, indent: string, picks: Record<string, string>): string[] {
  return Object.entries(schema.properties ?? {}).flatMap(([key, raw]) => {
    const child = deref(raw);
    const isModule = Boolean(schema.properties?.telemetry && schema.properties.code) && key in moduleSchemas;
    if (isModule && !picks[key]) return [];
    const lines = [`${indent}# ${note(child, schema.required?.includes(key) ?? false)}`];
    const module = child["x-module"];
    if (module) {
      const config = moduleSchemas[module][picks[module]];
      return [...lines, `${indent}${key}:`, ...render(config, {}, `${indent}  `, picks)];
    }
    if (child.properties) {
      return [...lines, `${indent}${key}:`, ...render(child, isModule ? { name: picks[key] } : {}, `${indent}  `, picks)];
    }
    if (child.items?.properties) {
      const item = render(child.items, {}, `${indent}    `, picks);
      const first = item.findIndex((line) => !line.trimStart().startsWith("#"));
      item[first] = `${indent}  - ${item[first].trimStart()}`;
      return [...lines, `${indent}${key}:`, ...item.map((line, i) => (i < first ? line.replace("    #", "  #") : line))];
    }
    if (child["x-key"]) {
      const entry = child.additionalProperties as Schema;
      const body = entry.properties ? render(entry, {}, `${indent}    `, picks) : [];
      return [...lines, `${indent}${key}:`, `${indent}  ${child["x-key"]}:`, ...body];
    }
    if (child.type === "array") return [...lines, `${indent}${key}: []`];
    const needed = schema.required?.includes(key) || child["x-required-for"];
    const value = values[key] ?? (needed ? child.default : undefined);
    return [...lines, `${indent}${key}:${value === undefined ? "" : ` ${value}`}`];
  });
}

export function template(schema: Schema, values: Values, picks: Record<string, string> = {}): string {
  return `${render(schema, values, "", picks).join("\n")}\n`;
}
