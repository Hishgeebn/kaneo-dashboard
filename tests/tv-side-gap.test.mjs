// Run with `npm test`. The TV has a touch frame that covers the left and right edges, so both TV pages
// keep a side gap (--spacing-tv-side in globals.css @theme, class px-tv-side, in vw so it is the same share of any screen).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const MIN_VW = 2; // ~2.8 cm on a 64-inch screen

/** The side gap in vw from globals.css text, or null when missing or not in vw. */
function sideGapVw(css) {
  const m = css.match(/--spacing-tv-side:\s*([\d.]+)vw/);
  return m ? Number(m[1]) : null;
}

test("both TV pages use px-tv-side, and it is at least 2vw", () => {
  const gap = sideGapVw(read("src/app/globals.css"));
  assert.ok(gap !== null && gap >= MIN_VW, `--spacing-tv-side is ${gap}vw`);
  assert.match(read("src/app/page.tsx"), /\bpx-tv-side\b/);
  assert.match(read("src/components/tv/TvShell.tsx"), /\bpx-tv-side\b/);
});

test("rejects a side gap that is missing, too small or not in vw", () => {
  assert.equal(sideGapVw(":root { color: red; }"), null);
  assert.equal(sideGapVw(":root { --spacing-tv-side: 40px; }"), null);
  assert.ok(sideGapVw(":root { --spacing-tv-side: 1vw; }") < MIN_VW);
});
