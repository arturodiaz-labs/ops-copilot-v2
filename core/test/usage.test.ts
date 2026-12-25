import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Query, Telemetry } from "../src/telemetry/port.ts";

const home = mkdtempSync(join(tmpdir(), "tope-"));
process.env.OPS_COPILOT_HOME = home;
process.env.OPS_COPILOT_SESSION = "sesion-1";
const { cappedTelemetry, investigation } = await import("../src/usage.ts");
const end = 1000;
const spend = (...uses: [number, number][]) => {
  mkdirSync(join(home, "usage"), { recursive: true });
  writeFileSync(join(home, "usage", "sesion-1.jsonl"), uses.map(([at, gb]) => JSON.stringify({ at, source: "telemetría", operation: "raw", ms: 1, bytes: gb * 1e9 })).join("\n"));
};

test("el tope cuenta lo que se consultó después de la evidencia, no la evidencia", async () => {
  let asked = 0;
  const inner = { run: async () => (asked++, { rows: [], scanned_gb: 1, incomplete: false }), raw: async () => (asked++, { rows: [], scanned_gb: 1, incomplete: false }) } as unknown as Telemetry;
  const capped = cappedTelemetry(inner, 600);
  spend([end - 1, 900]);
  assert.equal(investigation(), undefined);
  await capped.run("health", {} as Query);

  mkdirSync(join(home, "evidence", "e1"), { recursive: true });
  writeFileSync(join(home, "evidence", "e1", "meta.json"), JSON.stringify({ gb: 900, session: "sesion-1", at: 1, end }));
  spend([end - 1, 900], [end + 1, 400], [end + 2, 199]);
  assert.deepEqual(investigation(), { reviewed: 900, spent: 599 });
  assert.equal(investigation("otra"), undefined);
  await capped.raw("x", { from: "", to: "" }, 50, 200);
  assert.equal(asked, 2);

  spend([end - 1, 900], [end + 1, 400], [end + 2, 200]);
  await assert.rejects(capped.run("health", {} as Query), /tope de 600 GB[\s\S]*qué quedó sin medir/);
  await assert.rejects(capped.raw("x", { from: "", to: "" }, 50, 200), /tope de 600 GB/);
  assert.equal(asked, 2);
});
