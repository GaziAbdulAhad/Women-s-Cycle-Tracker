// The browser engine (js/cycle-engine.js) and the Apps Script e-mail job (cycleLengthFor_/nextPeriodFor_) must pick the SAME
// cycle length. Shared hand-checked vectors + a seeded fuzz test keep the two implementations from drifting apart.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { analyze } from "../js/cycle-engine.js";
import { createGas } from "./helpers/gas.js";

const gas = createGas("parity-secret-" + "p".repeat(40));
const gasLen = gas.run("cycleLengthFor_"), gasNext = gas.run("nextPeriodFor_");
const vectors = JSON.parse(fs.readFileSync(new URL("./vectors/cycle-vectors.json", import.meta.url), "utf8"));
const TODAY = "2035-01-01";
// lutealLength 8 only removes an unrelated "cycle too short for a 14-day luteal phase" check; it does not affect the next period.
const viaJs = (starts, def) => { const a = analyze(starts, { today: TODAY, defaultLength: def ?? null, lutealLength: 8 }); return { length: a.cycleLength, source: a.source, next: a.prediction.nextPeriod }; };
const viaGas = (starts, def) => JSON.parse(JSON.stringify({ ...gasLen(starts, def ?? ""), next: gasNext(starts, def ?? "") })); // JSON round-trip: result comes from another vm realm
const norm = (o) => ({ length: o.length, source: o.source, next: o.next });

for (const v of vectors) {
  test("vector: " + v.name, () => {
    assert.deepEqual(norm(viaJs(v.starts, v.userDefault)), v.expect, "browser engine");
    assert.deepEqual(norm(viaGas(v.starts, v.userDefault)), v.expect, "Apps Script");
  });
}
test("fuzz: 400 seeded random histories give identical results in both implementations", () => {
  let seed = 20261101;
  const rnd = (n) => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed % n; };
  const add = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  for (let i = 0; i < 400; i++) {
    const starts = [add("2024-01-01", rnd(60))];
    for (let k = rnd(9); k > 0; k--) starts.push(add(starts.at(-1), 15 + rnd(86))); // gaps 15..100 (91+ must be ignored)
    const def = rnd(3) === 0 ? null : 15 + rnd(76);
    const shuffled = [...starts].sort(() => rnd(3) - 1);
    assert.deepEqual(norm(viaGas(shuffled, def)), norm(viaJs(starts, def)), JSON.stringify({ starts, def }));
  }
});
test("e-mail reminder job uses the user's own typical cycle length", () => {
  assert.equal(gasNext(["2026-01-01"], 32), "2026-02-02");
  assert.equal(gasNext(["2026-01-01"], ""), "2026-01-29");
  assert.equal(gasNext([], 30), null);
});
