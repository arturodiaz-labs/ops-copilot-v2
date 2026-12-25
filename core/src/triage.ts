export type Endpoint = { service: string; endpoint: string; samples: number; total: number; base: number; ok: number; s4xx: number; s5xx: number; ips: number; agents: number };
export type Usage = { kind: string; instance: string; service: string; samples: number; total: number; base: number; ms: number; base_ms: number };
export type AttackSignal = Endpoint & { confidence: "alta" | "media"; reasons: string[]; client?: string };
export type Probe = { service: string; kind: string; status: string; samples: number; total: number; routes: number; ips: number; client: string; examples: string };
export type SlowDependency = { kind: string; instance: string; ms: number; base_ms: number; loaded_by: { service: string; total: number; base: number }[]; victims: string[] };
export type Triage = { result: "ataque" | "mixto" | "sin_senales_de_ataque"; attacks: AttackSignal[]; slow_dependencies: SlowDependency[] };

const minSamples = 20;

export function baselineComplete(endpoints: Endpoint[]): boolean {
  const usual = endpoints.filter((e) => e.samples >= minSamples);
  return usual.length > 0 && usual.filter((e) => e.base > 0).length >= usual.length * 0.7;
}

export function attackSignals(endpoints: Endpoint[]): AttackSignal[] {
  return endpoints
    .filter((e) => e.samples >= minSamples && e.base <= e.total * 0.1 && e.ips >= 10 && e.agents <= Math.max(2, e.ips * 0.05))
    .filter((e) => e.s4xx >= e.total * 0.1 && e.ok > 0)
    .map((e) => ({
      ...e,
      confidence: e.s4xx >= e.total * 0.2 && e.ok >= e.total * 0.1 ? ("alta" as const) : ("media" as const),
      reasons: [
        `el tráfico pasó de ${e.base} a ${e.total}`,
        `${e.ips} IPs comparten ${e.agents} User-Agent`,
        `mezcla de ${e.ok} respuestas correctas y ${e.s4xx} rechazos`,
      ],
    }))
    .sort((a, b) => b.total - a.total);
}

const traversal = /(\.\.|%2e%2e)(%2f|\/)/i;

export const traversed = (probes: Probe[]): string[] => [...new Set(probes.filter((p) => String(p.status).startsWith("2") && traversal.test(p.examples)).map((p) => p.service))];

const bypassSamples = 5;
const bypassRoutes = 2;

export function bypassSignals(probes: Probe[], exposed: (service: string) => boolean): AttackSignal[] {
  const groups = Object.values(Object.groupBy(probes.filter((p) => p.kind === "bypass" && exposed(p.service)), (p) => p.service));
  return groups.flatMap((group) => {
    const rows = group!;
    const sum = (key: "samples" | "total", status: string) => rows.filter((r) => String(r.status).startsWith(status)).reduce((n, r) => n + r[key], 0);
    const passed = rows.filter((r) => String(r.status).startsWith("2")).sort((a, b) => b.total - a.total);
    const paths = [...new Set(passed.flatMap((r) => r.examples.split(" ")))];
    const routes = Math.max(paths.length, ...passed.map((r) => r.routes));
    if (sum("samples", "2") < bypassSamples || routes < bypassRoutes) return [];
    const ips = Math.max(...rows.map((r) => r.ips));
    return [{
      service: rows[0].service, endpoint: "bypass de autorización por ruta", client: passed[0].client, confidence: "media" as const,
      samples: sum("samples", ""), total: sum("total", ""), base: 0, ok: sum("total", "2"), s4xx: sum("total", "4"), s5xx: sum("total", "5"), ips, agents: new Set(rows.map((r) => r.client)).size,
      reasons: [`${sum("total", "2")} respuestas correctas en ${routes} rutas o más que evitan la ruta normal`, `rutas: ${paths.slice(0, 5).join(" ")}`, "un 200 prueba que la página es alcanzable, no que alguien entró a una cuenta"],
    }];
  });
}

const weighted = (rows: Usage[], count: "total" | "base", ms: "ms" | "base_ms") => {
  const calls = rows.reduce((sum, r) => sum + r[count], 0);
  return calls ? rows.reduce((sum, r) => sum + r[count] * r[ms], 0) / calls : 0;
};

export function slowDependencies(usage: Usage[]): SlowDependency[] {
  return Object.values(Object.groupBy(usage, (u) => `${u.kind} ${u.instance}`))
    .map((group) => {
      const rows = group!.filter((r) => r.samples >= minSamples);
      const loaded = rows.filter((r) => r.total > r.base * 1.5 && r.total - r.base >= 1000).sort((a, b) => b.total - b.base - (a.total - a.base));
      return {
        kind: group![0].kind,
        instance: group![0].instance,
        ms: Math.round(weighted(rows, "total", "ms") * 10) / 10,
        base_ms: Math.round(weighted(rows, "base", "base_ms") * 10) / 10,
        loaded_by: loaded.map(({ service, total, base }) => ({ service, total, base })),
        victims: rows.filter((r) => !loaded.includes(r) && r.ms > r.base_ms * 3).map((r) => r.service),
      };
    })
    .filter((d) => d.ms >= 5 && d.base_ms > 0 && d.ms > d.base_ms * 3);
}

export function triage(comparisons: Endpoint[][], usage: Usage[]): Triage {
  const found = comparisons.flatMap(attackSignals);
  const attacks = found.filter((a, i) => found.findIndex((b) => b.service === a.service && b.endpoint === a.endpoint) === i);
  const slow_dependencies = slowDependencies(usage);
  const attacked = new Set(attacks.map((a) => a.service));
  const spreads = slow_dependencies.some((d) => d.loaded_by.some((l) => attacked.has(l.service)));
  return { result: !attacks.length ? "sin_senales_de_ataque" : spreads ? "mixto" : "ataque", attacks, slow_dependencies };
}
