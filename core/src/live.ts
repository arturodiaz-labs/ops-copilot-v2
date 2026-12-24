import { resolveService, type Org, type Team } from "./manifest.ts";
import { code, edgeOnly, telemetry } from "./modules.ts";
import type { Report } from "./validate.ts";

async function attempt(what: string, report: Report, run: () => Promise<string[]>): Promise<Set<string> | undefined> {
  try {
    return new Set(await run());
  } catch (error) {
    report.errors.push(`No se pudo comprobar ${what}: ${(error as Error).message}`);
  }
}

export async function validateLive(org: Org, team: Team): Promise<Report> {
  const report: Report = { errors: [], warnings: [] };
  const services = team.services.map((s) => resolveService(s, team, org));
  const running = edgeOnly(org) ? undefined : await attempt("la telemetría", report, () => telemetry(org).workloads());
  for (const s of running ? services : []) if (!running!.has(s.workload)) report.errors.push(`services.${s.name}: no existe el workload '${s.workload}' en la telemetría`);
  if (!org.modules.code) return report;
  const source = code(org);
  for (const project of new Set(services.map((s) => s.code_project).filter((p) => p !== undefined))) {
    const found = await attempt(`el proyecto ${project}`, report, () => source.repos(project));
    for (const s of found ? services : []) if (s.code_project === project && !found!.has(s.repo)) report.errors.push(`services.${s.name}: no existe el repo '${s.repo}' en ${project}`);
  }
  return report;
}
