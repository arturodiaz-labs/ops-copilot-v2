import assert from "node:assert/strict";
import { test } from "node:test";
import { actors, attackSignals, baselineComplete, bypassSignals, slowDependencies, traversed, triage, type Endpoint, type Probe, type Usage } from "../src/triage.ts";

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

const probe = (change: Partial<Probe> = {}): Probe => ({ service: "login", kind: "bypass", status: "200", samples: 8, total: 8, routes: 3, ips: 2, client: "Navegador-Ficticio/131", examples: "/admin;/ /realms;/a /realms;/b", ...change });
const exposed = (service: string) => service === "login";

test("un bypass con pocas respuestas correctas en el login es un ataque, aunque el volumen no lo muestre", () => {
  const [found] = bypassSignals([probe(), probe({ status: "404", samples: 20, total: 20, client: "Otro/1.0" })], exposed);
  assert.deepEqual([found.ok, found.s4xx, found.total, found.client, found.confidence], [8, 20, 28, "Navegador-Ficticio/131", "media"]);
  const [pair] = bypassSignals([probe(), probe({ status: "404", samples: 5, total: 5 }), probe({ samples: 9, total: 9, client: "Otro/1.0" }), probe({ status: "401", client: "Rechazado/1.0" })], exposed);
  assert.deepEqual(actors(pair).map((a) => [a.client, a.total, a.ok]), [["Otro/1.0", 9, 9], ["Navegador-Ficticio/131", 13, 8]]);
  assert.equal(bypassSignals([probe({ samples: 3, routes: 1, examples: "/admin;/" }), probe({ samples: 2, routes: 1, examples: "/realms;/a" })], exposed).length, 1);
});

test("un bypass suelto, rechazado, en una web pública o de otro tipo no es un ataque", () => {
  const harmless = [probe({ samples: 1, routes: 1, examples: "/cuenta;/" }), probe({ samples: 9, routes: 1, examples: "/cuenta;/" }), probe({ status: "403" }), probe({ service: "web-publica" }), probe({ kind: "payload" }), probe({ samples: 1, total: 64 })];
  for (const row of harmless) assert.deepEqual(bypassSignals([row], exposed), []);
});

test("un path traversal con respuesta correcta es sospechoso en cualquier servicio", () => {
  const web = { service: "web-publica", samples: 1, total: 1, routes: 1 };
  assert.deepEqual(traversed([probe({ ...web, examples: "/ofertas/..%2f..%2fclientes" }), probe({ ...web, examples: "/%2E%2E/interno" })]), ["web-publica"]);
  assert.deepEqual(traversed([probe({ ...web, status: "404", examples: "/ofertas/..%2fclientes" }), probe({ ...web, examples: "/ofertas/%2f%2fotro.example" }), probe({ ...web, examples: "/cuentas;/" })]), []);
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
