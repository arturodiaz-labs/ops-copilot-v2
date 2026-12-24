import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";

const root = join(import.meta.dirname, "..", "src");
const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts")).map((f) => join(root, f));
const imports = new Map(files.map((file) => [file, [...readFileSync(file, "utf8").matchAll(/^import (?!type ).*from "(\..*\.ts)";$/gm)].map(([, path]) => resolve(dirname(file), path))]));

test("ningún archivo se importa a sí mismo a través de otros", () => {
  const visit = (file: string, path: string[]): void => {
    assert.ok(!path.includes(file), [...path, file].map((f) => f.slice(root.length + 1)).join(" -> "));
    if (done.has(file)) return;
    for (const next of imports.get(file)!) visit(next, [...path, file]);
    done.add(file);
  };
  const done = new Set<string>();
  for (const file of files) visit(file, []);
  assert.ok([...imports.values()].flat().length > 50);
});
