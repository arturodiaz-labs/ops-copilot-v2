import { readFileSync } from "node:fs";

const file = new URL(import.meta.url.endsWith("/bin/cli.mjs") ? "../skills/flow-diagnosis/references/attack-patterns.md" : "../../plugins/ops/skills/flow-diagnosis/references/attack-patterns.md", import.meta.url);
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function patterns(names: string[]): string {
  const sections = readFileSync(file, "utf8").split(/^## /m).slice(1);
  const index = sections.find((s) => s.startsWith("Índice por señal"))!;
  const wanted = names.join(" ").split(",").map((n) => fold(n.trim())).filter(Boolean);
  if (!wanted.length) return `## ${index.trimEnd()}\n\nFicha de cada uno: patterns "<patrón>, <patrón>"`;
  const found = sections.filter((s) => s !== index).flatMap((section) => {
    const lines = section.split("\n");
    const header = lines.findIndex((l) => l.startsWith("|"));
    const rows = lines.slice(header + 2).filter((l) => l.startsWith("|") && wanted.some((w) => fold(l.split("|")[1]).includes(w)));
    return header < 0 || !rows.length ? [] : [[`## ${lines[0]}`, ...lines.slice(header, header + 2), ...rows].join("\n")];
  });
  const chains = sections.find((s) => s.startsWith("Cadenas"))?.split("\n").filter((l) => wanted.some((w) => fold(l).includes(w))) ?? [];
  if (!found.length) return `Ningún patrón tiene ese nombre. Elige del índice.\n\n${patterns([])}`;
  return [...found, ...(chains.length ? [`## Cadenas\n${chains.join("\n")}`] : [])].join("\n\n");
}
