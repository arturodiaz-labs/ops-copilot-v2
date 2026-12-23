import { UserError } from "./home.ts";
import { maskSecrets } from "./mask.ts";

type Role = "origen" | "afectado" | "sano" | "atacante";
type Node = { id: string; name: string; kind: string; detail?: string; role?: Role };
type Edge = { from: string; to: string; label?: string; probable?: boolean };
export type Spec = { type: "falla" | "ataque"; title: string; window: string; cause: string; confidence: string; origin: string; nodes: Node[]; edges: Edge[] };

const [width, height, gap, rowGap, left, top] = [184, 104, 160, 48, 40, 40];
const ink = "#2d3142";
const muted = "#4f5d75";
const accent = "#bf4520";
const paper = "#f5f5f5";
const looks: Record<Role, { fill: string; stroke: string; text: string; label: string }> = {
  origen: { fill: "rgba(191,69,32,0.08)", stroke: accent, text: accent, label: "Origen" },
  atacante: { fill: "rgba(45,49,66,0.10)", stroke: ink, text: ink, label: "Atacante" },
  afectado: { fill: "#ffffff", stroke: ink, text: ink, label: "Afectado" },
  sano: { fill: "rgba(45,49,66,0.03)", stroke: "rgba(45,49,66,0.30)", text: muted, label: "Sin falla" },
};
const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function wrap(text: string, size: number, max: number): string[] {
  const lines = text.split(/(?<=[\s\-_/])|(?<=\.)(?=[a-z])|(?<=[a-z])(?=[A-Z])/).flatMap((part) => part.match(new RegExp(`.{1,${size}}`, "g")) ?? []).reduce<string[]>((all, part) => {
    if (all.length && (all.at(-1)! + part).trimEnd().length <= size) all[all.length - 1] += part;
    else all.push(part);
    return all;
  }, []).map((l) => l.trim()).filter(Boolean);
  if (lines.length <= max) return lines;
  return [...lines.slice(0, max - 1), `${lines[max - 1].slice(0, size - 1).trimEnd()}…`];
}

export function readSpec(text: string): Spec {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const field = (name: string) => lines.find((l) => l.startsWith(`${name}:`))?.slice(name.length + 1).trim().replace(/^"(.*)"$/, "$1") || (() => { throw new UserError(`Falta ${name}`); })();
  const rows = lines.filter((l) => l.includes("|")).map((l) => l.replace(/^- /, "").split("|").map((c) => c.trim()));
  const link = /^(\S+) (->|\.\.>) (\S+)$/;
  const nodes = rows.filter(([first]) => !link.test(first)).map(([id, name, kind, detail, role]) => ({ id, name, kind, detail, role: (role || "afectado") as Role }));
  const edges = [...rows, ...lines.filter((l) => !l.includes("|")).map((l) => [l.replace(/^- /, "")])].flatMap(([first, label]) => {
    const found = link.exec(first);
    return found ? [{ from: found[1], to: found[3], label, probable: found[2] === "..>" }] : [];
  });
  const type = field("type");
  if (type !== "falla" && type !== "ataque") throw new UserError("type es falla o ataque");
  const fields = { type, title: field("title"), window: field("window"), cause: field("cause"), confidence: field("confidence") } as const;
  if (!nodes.length && !edges.length) return { ...fields, origin: field("origin"), nodes, edges };
  if (nodes.length < 2 || nodes.length > 9) throw new UserError("Van de 2 a 9 nodos: id | nombre | clase | detalle | rol");
  if (!edges.length || edges.length > 12) throw new UserError("Van de 1 a 12 flechas: a -> b | etiqueta");
  const ids = new Set(nodes.map((n) => n.id));
  if (ids.size !== nodes.length) throw new UserError("Hay ids de nodo repetidos");
  for (const n of nodes) if (!n.id || !n.name || !n.kind || !looks[n.role]) throw new UserError(`Nodo incompleto o con un rol desconocido: ${Object.values(n).join(" | ")}. Roles: ${Object.keys(looks).join(", ")}`);
  for (const e of edges) if (!ids.has(e.from) || !ids.has(e.to) || e.from === e.to) throw new UserError(`La flecha ${e.from} a ${e.to} no une dos nodos`);
  if (nodes.some((n) => n.role === "origen" && /^atacante$/i.test(n.kind))) throw new UserError("El atacante lleva el rol atacante. El rol origen es para el servicio o la ruta atacada");
  if (nodes.filter((n) => n.role === "origen").length !== 1) throw new UserError("Marca un solo nodo con el rol origen");
  return { ...fields, origin: nodes.find((n) => n.role === "origen")!.name, nodes, edges };
}

function columns({ nodes, edges }: Spec): Map<string, number> {
  const column = new Map(nodes.map((n) => [n.id, 0]));
  const visiting = new Set<string>();
  const walk = (id: string, depth: number) => {
    if (visiting.has(id) || (depth && depth <= column.get(id)!)) return;
    column.set(id, Math.max(depth, column.get(id)!));
    visiting.add(id);
    for (const e of edges) if (e.from === id) walk(e.to, depth + 1);
    visiting.delete(id);
  };
  const roots = nodes.filter((n) => !edges.some((e) => e.to === n.id));
  for (const n of roots.length ? roots : [nodes[0]]) walk(n.id, 0);
  return column;
}

export function draw(spec: Spec): string {
  const column = columns(spec);
  const count = Math.max(...column.values()) + 1;
  const stacks = Array.from({ length: count }, (_, c) => spec.nodes.filter((n) => column.get(n.id) === c));
  const tallest = Math.max(...stacks.map((s) => s.length));
  const area = tallest * height + (tallest - 1) * rowGap;
  const place = new Map(stacks.flatMap((stack, c) => stack.map((n, i) => [n.id, { x: left + c * (width + gap), y: top + (area - stack.length * height - (stack.length - 1) * rowGap) / 2 + i * (height + rowGap) }] as const)));
  const near = (e: Edge) => column.get(e.to)! - column.get(e.from)! === 1;
  const port = (list: Edge[], e: Edge, side: "from" | "to") => {
    const other = side === "from" ? "to" : "from";
    const sorted = [...list].sort((a, b) => place.get(a[other])!.y - place.get(b[other])!.y);
    return place.get(e[side])!.y + (height * (sorted.indexOf(e) + 1)) / (sorted.length + 1);
  };
  const out = (id: string) => spec.edges.filter((e) => e.from === id && near(e));
  const into = (id: string) => spec.edges.filter((e) => e.to === id && near(e));
  const far = spec.edges.filter((e) => !near(e));
  const [paths, labels]: string[][] = [[], []];

  for (const e of spec.edges) {
    const [a, b] = [place.get(e.from)!, place.get(e.to)!];
    const focal = [e.from, e.to].some((id) => spec.nodes.find((n) => n.id === id)!.role === "origen");
    const color = focal ? accent : muted;
    let path: string;
    let at: { x: number; y: number };
    if (near(e)) {
      const [x1, x2] = [a.x + width, b.x];
      let [y1, y2] = [port(out(e.from), e, "from"), port(into(e.to), e, "to")];
      if (Math.abs(y1 - y2) < 20 && (out(e.from).length === 1 || into(e.to).length === 1)) out(e.from).length === 1 ? (y1 = y2) : (y2 = y1);
      const fans = out(e.from).length > 1;
      const siblings = fans ? out(e.from) : into(e.to);
      const mid = fans ? x1 + 16 + siblings.indexOf(e) * 6 : x2 - 24 - siblings.indexOf(e) * 6;
      const turn = y2 > y1 ? 8 : -8;
      path = y1 === y2 ? `M ${x1},${y1} H ${x2}` : `M ${x1},${y1} H ${mid - 8} Q ${mid},${y1} ${mid},${y1 + turn} V ${y2 - turn} Q ${mid},${y2} ${mid + 8},${y2} H ${x2}`;
      at = y1 === y2 ? { x: (x1 + x2) / 2 - 4, y: y1 } : fans ? { x: (mid + x2) / 2, y: y2 } : { x: (x1 + mid) / 2, y: y1 };
    } else {
      const lane = top + area + 40 + far.indexOf(e) * 36;
      const [x1, x2] = [a.x + width / 2 + 12 + far.indexOf(e) * 8, b.x + width / 2 - 12 - far.indexOf(e) * 8];
      const turn = x2 > x1 ? 8 : -8;
      path = `M ${x1},${a.y + height} V ${lane - 8} Q ${x1},${lane} ${x1 + turn},${lane} H ${x2 - turn} Q ${x2},${lane} ${x2},${lane - 8} V ${b.y + height}`;
      at = { x: (x1 + x2) / 2, y: lane };
    }
    paths.push(`<path d="${path}" fill="none" stroke="${color}" stroke-width="${focal ? 1.4 : 1.2}"${e.probable ? ' stroke-dasharray="4,3"' : ""} marker-end="url(#${focal ? "arrow-accent" : "arrow"})"/>`);
    if (!e.label) continue;
    const lines = wrap(e.label, 21, 2);
    const wide = Math.max(...lines.map((l) => l.length)) * 5.4 + 8;
    const base = at.y - 6 - (lines.length - 1) * 11;
    labels.push(`<rect x="${at.x - wide / 2}" y="${base - 9}" width="${wide}" height="${lines.length * 11 + 1}" rx="2" fill="${paper}"/>${lines.map((l, n) => `<text x="${at.x}" y="${base + n * 11}" fill="${color}" font-size="8.5" font-family="var(--font-mono)" text-anchor="middle">${escape(l)}</text>`).join("")}`);
  }

  const boxes = spec.nodes.map((n) => {
    const { x, y } = place.get(n.id)!;
    const look = looks[n.role ?? "afectado"];
    const [name, detail] = [wrap(n.name, 24, 2), n.detail ? wrap(n.detail, 30, 2) : []];
    const [kind] = wrap(n.kind.toUpperCase(), 26, 1);
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="${paper}"/><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="${look.fill}" stroke="${look.stroke}" stroke-width="1"/>
<text x="${x + 12}" y="${y + 18}" fill="${look.text}" font-size="7.5" font-family="var(--font-mono)" letter-spacing="0.08em">${escape(kind)}</text>
${name.map((l, i) => `<text x="${x + 12}" y="${y + 38 + i * 15}" fill="${ink}" font-size="12" font-weight="600" font-family="var(--font-sans)">${escape(l)}</text>`).join("")}
${detail.map((l, i) => `<text x="${x + 12}" y="${y + height - 12 - (detail.length - 1 - i) * 12}" fill="${muted}" font-size="8.5" font-family="var(--font-mono)">${escape(l)}</text>`).join("")}`;
  });

  const wideEnough = Math.max(720, left * 2 + count * width + (count - 1) * gap);
  const line = top + area + 32 + (far.length ? far.length * 36 + 12 : 0);
  const used = (Object.keys(looks) as Role[]).filter((r) => spec.nodes.some((n) => (n.role ?? "afectado") === r));
  const legend = used.map((r, i) => `<rect x="${left + i * 120}" y="${line + 16}" width="14" height="10" rx="2" fill="${looks[r].fill}" stroke="${looks[r].stroke}"/><text x="${left + 20 + i * 120}" y="${line + 24}" fill="${muted}" font-size="8.5" font-family="var(--font-sans)">${looks[r].label}</text>`);
  if (spec.edges.some((e) => e.probable)) legend.push(`<path d="M ${left + used.length * 120},${line + 21} h 28" fill="none" stroke="${muted}" stroke-dasharray="4,3" marker-end="url(#arrow)"/><text x="${left + 36 + used.length * 120}" y="${line + 24}" fill="${muted}" font-size="8.5" font-family="var(--font-sans)">Probable, sin confirmar</text>`);
  const marker = (id: string, color: string) => `<marker id="${id}" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${color}"/></marker>`;
  const kind = spec.type === "ataque" ? "Ataque" : "Falla productiva";

  return maskSecrets(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escape(spec.title)}</title>
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root { --font-sans: 'Geist', system-ui, sans-serif; --font-serif: 'Instrument Serif', Georgia, serif; --font-mono: 'Geist Mono', ui-monospace, monospace; }
body { font-family: var(--font-sans); background: ${paper}; color: ${ink}; padding: 3rem 2rem; }
.frame { max-width: ${wideEnough}px; margin: 0 auto; }
.eyebrow { font: 500 0.66rem var(--font-mono); letter-spacing: 0.14em; text-transform: uppercase; color: ${muted}; margin-bottom: 0.5rem; }
h1 { font: 400 2rem/1.15 var(--font-serif); margin-bottom: 1.5rem; }
.diagram { overflow-x: auto; }
svg { width: 100%; min-width: ${wideEnough}px; display: block; }
.cause { margin-top: 1rem; line-height: 1.5; color: ${muted}; max-width: 72ch; }
.cause strong { color: ${ink}; font-weight: 600; }
@media print { .diagram { overflow: visible; } svg { min-width: 0; } }
</style>
</head>
<body>
<div class="frame">
<p class="eyebrow">${kind} · ${escape(spec.window)}</p>
<h1>${escape(spec.title)}</h1>
<div class="diagram">
<svg viewBox="0 0 ${wideEnough} ${line + 48}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="incidente-title incidente-desc">
<title id="incidente-title">${escape(spec.title)}</title>
<desc id="incidente-desc">${escape(spec.cause)}</desc>
<defs>${marker("arrow", muted)}${marker("arrow-accent", accent)}</defs>
<rect width="100%" height="100%" fill="${paper}"/>
${[...paths, ...boxes, ...labels].join("\n")}
<line x1="${left}" y1="${line}" x2="${wideEnough - left}" y2="${line}" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
${legend.join("\n")}
</svg>
</div>
<p class="cause"><strong>Causa:</strong> ${escape(spec.cause)} <strong>Confianza:</strong> ${escape(spec.confidence)}.</p>
</div>
</body>
</html>
`);
}
