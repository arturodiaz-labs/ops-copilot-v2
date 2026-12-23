import { local, shift } from "./ask.ts";
import { UserError } from "./home.ts";
import { cast, operations, type Query, type Telemetry, type Window } from "./telemetry/port.ts";
import { baselineComplete, triage, type Endpoint, type Usage } from "./triage.ts";

export async function assess(source: Telemetry, window: Window, gb: number, zone: string) {
  let scanned_gb = 0;
  const rows = async <T>(operation: "endpoints" | "dependencies", days: number) => {
    const query: Query = { ...window, base: shift(window, days), workloads: [], targets: [], gb, security: {} };
    const result = await source.run(operation, query);
    scanned_gb += result.scanned_gb;
    return cast(result.rows, operations[operation].columns) as T[];
  };
  const compared = await Promise.all([1, 7].map(async (days) => ({ days, endpoints: await rows<Endpoint>("endpoints", days) })));
  const complete = compared.filter((c) => baselineComplete(c.endpoints));
  if (!complete.length) throw new UserError("No hay una línea base completa para esa ventana. No se puede descartar un ataque");
  const report = {
    window: { from: local(window.from, zone), to: local(window.to, zone) },
    compared_with: complete.map((c) => `${c.days} días antes`),
    not_compared: compared.filter((c) => !complete.includes(c)).map((c) => `${c.days} días antes: línea base incompleta`),
    reviewed: { services: new Set(complete[0].endpoints.map((e) => e.service)).size, requests: complete[0].endpoints.reduce((n, e) => n + e.total, 0) },
    counts: "requests estimados con el factor de muestreo; ips y agents son un mínimo",
    ...triage(complete.map((c) => c.endpoints), await rows<Usage>("dependencies", complete[0].days)),
  };
  return { report, scanned_gb };
}
