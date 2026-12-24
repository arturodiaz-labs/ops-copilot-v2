type Obj = { name?: string; fields?: Record<string, unknown>[]; inputFields?: { name: string }[] };

const datasets: Record<string, { dimensions?: string[]; fields: string[]; filter: string[] }> = {
  httpRequestsAdaptiveGroups: {
    fields: ["count"], dimensions: ["datetimeFiveMinutes", "clientIP", "clientAsn", "clientCountryName", "clientRequestHTTPHost", "clientRequestPath", "userAgent", "securityAction", "securitySource", "edgeResponseStatus", "originResponseStatus"],
    filter: ["datetime_geq", "datetime_lt", "requestSource", "clientRequestHTTPHost", "clientRequestPath", "clientIP", "userAgent", "securityAction"],
  },
  firewallEventsAdaptiveGroups: { fields: ["count"], dimensions: ["action", "source", "ruleId"], filter: ["datetime_geq", "datetime_lt", "action", "clientRequestPath"] },
  firewallEventsAdaptive: { fields: ["datetime", "action", "source", "ruleId", "clientIP", "clientAsn", "clientCountryName", "clientRequestHTTPHost", "clientRequestPath", "userAgent", "rayName"], filter: ["datetime_geq", "datetime_lt", "rayName", "clientRequestPath", "action"] },
};

const field = (name: string, type: string, args: Record<string, unknown>[] = []) => ({ name, description: `Dato ${name}`, isDeprecated: false, args, type: { name: null, ofType: { name: type } } });

export function schema(without: string[] = []) {
  const types: Obj[] = [{ name: "Query", fields: [field("viewer", "Viewer")] }, { name: "Viewer", fields: [field("zones", "Zone")] }, { name: "Zone", fields: [field("settings", "Settings"), ...Object.keys(datasets).map((d) => field(d, d, [{ name: "filter", type: { name: `${d}Filter` } }]))] }, { name: "Avg", fields: [field("sampleInterval", "Float")] }];
  for (const [name, d] of Object.entries(datasets)) {
    types.push({ name, fields: [...d.fields.filter((f) => !without.includes(f)).map((f) => field(f, "Scalar")), ...(d.dimensions ? [field("dimensions", `${name}Dimensions`), field("avg", "Avg")] : [])] });
    if (d.dimensions) types.push({ name: `${name}Dimensions`, fields: d.dimensions.filter((f) => !without.includes(f)).map((f) => field(f, "Scalar")) });
    types.push({ name: `${name}Filter`, inputFields: d.filter.filter((f) => !without.includes(f)).map((n) => ({ name: n })) });
  }
  return { __schema: { queryType: { name: "Query" }, types } };
}

const limits = { enabled: true, maxDuration: 86_400, maxNumberOfFields: 30, maxPageSize: 10_000, notOlderThan: 2_678_400 };
export type Fake = { status?: number; errors?: string[]; without?: string[]; settings?: Record<string, object>; rows?: (dataset: string, alias: string, query: string) => object[]; before?: () => void };

export function api(fake: Fake = {}) {
  const queries: string[] = [];
  const headers: Record<string, string>[] = [];
  const send = (async (_url: string, init: { headers: Record<string, string>; body: string }) => {
    const { query } = JSON.parse(init.body) as { query: string };
    queries.push(query);
    headers.push(init.headers);
    fake.before?.();
    const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
    if (query.includes("__schema") && !fake.status) return reply(200, { data: schema(fake.without), errors: null });
    const all = Object.fromEntries(Object.keys(datasets).map((d) => [d, { ...limits, ...fake.settings?.[d] }]));
    if (query.includes("settings") && !fake.status) return reply(200, { data: { viewer: { zones: [{ settings: all }] } }, errors: null });
    if (fake.status || fake.errors) return reply(fake.status ?? 200, { data: null, errors: (fake.errors ?? ["falla"]).map((message) => ({ message })) });
    const nodes = [...query.matchAll(/(\w+): (\w+)\(limit/g)].map(([, alias, dataset]) => [alias, fake.rows?.(dataset, alias, query) ?? []]);
    return reply(200, { data: { viewer: { zones: [Object.fromEntries(nodes)] } }, errors: null });
  }) as unknown as typeof fetch;
  return { send, queries, headers, data: () => queries.filter((q) => !q.includes("__schema") && !q.includes("settings")) };
}
