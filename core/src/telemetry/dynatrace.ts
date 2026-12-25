import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { UserError } from "../home.ts";
import type { Access, Run } from "../setup.ts";
import { acceptedCredential, groupSignatures, type OperationName, type Query, type Result, type Row, type Telemetry, type Window } from "./port.ts";

type Config = Record<string, string>;

const text = (value: string) => JSON.stringify(value);
const list = (values: string[]) => `array(${values.map(text).join(", ")})`;
const field = (name: string) => `\`${name.replaceAll("`", "")}\``;
const at = ({ from, to }: Window) => `from:${text(from)}, to:${text(to)}`;
const back = (end: string, days: number) => `from:${text(new Date(Date.parse(end) - days * 86_400_000).toISOString())}, to:${text(end)}`;
const step = (q: Query) => (Date.parse(q.to) - Date.parse(q.from) > 1_800_000 ? "5m" : "1m");

const deployed = 'smartscapeNodes "*" | filter in(type, array("K8S_DEPLOYMENT", "K8S_STATEFULSET", "K8S_DAEMONSET"))';
const weigh = "| fieldsAdd n=coalesce(toLong(supportability.atm_sampling_ratio), 1)";
const weighSample = "| fieldsAdd n=10*coalesce(toLong(supportability.atm_sampling_ratio), 1)";
const sum = (condition: string) => `sum(if(${condition}, n, else:0))`;
const inServices = (q: Query) => `in(k8s.workload.name, ${list(q.workloads)})`;
const both = (source: string, options: string, filter: string, q: Query) => {
  const part = (w: Window, v: string) => `fetch ${source}, ${at(w)}${options} | filter ${filter} | fieldsAdd v="${v}"`;
  return `${part(q, "now")}\n| append [${part(q.base, "base")}]`;
};
const now = 'v=="now"';
const base = 'v=="base"';
const counts = `samples=countIf(${now}), total=${sum(now)}, base=${sum(base)}, ok=${sum(`${now} and code<300`)}, s4xx=${sum(`${now} and code>=400 and code<500`)}, s5xx=${sum(`${now} and code>=500`)}`;

const contains = (name: string, values: string[]) => values.map((v) => `contains(${name}, ${text(v)})`).join(" or ");
const anyCase = (name: string, values: string[]) => values.map((v) => `contains(${name}, ${text(v)}, caseSensitive:false)`).join(" or ");
const probes = ["/.env", "/.git", "swagger", "api-docs", "wp-admin", "xmlrpc"];
const bypasses = ["..", "%2e", "%2f"];
const payloads = ["%27", "%22", "%3c", "%24%7b", "%23%7b", "%0a", "%00", "jndi", "union%20", "select%20", "sleep(", "etc/passwd", "169.254.169.254"];
const healthPaths = ["/health", "/healthz", "/livez", "/readyz", "/live", "/ready", "/liveness", "/readiness"];
const scanners = ["sqlmap", "nuclei", "nikto", "gobuster", "ffuf", "feroxbuster", "masscan", "zgrab", "wpscan", "nmap"];

const authErrors: Record<string, (q: Query) => string> = {
  keycloak: (q) => `${both("logs", "", `k8s.workload.name == ${text(q.security.auth_workload!)} and matchesPhrase(content, "org.keycloak.events")`, q)}
| parse content, "LD \\"type=\\\\\\"\\" LD:type \\"\\\\\\"\\" LD \\"clientId=\\\\\\"\\" LD:client \\"\\\\\\"\\""
| parse content, "LD \\"error=\\\\\\"\\" LD:error \\"\\\\\\"\\""
| parse error, "LD \\"getError=\\" LD:detail \\",\\""
| parse content, "LD \\" reason=\\\\\\"\\" LD:why \\"\\\\\\"\\""
| parse content, "LD \\"ipAddress=\\\\\\"\\" LD:ip \\"\\\\\\"\\""
| fieldsAdd reason=if(why=="Client not enabled to retrieve service account", ${text(acceptedCredential)}, else:coalesce(detail, if(isNotNull(why), concat(error, ": ", substring(why, from:0, to:80))), error))
| summarize total=countIf(${now}), base=countIf(${base}), ips=countDistinct(if(${now},ip)), by:{type, client, reason}
| filter total>0
| fieldsAdd first=if(reason==${text(acceptedCredential)}, 0, else:1)
| sort first asc, total desc | limit 200`,
};

function queries(config: Config): Partial<Record<OperationName, (q: Query) => string>> {
  const ip = field(config.client_ip_field ?? "");
  const agent = field(config.user_agent_field ?? "");
  const roots = (q: Query, filter: string) => `fetch spans, ${at(q)}\n| filter request.is_root_span == true and ${filter}`;
  const byClient = (q: Query) => `contains(${agent}, ${text(q.client!)})`;
  const owners = (q: Query) => `fetch events, ${back(q.to, 14)}\n| filter event.kind == "DAVIS_EVENT"`;
  const prefix = config.owner_tag_prefix;
  return {
    endpoints: (q) => `${both("spans", ", samplingRatio:10", `request.is_root_span == true and isNotNull(${ip})`, q)}
| fieldsAdd ip=${ip}, ua=${agent}, code=http.response.status_code
${weighSample}
| summarize ${counts}, ips=countDistinct(if(${now},ip)), agents=countDistinct(if(${now},ua)), by:{service=k8s.workload.name, endpoint=endpoint.name}
| filter total>0 | sort total desc | limit 3000`,
    dependencies: (q) => `${both("spans", ", samplingRatio:10", `isNotNull(db.system) and isNotNull(server.address) and coalesce(db.operation.name, "") != "CONNECT"${q.workloads.length ? ` and ${inServices(q)}` : ""}`, q)}
${weighSample}
| summarize samples=countIf(${now}), total=${sum(now)}, base=${sum(base)}, ms=coalesce(avg(if(${now},toLong(duration)))/1000000.0, 0), base_ms=coalesce(avg(if(${base},toLong(duration)))/1000000.0, 0), by:{kind=db.system, instance=server.address, service=k8s.workload.name}
| filter total>0 | sort total desc | limit 3000`,
    volume: (q) => `timeseries s=sum(dt.service.request.count), ${at(q)}, by:{dt.service.name, endpoint.name, http.response.status_code}, filter:{endpoint.name == ${text(q.endpoint!)}}
| fields service=dt.service.name, endpoint=endpoint.name, status=http.response.status_code, total=arraySum(s) | sort total desc`,
    "flow-services": (q) => `${roots(q, inServices(q))}
| summarize c=count(), by:{trace.id} | limit 200 | fieldsKeep trace.id
| join [fetch spans, ${at(q)} | filter request.is_root_span == true | fields trace.id, k8s.workload.name, request.is_failed], on:{trace.id}, fields:{k8s.workload.name, request.is_failed}
| summarize traces=countDistinct(trace.id), failed=countIf(request.is_failed == true), by:{service=k8s.workload.name}
| sort traces desc`,
    health: (q) => `${roots(q, inServices(q))}
${weigh}
| summarize total=sum(n), failed=${sum("request.is_failed == true")}, p95_ms=toLong(percentile(duration, 95))/1000000.0, by:{service=k8s.workload.name}
| sort failed desc`,
    timeline: (q) => `${roots(q, inServices(q))}${q.client ? ` and ${byClient(q)}` : ""}
${weigh}
| summarize total=sum(n), failed=${sum("request.is_failed == true")}, p95_ms=toLong(percentile(duration, 95))/1000000.0, by:{time=bin(start_time, ${step(q)}), service=k8s.workload.name}
| sort time asc | limit 400`,
    "failed-endpoints": (q) => `${roots(q, `request.is_failed == true and ${inServices(q)}`)}
${weigh}
| summarize total=sum(n), by:{service=k8s.workload.name, endpoint=endpoint.name, status=http.response.status_code}
| sort total desc | limit 25`,
    exceptions: (q) => `fetch spans, ${at(q)}
| filter request.is_failed == true and ${inServices(q)}
| expand span.events | filter span.events[span_event.name] == "exception"
${weigh}
| summarize total=sum(n), by:{service=k8s.workload.name, type=span.events[exception.type], message=substring(span.events[exception.message], from:0, to:160)}
| sort total desc | limit 20`,
    "error-signatures": (q) => `${both("logs", "", `${inServices(q)} and ${config.error_filter}`, q)}
| parse content, ${text(config.log_pattern ?? "DATA:msg")}
| summarize total=countIf(${now}), base=countIf(${base}), first=min(if(${now},timestamp)), last=max(if(${now},timestamp)), by:{service=k8s.workload.name, ${config.log_pattern ? "logger, " : ""}signature=substring(coalesce(msg, content), from:0, to:200)}
| sort total desc | limit 2000`,
    "log-samples": (q) => `fetch logs, ${at(q)}
| filter ${inServices(q)} and matchesPhrase(content, ${text(q.text!)})
| fields time=timestamp, service=k8s.workload.name, trace=trace_id, content | limit 3`,
    "log-matches": (q) => `fetch logs, ${at(q)}
| filter ${inServices(q)} | filter ${q.filter}
| summarize total=count(), first=min(timestamp), last=max(timestamp), by:{service=k8s.workload.name}`,
    ...(config.person_pattern && {
      affected: (q: Query) => `fetch logs, ${at(q)}
| filter ${inServices(q)}
| parse content, ${text(config.person_pattern)}
| fieldsAdd hit=${q.text!.split("||").map((t) => `matchesPhrase(content, ${text(t.trim())})`).join(" or ")}, good=${q.success ? `matchesPhrase(content, ${text(q.success)})` : "false"}
| summarize hits=countIf(hit), good=countIf(good), person=takeAny(person), first=min(timestamp), last=max(timestamp), by:{key=coalesce(trace_id, toString(person), "")}
| summarize total=countIf(hits>0), first=min(if(hits>0,first)), last=max(if(hits>0,last)), later=max(if(hits==0,last)), done=max(if(good>0,last)), by:{person}
| filter total>0 | sort total desc`,
    }),
    trace: (q) => `fetch spans, ${at(q)}
| filter trace.id == ${text(q.trace!)}
| fields time=start_time, service=k8s.workload.name, span=span.name, endpoint=endpoint.name, status=http.response.status_code, failed=request.is_failed, ms=toLong(duration)/1000000.0
| sort time asc | limit 200`,
    events: (q) => `fetch events, ${at(q)}
| filter event.kind == "DAVIS_EVENT" and in(dt.service.name, ${list(q.targets)})
| summarize total=count(), first=min(event.start), by:{service=dt.service.name, type=event.type, name=event.name, status=event.status}
| sort first desc | limit 40`,
    problems: () => `fetch events, from:now()-24h
| filter event.kind == "DAVIS_PROBLEM"
| sort timestamp desc | dedup display_id | filter event.status == "ACTIVE"
| fields id=display_id, name=event.name, first=event.start | limit 40`,
    traffic: (q) => `timeseries {total=sum(dt.service.request.count), received=sum(dt.kubernetes.pod.network_received_data)}, union:true, interval:1m, ${at(q)}
| fieldsAdd row=iCollectArray(record(t=timeframe[start]+iIndex()*interval, a=total[], b=received[]))
| expand row | fields time=row[t], total=coalesce(row[a], 0), received_mb=coalesce(row[b], 0)/1000000`,
    outbound: (q) => `${both("spans", "", `span.kind == "client" and isNull(db.system) and isNull(messaging.system) and isNotNull(server.address) and ${inServices(q)}`, q)}
${weigh}
| fieldsAdd ms=toLong(duration)/1000000.0, bad=http.response.status_code >= 500 or span.status_code == "error" or (isNull(http.response.status_code) and isNull(rpc.system))
| summarize total=${sum(now)}, base=${sum(base)}, failed=${sum(`${now} and bad`)}, base_failed=${sum(`${base} and bad`)}, p95_ms=coalesce(percentile(if(${now},ms), 95), 0), base_p95_ms=coalesce(percentile(if(${base},ms), 95), 0), by:{service=k8s.workload.name, destination=server.address}
| filter total>0 | sort total desc | limit 100`,
    "outbound-timeline": (q) => `fetch spans, ${at(q)}
| filter span.kind == "client" and isNull(db.system) and server.address == ${text(q.text!)} and ${inServices(q)}
| fieldsAdd took=toLong(duration)/1000000.0, bad=http.response.status_code >= 500 or span.status_code == "error" or isNull(http.response.status_code)
| summarize total=count(), failed=countIf(bad), p50_ms=percentile(took, 50), p95_ms=percentile(took, 95), by:{time=bin(start_time, 2m)}
| sort time asc`,
    "pool-wait": (q) => `${both("spans", "", `db.operation.name == "CONNECT" and ${inServices(q)}`, q)}
| fieldsAdd took=toLong(duration)/1000000.0
| summarize total=countIf(${now} and took>1000), base=countIf(${base} and took>1000), ms=coalesce(avg(if(${now},took)), 0), base_ms=coalesce(avg(if(${base},took)), 0), by:{service=k8s.workload.name, instance=server.address}
| filter total>0 | sort total desc | limit 20`,
    queues: (q) => `${both("spans", "", `isNotNull(messaging.system) and ${inServices(q)}`, q)}
${weigh}
| fieldsAdd took=toLong(duration)/1000000.0
| summarize total=${sum(now)}, base=${sum(base)}, failed=${sum(`${now} and span.status_code == "error"`)}, ms=coalesce(avg(if(${now},took)), 0), base_ms=coalesce(avg(if(${base},took)), 0), by:{service=k8s.workload.name, system=messaging.system, queue=coalesce(messaging.destination.name, ""), role=span.kind}
| sort base desc | limit 40`,
    runtime: (q) => {
      const part = (w: Window) => `timeseries {total=max(dt.runtime.jvm.memory.total), free=min(dt.runtime.jvm.memory.free), lim=max(dt.runtime.jvm.memory.max), pause=max(dt.runtime.jvm.gc.suspension_time), th=max(dt.runtime.jvm.threads.count)}, by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(w)}`;
      return `${part(q)}
| fields service=k8s.workload.name, heap_pct=100.0*arrayMax(total)/arrayMax(lim), pause_pct=arrayMax(pause), threads=arrayMax(th)
| lookup [${part(q.base)} | fields service=k8s.workload.name, base_pause_pct=arrayMax(pause), base_threads=arrayMax(th)], sourceField:service, lookupField:service, fields:{base_pause_pct, base_threads}`;
    },
    network: (q) => {
      const part = (w: Window) => `timeseries {again=sum(dt.process.network.packets.re_tx_aggr), tx=sum(dt.process.network.packets.tx), rs=sum(dt.process.network.sessions.reset_aggr), late=sum(dt.process.network.sessions.timeout_aggr), rt=avg(dt.process.network.round_trip)}, by:{dt.entity.process_group}, ${at(w)}
| fieldsAdd service=entityName(dt.entity.process_group) | filter in(service, ${list(q.targets)})
| summarize again=sum(arraySum(again)), tx=sum(arraySum(tx)), rs=sum(arraySum(rs)), late=sum(arraySum(late)), rt=avg(arrayAvg(rt)), by:{service}`;
      return `${part(q)}
| fields service, resent_pct=100.0*again/tx, resets=rs, timeouts=late, round_trip_ms=rt
| lookup [${part(q.base)} | fields service, base_resent_pct=100.0*again/tx, base_round_trip_ms=rt], sourceField:service, lookupField:service, fields:{base_resent_pct, base_round_trip_ms}`;
    },
    nodes: (q) => `timeseries c=max(dt.kubernetes.node.conditions), by:{k8s.node.name, node_condition, condition_status}, ${at(q)}
| filter arrayMax(c) > 0 and ((node_condition == "Ready" and condition_status == "false") or (node_condition != "Ready" and condition_status == "true"))
| fields node=k8s.node.name, condition=node_condition, first=timeframe[start] | limit 20`,
    resources: (q) => `timeseries {mem=max(dt.kubernetes.container.memory_working_set), lim=max(dt.kubernetes.container.limits_memory), cpu=max(dt.kubernetes.container.cpu_usage), top=max(dt.kubernetes.container.limits_cpu), used=sum(dt.kubernetes.container.cpu_usage), held=sum(dt.kubernetes.container.cpu_throttled, default:0)}, union:true, by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(q)}
| fields service=k8s.workload.name, memory_pct=100.0*arrayMax(mem)/arrayMax(lim), cpu_millicores=arrayMax(cpu), cpu_pct=100.0*arrayMax(cpu)/arrayMax(top), throttled_pct=100.0*arraySum(held)/arraySum(used), saturated_since=coalesce(toString(arrayFirst(arrayRemoveNulls(iCollectArray(if(cpu[] >= 0.85*top[], timeframe[start]+iIndex()*interval))))), "")
| lookup [timeseries k=sum(dt.kubernetes.container.oom_kills), by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(q)} | fields service=k8s.workload.name, oom_kills=arraySum(k)], sourceField:service, lookupField:service, fields:{oom_kills}
| fieldsAdd oom_kills=coalesce(oom_kills, 0)
| lookup [timeseries r=sum(dt.kubernetes.container.restarts), by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(q)} | fields service=k8s.workload.name, restarts=arraySum(r)], sourceField:service, lookupField:service, fields:{restarts}
| fieldsAdd restarts=coalesce(restarts, 0)`,
    pods: (q) => `smartscapeNodes K8S_POD | filter ${inServices(q)} | fields service=k8s.workload.name, pod=name, object=k8s.object | limit 100`,
    deployments: (q) => `fetch spans, ${back(q.to, 1)}, samplingRatio:100
| filter ${inServices(q)} and request.is_root_span == true
| summarize first=min(start_time), last=max(start_time), by:{service=k8s.workload.name, version=container.image.version}
| sort first desc`,
    ...(prefix && {
      owner: (q) => `${owners(q)} and in(dt.service.name, ${list(q.targets)})
| expand entity_tags | filter startsWith(entity_tags, ${text(prefix)})
| summarize c=count(), by:{service=dt.service.name, owner=substring(entity_tags, from:${prefix.length})}`,
      owned: (q) => `${owners(q)}
| expand entity_tags | filter ${q.owner ? `entity_tags == ${text(prefix + q.owner)}` : `startsWith(entity_tags, ${text(prefix)})`}
| summarize services=countDistinct(dt.service.name), by:{owner=substring(entity_tags, from:${prefix.length})${q.owner ? ", service=dt.service.name" : ""}}
| sort services desc | limit 300`,
    }),
    find: (q) => `${deployed} | filter contains(name, ${text(q.text!)}) | summarize c=count(), by:{service=name} | sort service asc | limit 200`,
    routes: (q) => `${both("spans", "", `request.is_root_span == true and isNotNull(http.route) and ${inServices(q)}`, q)}
| fieldsAdd ip=${ip}, code=http.response.status_code
${weigh}
| summarize ${counts}, base4xx=${sum(`${base} and code>=400 and code<500`)}, base5xx=${sum(`${base} and code>=500`)}, ips=countDistinct(if(${now},ip)), by:{service=k8s.workload.name, method=http.request.method, route=http.route}
| filter samples>=20 and (total>2*base+30 or s4xx>2*base4xx+30 or s5xx>2*base5xx+30)
| sort total desc | limit 25`,
    clients: (q) => `${both("spans", "", `request.is_root_span == true and isNotNull(${agent}) and ${inServices(q)}`, q)}
| fieldsAdd client=substring(${agent}, from:0, to:200), ip=${ip}, code=http.response.status_code
${weigh}
| summarize ${counts}, ips=countDistinct(if(${now},ip)), routes=countDistinct(if(${now},http.route)), route=takeAny(if(${now},http.route)), by:{client}
| filter samples>=20 and total>5*base
| sort total desc | limit 15`,
    probing: (q) => `fetch spans, ${at(q)}
| filter request.is_root_span == true${q.workloads.length ? ` and ${inServices(q)}` : ""}
| filter ${anyCase("url.path", [";", ...bypasses, ...probes, "actuator", ...payloads])} or ${anyCase(agent, ["${", "() {", ...scanners])}
| fieldsAdd ua=coalesce(${agent}, ""), p=lower(coalesce(url.path, ""))
| fieldsAdd health=(${contains("ua", ["GoogleHC", "kube-probe"])}) and (${healthPaths.map((path) => `endsWith(p, ${text(path)})`).join(" or ")})
| fieldsAdd bypass=contains(replaceString(p, ";jsessionid", ""), ";") or ${contains("p", bypasses)}
| fieldsAdd probe=${contains("p", probes)} or (contains(p, "actuator") and not contains(p, "actuator/health") and not contains(p, "actuator/prometheus") and not health)
| fieldsAdd payload=${contains("p", payloads)} or contains(ua, "\${") or contains(ua, "() {")
| fieldsAdd scanner=${scanners.map((s) => `matchesPhrase(ua, ${text(s)})`).join(" or ")}
| filter bypass or probe or payload or scanner
| fieldsAdd kind=if(payload, "payload", else:if(bypass, "bypass", else:if(scanner, "escaner", else:"sondeo")))
${weigh}
| summarize samples=count(), total=sum(n), routes=countDistinct(p), ips=countDistinct(${ip}), examples=arraySlice(collectDistinct(substring(p, from:0, to:80)), from:0, to:5), by:{service=k8s.workload.name, kind, status=http.response.status_code, client=substring(ua, from:0, to:200)}
| fieldsAdd first=if(kind=="bypass", 0, else:1)
| sort first asc, total desc | limit 60`,
    "ip-concentration": (q) => `${roots(q, `${inServices(q)} and http.route == ${text(q.route!)}`)}
${weigh}
| summarize c=sum(n), by:{service=k8s.workload.name, ip=${ip}}
| summarize ips=count(), total=sum(c), p50=percentile(c, 50), max=max(c), by:{service}`,
    "legit-impact": (q) => `${roots(q, inServices(q))}
| fieldsAdd suspicious=coalesce(${byClient(q)}, false), code=http.response.status_code
${weigh}
| summarize suspect=${sum("suspicious")}, suspect_ok=${sum("suspicious and code<300")}, rest=${sum("not suspicious")}, rest_5xx=${sum("not suspicious and code>=500")}, rest_p95_ms=toLong(percentile(if(not suspicious, duration), 95))/1000000.0, by:{time=bin(start_time, ${step(q)})}
| sort time asc`,
    trail: (q) => `${roots(q, byClient(q))}
${weigh}
| summarize total=sum(n), ok=${sum("http.response.status_code<300")}, ips=countDistinct(${ip}), first=min(start_time), last=max(start_time), by:{service=k8s.workload.name, method=http.request.method, route=coalesce(http.route, url.path)}
| sort total desc | limit 40`,
    enumeration: (q) => `${roots(q, `${inServices(q)} and contains(http.route, "{") and isNotNull(${ip})`)}
| fieldsAdd code=http.response.status_code
${weigh}
| summarize total=sum(n), resources=countDistinct(url.path), ok=${sum("code<300")}, s401_403=${sum("code==401 or code==403")}, s404=${sum("code==404")}, by:{service=k8s.workload.name, route=http.route, ip=${ip}}
| filter resources >= 30 | sort resources desc | limit 15`,
    "auth-errors": (q) => authErrors[q.security.auth_system!](q),
    destinations: (q) => `${both("spans", ", samplingRatio:10", 'span.kind == "client" and isNull(db.system) and contains(server.address, ".")', q)}
| filterOut startsWith(server.address, "10.") or endsWith(server.address, ".local") or contains(server.address, ".googleapis.com")
${weighSample}
| summarize samples=countIf(${now}), total=${sum(now)}, base=${sum(base)}, services=countDistinct(if(${now}, k8s.workload.name)), service=takeAny(if(${now}, k8s.workload.name)), by:{destination=server.address}
| filter total > 0 and base == 0 | sort total desc | limit 25`,
    images: (q) => `smartscapeNodes CONTAINER
| filterOut isNull(container.image.name) or iAny(startsWith(container.image.name, ${list(q.security.trusted_images!)}[]))
| summarize containers=count(), first=min(lifetime[start]), by:{namespace=k8s.namespace.name, service=k8s.workload.name, image=container.image.name}
| sort first desc | limit 40`,
    "node-access": (q) => `smartscapeNodes K8S_POD
| filterOut in(k8s.namespace.name, ${list(q.security.system_namespaces ?? [""])})
| filter ${contains("k8s.object", ['"privileged":true', '"hostNetwork":true', '"hostPID":true', '"hostPath"', "SYS_ADMIN"])}
| summarize pods=count(), first=min(lifetime[start]), by:{namespace=k8s.namespace.name, service=k8s.workload.name}
| sort first desc | limit 40`,
    "load-balancers": () => `smartscapeNodes K8S_SERVICE
| filter contains(k8s.object, "\\"type\\":\\"LoadBalancer\\"")
| fields namespace=k8s.namespace.name, name, internal=contains(k8s.object, "Internal"), first=lifetime[start]
| sort first desc | limit 40`,
    "cluster-changes": (q) => `fetch events, ${at(q)}
| filter event.kind == "DAVIS_EVENT" and in(event.provider, array("KUBERNETES_EVENT", "KUBERNETES_INFERRED_EVENT"))${q.workloads.length ? ` and ${inServices(q)}` : ""}
| filter contains(event.name, "Deployment spec change") or contains(event.name, "failed liveness probe") or contains(event.name, "OOMKilled") or contains(event.name, "Back-off restarting") or contains(event.name, "Error creating: pods") or contains(event.name, "FailedScheduling") or contains(event.name, "Insufficient") or contains(event.name, "forbidden") or contains(event.name, "ImagePull")
| summarize total=count(), first=min(timestamp), by:{namespace=k8s.namespace.name, service=k8s.workload.name, event=substring(if(contains(event.name, "Deployment spec change"), concat(event.name, ": ", event.description), else:event.name), from:0, to:140)}
| sort first desc | limit 30`,
    "network-spikes": (q) => `timeseries tx=sum(dt.kubernetes.pod.network_transmitted_data), by:{k8s.namespace.name, k8s.workload.name}, ${at(q)}, interval:5m
| append [timeseries b=sum(dt.kubernetes.pod.network_transmitted_data), by:{k8s.namespace.name, k8s.workload.name}, ${at(q.base)}, interval:5m]
| summarize sent_mb=sum(arraySum(tx))/1000000, base_mb=sum(arraySum(b))/1000000, by:{namespace=k8s.namespace.name, service=k8s.workload.name}
| filter sent_mb > 50 and sent_mb > 3*coalesce(base_mb, 0) | sort sent_mb desc | limit 20`,
    "cpu-spikes": (q) => `timeseries cpu=avg(dt.kubernetes.container.cpu_usage), by:{k8s.namespace.name, k8s.workload.name}, ${at(q)}, interval:5m
| append [timeseries b=avg(dt.kubernetes.container.cpu_usage), by:{k8s.namespace.name, k8s.workload.name}, ${at(q.base)}, interval:5m]
| summarize cpu_millicores=sum(arrayAvg(cpu)), base_millicores=sum(arrayAvg(b)), by:{namespace=k8s.namespace.name, service=k8s.workload.name}
| filter cpu_millicores > 100 and cpu_millicores > 3*coalesce(base_millicores, 0) | sort cpu_millicores desc | limit 20`,
  };
}

export function podState({ object, ...row }: Row): Row {
  const { status = {} } = JSON.parse(String(object));
  const containers: any[] = status.containerStatuses ?? [];
  const waiting = containers.map((c) => c.state?.waiting?.reason).find(Boolean);
  const ended = containers.map((c) => c.lastState?.terminated).find(Boolean);
  const reason = ended?.exitCode === 137 && ended.reason !== "OOMKilled" ? "terminado a la fuerza, no por memoria" : ended?.reason;
  return {
    ...row, phase: waiting ?? status.phase, restarts: containers.reduce((n, c) => n + c.restartCount, 0),
    last_exit: ended && `${reason} (código ${ended.exitCode}) ${ended.finishedAt}`, started: status.startTime,
  };
}

const shape: Partial<Record<OperationName, (rows: Row[]) => Row[]>> = {
  "error-signatures": groupSignatures,
  pods: (rows) => rows.map(podState),
};

export const dynatraceAccess: Access = {
  tools: [{ command: "dtctl", brew: "dtctl", windows: ["powershell", "-NoProfile", "-Command", "irm https://raw.githubusercontent.com/Dynatrace/dtctl/main/install.ps1 | iex"], url: "https://github.com/Dynatrace/dtctl/releases" }],
  ready: ({ context }) => ["dtctl", "auth", "whoami", "--context", context, "--plain"],
  login: ({ context, environment }) => ["dtctl", "auth", "login", "--context", context, "--environment", environment],
  prepare: ({ context }) => ["dtctl", "config", "set-context", context, "--safety-level", "readonly"],
};

const needsClient: OperationName[] = ["endpoints", "routes", "clients", "probing", "ip-concentration", "legit-impact", "trail", "enumeration"];

export function dynatrace(config: Config, security: Query["security"], exec: Run = promisify(execFile)): Telemetry {
  const known = queries(config);
  const supports = (operation: OperationName) => {
    if (!known[operation]) return false;
    if (needsClient.includes(operation)) return Boolean(config.client_ip_field && config.user_agent_field);
    if (operation === "auth-errors") return Boolean(security.auth_workload && authErrors[security.auth_system ?? ""]);
    return operation !== "images" || Boolean(security.trusted_images?.length);
  };

  async function run(dql: string, gb: number, rows: number, window?: Window): Promise<Result> {
    const args = ["query", dql, "--context", config.context, "--plain", "--no-agent", "--typed", "-o", "json", "--metadata=scannedBytes,notifications", "--default-scan-limit-gbytes", String(gb), "--max-result-records", String(rows)];
    if (window) args.push("--default-timeframe-start", window.from, "--default-timeframe-end", window.to);
    try {
      const { stdout } = await exec("dtctl", args, { maxBuffer: 1 << 28 });
      const { records, metadata = {} } = JSON.parse(stdout);
      const incomplete = (metadata.notifications ?? []).some((n: Row) => n.notificationType === "SCAN_LIMIT_GBYTES");
      return { rows: records ?? [], scanned_gb: Number(metadata.scannedBytes ?? 0) / 1e9, incomplete };
    } catch (error) {
      const detail = (error as { stderr?: string }).stderr || (error as Error).message;
      throw new UserError(`Falló la consulta de telemetría: ${detail.trim().split("\n").slice(0, 3).join(" ")}`);
    }
  }

  return {
    language: "DQL. Ejemplo: fetch logs | filter k8s.workload.name == \"x\" | summarize total=count(), by:{loglevel}",
    supports,
    async run(operation, query) {
      const result = await run(known[operation]!(query), query.gb, operation === "affected" ? 100_000 : 5000);
      return { ...result, rows: shape[operation]?.(result.rows) ?? result.rows };
    },
    raw(dql, window, gb, rows) {
      if (/scanLimitGBytes/i.test(dql)) throw new UserError("Quita scanLimitGBytes: el tope lo pone la organización");
      return run(dql, gb, rows, window);
    },
    async workloads() {
      const { rows } = await run(`${deployed} | fields name | limit 5000`, 1, 5000);
      return rows.map((r) => String(r.name));
    },
  };
}
