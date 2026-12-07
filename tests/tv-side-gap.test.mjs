// Run with `npm test`. The TV has a touch frame over its edges, so both TV pages («/», /tasks) keep about
// 3.5 cm free on every side of the office's 55-inch screen: --spacing-tv-side (vw, classes px-tv-side) and
// --spacing-tv-top (vh, classes py-tv-top) in dashboard.css @theme. 1em is then computed from what is left
// (min(0.94vw, 1.5965vh)), so the page still fits one screen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
// 55-inch 16:9 screen: 121.8 cm × 68.5 cm, so 3.5 cm ≈ 2.87vw ≈ 5.11vh.
const MIN_VW = 2.8;
const MIN_VH = 5.0;

/** A gap from dashboard.css text in the given unit, or null when missing or in another unit. */
function gap(css, name, unit) {
  const m = css.match(new RegExp(`--spacing-${name}:\\s*([\\d.]+)${unit}\\b`));
  return m ? Number(m[1]) : null;
}

/** The em formula that fits the space left inside the gaps. */
const emFor = (side, top) => `min(${(1 - (2 * side) / 100).toFixed(2)}vw, ${((1 - (2 * top) / 100) * 1.7778).toFixed(4)}vh)`;

test("both TV pages keep about 3.5 cm free on every side", () => {
  const css = read("src/app/dashboard.css");
  const side = gap(css, "tv-side", "vw");
  const top = gap(css, "tv-top", "vh");
  assert.ok(side !== null && side >= MIN_VW, `--spacing-tv-side is ${side}vw`);
  assert.ok(top !== null && top >= MIN_VH, `--spacing-tv-top is ${top}vh`);
  for (const file of ["src/app/page.tsx", "src/components/tv/TvShell.tsx"]) {
    assert.match(read(file), /\bpx-tv-side\b/, file);
    assert.match(read(file), /\bpy-tv-top\b/, file);
  }
});

test("1em on both TV pages is computed from the space inside the gaps", () => {
  const css = read("src/app/dashboard.css");
  const em = emFor(gap(css, "tv-side", "vw"), gap(css, "tv-top", "vh"));
  assert.equal(em, "min(0.94vw, 1.5965vh)");
  assert.ok(css.includes(`font-size: ${em}`), "dashboard.css .home-tv");
  assert.ok(read("src/components/tv/TvShell.tsx").includes(em), "TvShell");
});

test("rejects a gap that is missing, too small or in the wrong unit", () => {
  assert.equal(gap(":root { color: red; }", "tv-side", "vw"), null);
  assert.equal(gap(":root { --spacing-tv-side: 40px; }", "tv-side", "vw"), null);
  assert.equal(gap(":root { --spacing-tv-top: 2.5vw; }", "tv-top", "vh"), null);
  assert.ok(gap(":root { --spacing-tv-top: 1vh; }", "tv-top", "vh") < MIN_VH);
});

test("rejects a scale that ignores the gaps: min(1vw, 1.7778vh) is not the fitted formula", () => {
  assert.notEqual(emFor(2.9, 5.1), "min(1vw, 1.7778vh)");
  assert.equal(emFor(0, 0), "min(1.00vw, 1.7778vh)");
});
