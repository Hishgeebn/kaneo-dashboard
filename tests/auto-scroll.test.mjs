// Run with `npm test`. The auto-scrolling open list: pure maths, no browser.
import assert from "node:assert/strict";
import { test } from "node:test";
import { needsScroll, nextOffset, nextPage } from "../src/lib/auto-scroll.ts";

test("nextOffset moves one row in SCROLL_SECONDS_PER_ROW and wraps at the copy height", () => {
  // 64px rows, 3 s per row, 16 ms frames: 3000 ms of frames add up to one row
  let offset = 0;
  for (let t = 0; t < 3000; t += 20) offset = nextOffset(offset, 20, 64, 640, 3);
  assert.ok(Math.abs(offset - 64) < 1e-9, String(offset));
  assert.equal(nextOffset(639, 100, 64, 640, 3) < 639, true); // wrapped past the end
  assert.ok(Math.abs(nextOffset(639, 100, 64, 640, 3) - ((639 + 64 / 30) % 640)) < 1e-9);
});

test("needsScroll is true for a list taller than the view", () => {
  assert.equal(needsScroll(700, 600), true);
});

test("needsScroll is false when the list fits (and within 1px)", () => {
  assert.equal(needsScroll(600, 600), false);
  assert.equal(needsScroll(601, 600), false);
  assert.equal(needsScroll(602, 600), true);
});

test("nextPage steps whole rows and returns to top after the last page", () => {
  // view 300px, rows 64px -> 4 rows = 256px per page; list 640px
  assert.equal(nextPage(0, 300, 64, 640), 256);
  assert.equal(nextPage(256, 300, 64, 640), 512);
  assert.equal(nextPage(512, 300, 64, 640), 0);
});

test("rejects a long frame gap: a 5 s pause moves at most 100 ms of scroll", () => {
  assert.equal(nextOffset(0, 5000, 64, 640, 3), nextOffset(0, 100, 64, 640, 3));
  assert.ok(nextOffset(0, 5000, 64, 640, 3) < 3);
});

test("zero heights give offset 0, never NaN", () => {
  assert.equal(nextOffset(10, 16, 0, 640, 3), 0);
  assert.equal(nextOffset(10, 16, 64, 0, 3), 0);
  assert.equal(nextPage(10, 300, 0, 640), 0);
});

test("row taller than the view still advances one row", () => {
  assert.equal(nextPage(0, 40, 64, 640), 64);
});
