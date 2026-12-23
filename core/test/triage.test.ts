import assert from "node:assert/strict";
import { test } from "node:test";
import { attackSignals, baselineComplete, slowDependencies, triage, type Endpoint, type Usage } from "../src/triage.ts";

const endpoint = (change: Partial<Endpoint> = {}): Endpoint => ({ service: "api-pagos", endpoint: "consultar", samples: 300, total: 300, base: 0, ok: 140, s4xx: 150, s5xx: 5, ips: 200, agents: 1, ...change });
const usage = (service: string, total: number, base: number, ms: number, base_ms: number): Usage => ({ kind: "redis", instance: "cache-1", service, samples: 100, total, base, ms, base_ms });

test("detecta enumeración distribuida con un solo User-Agent", () => {
  assert.equal(attackSignals([endpoint()])[0].confidence, "alta");
});

test("no marca tráfico habitual, procesos internos, fallas ni muchos navegadores", () => {
  const normal = [endpoint({ base: 280 }), endpoint({ ips: 3 }), endpoint({ ok: 0, s4xx: 3, s5xx: 290 }), endpoint({ agents: 90 }), endpoint({ s4xx: 0, ok: 300 })];
  assert.deepEqual(attackSignals(normal), []);
});

test("pocas trazas no bastan aunque representen muchos requests", () => {
  assert.deepEqual(attackSignals([endpoint({ samples: 5, total: 2500 })]), []);
});

test("separa a quien carga la dependencia de las víctimas", () => {
  const [slow] = slowDependencies([usage("api-pagos", 25000, 8500, 24, 1.2), usage("motor-cobros", 30000, 26000, 20, 0.6)]);
  assert.deepEqual(slow.loaded_by.map((l) => l.service), ["api-pagos"]);
  assert.deepEqual(slow.victims, ["motor-cobros"]);
});

test("es mixto cuando el servicio atacado carga la dependencia lenta", () => {
  const load = [usage("api-pagos", 25000, 8500, 24, 1.2), usage("motor-cobros", 30000, 26000, 20, 0.6)];
  assert.equal(triage([[endpoint()]], load).result, "mixto");
  assert.equal(triage([[endpoint()]], []).result, "ataque");
  assert.equal(triage([[]], load).result, "sin_senales_de_ataque");
});

test("un ataque de varios días se ve contra la semana anterior, sin repetirlo", () => {
  assert.equal(triage([[endpoint({ base: 290 })], [endpoint()]], []).attacks.length, 1);
  assert.equal(triage([[endpoint()], [endpoint()]], []).attacks.length, 1);
});

test("reconoce una línea base incompleta", () => {
  assert.equal(baselineComplete([endpoint(), endpoint(), endpoint({ base: 200 })]), false);
  assert.equal(baselineComplete([endpoint(), ...Array(9).fill(endpoint({ base: 200 }))]), true);
});
