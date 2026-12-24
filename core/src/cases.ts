import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";
import { stringify } from "yaml";
import { local } from "./ask.ts";
import { draw, readSpec } from "./diagram.ts";
import { evidenceDir, evidences, type Meta } from "./evidence-store.ts";
import { orgDir, slug, UserError } from "./home.ts";
import { load, loadOrg } from "./manifest.ts";
import { mask } from "./mask.ts";
import { publish } from "./repo.ts";

type Proposal = { type?: string; origin?: string; root_cause?: string };
export type Check = { from: string; to: string; result?: string; service?: string; flow?: string; services?: string; cause?: string; scan?: string };
export type Case = Proposal & {
  id: string; status?: string; closed?: boolean; team?: string; flow?: string; title?: string; evidence?: string; fingerprint?: string[]; discarded?: string[]; started_at?: string; signature?: string; worked?: string; fixed_in?: string; diagnosis_was?: string;
  proposed?: Proposal; reviews?: { verdict: string; by: string; at: string; note?: string }[]; [key: string]: unknown;
};

const root = () => join(orgDir(), "cases");
export const caseDir = (id: string) => join(root(), id);

export function readCase(id: string | undefined): Case {
  const file = join(caseDir(slug(id, "el caso")), "case.yaml");
  if (!existsSync(file)) throw new UserError(`No existe el caso '${id}'. Míralos con case list`);
  return load(file) as Case;
}

export const writeCase = (c: Case) => writeFileSync(join(caseDir(c.id), "case.yaml"), stringify(c, { lineWidth: 0 }));
export const publishCase = (id: string) => publish(orgDir(), [join("cases", id)], `caso ${id}`);

export function allCases(): (Case & { story: string })[] {
  if (!existsSync(root())) return [];
  return readdirSync(root()).filter((f) => existsSync(join(caseDir(f), "case.yaml"))).sort().map((f) => {
    const text = join(caseDir(f), "postmortem.md");
    return { ...(load(join(caseDir(f), "case.yaml")) as Case), id: f, story: existsSync(text) ? readFileSync(text, "utf8") : "" };
  });
}

function free(name: string): string {
  let id = name;
  for (let n = 2; existsSync(caseDir(id)); n++) id = `${name}-${n}`;
  return id;
}

type Header = Proposal & { title: string; confidence?: string; validated?: boolean; gaps?: unknown };

export function storeCase(evidence: string, header: Header, files: Record<string, string>): string {
  const saved = allCases().find((c) => c.evidence === evidence)?.id;
  const dir = saved ? undefined : evidenceDir(evidence);
  const meta = dir ? (JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta) : undefined;
  const zone = loadOrg().timezone as string;
  const id = saved ?? free(`${local(meta!.from, zone).slice(0, 16).replace("T", "-").replace(":", "")}-${meta!.flow ?? "revision"}`);
  const folder = caseDir(id);
  mkdirSync(folder, { recursive: true });
  const before: Case = saved ? readCase(saved) : { schema_version: 1, id, status: "propuesto", team: meta!.team, flow: meta!.flow, window: { from: local(meta!.from, zone), to: local(meta!.to, zone) }, evidence, by: userInfo().username, scanned_gb: meta!.gb, started_at: meta!.started, fingerprint: meta!.fingerprint };
  if (before.status === "propuesto") writeCase({ ...before, ...header });
  const source = evidences().some((e) => e.id === evidence) ? evidenceDir(evidence) : undefined;
  if (source && existsSync(join(source, "operations"))) cpSync(join(source, "operations"), join(folder, "operations"), { recursive: true });
  if (source && existsSync(join(source, "consultas.yaml"))) copyFileSync(join(source, "consultas.yaml"), join(folder, "consultas.yaml"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  return [`caso: ${folder}`, ...Object.keys(files).filter((f) => !f.endsWith(".yaml")).map((f) => `${f.startsWith("diagrama") ? "diagrama" : "diagnóstico"}: ${join(folder, f)}`), publishCase(id)].join("\n");
}

export function saveCase(args: string[], input: () => string): string {
  const option = { type: "string" } as const;
  const { values } = parseArgs({ args, options: { evidence: option, attach: option } });
  if (!values.evidence) throw new UserError("Indica --evidence <id>");
  if (values.attach) {
    const saved = allCases().find((c) => c.evidence === values.evidence);
    if (!saved) throw new UserError("Ese diagnóstico no tiene un caso guardado");
    if (extname(values.attach) !== ".html" || !existsSync(values.attach)) throw new UserError("--attach lleva un archivo .html que exista");
    const file = join(caseDir(saved.id), "diagrama-detallado.html");
    copyFileSync(values.attach, file);
    return [`caso: ${caseDir(saved.id)}`, `diagrama: ${file}`, publishCase(saved.id)].join("\n");
  }
  const spec = readSpec(mask(input()));
  return storeCase(values.evidence, { type: spec.type === "ataque" ? "ataque" : "bug", title: spec.title, origin: spec.origin, root_cause: spec.cause, confidence: spec.confidence }, spec.nodes.length ? { "diagrama.html": draw(spec) } : {});
}
