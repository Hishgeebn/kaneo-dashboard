// Run with `npm test`. People avatars on the /tasks TV: a stable identity tone and initials.
import assert from "node:assert/strict";
import { test } from "node:test";
import { initials, toneOf, TONE_COUNT, UNASSIGNED_KEY } from "../src/lib/tasks-progress.ts";

test("same key always gets the same tone", () => {
  const key = "3xl27GTr97kijuaYVl1m1SjnrA1REuN6";
  assert.equal(toneOf(key), toneOf(key));
  for (const k of ["a", "b", "u-bat", "u-sara", key]) {
    const t = toneOf(k);
    assert.ok(Number.isInteger(t) && t >= 1 && t <= TONE_COUNT, `${k} → ${t}`);
  }
  // Six different people do not all share one tone.
  assert.ok(new Set(["u1", "u2", "u3", "u4", "u5", "u6"].map(toneOf)).size > 1);
});

test("initials of a dotted name", () => {
  assert.equal(initials("Б.Түвшинжаргал"), "БТ");
  assert.equal(initials("Enkhzul.n"), "EN");
  assert.equal(initials("Хүсэл-Эрдэнэ"), "ХЭ");
  assert.equal(initials("Хишигбаяр"), "Х");
});

test("rejects Хариуцагчгүй: no tone", () => {
  assert.equal(toneOf(UNASSIGNED_KEY), null);
});

test('rejects empty name: "?"', () => {
  assert.equal(initials(""), "?");
  assert.equal(initials("  . "), "?");
});
