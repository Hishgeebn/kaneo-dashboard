// Run with `npm test`. The «Өнөөдөр» box shows today's decisions as big numbers by type (no pie chart).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { todaySplit } from "../src/lib/today.ts";

const labels = (rows) => rows.map((r) => r.label);

test("splits today into Ажилтан, Azaa AI and Шийдвэрлээгүй with the right counts", () => {
  const rows = todaySplit({ arrived: 5, staff: 2, ai: 1, chatbot: null });
  assert.deepEqual(labels(rows), ["Ажилтан", "Azaa AI", "Шийдвэрлээгүй"]);
  assert.deepEqual(rows.map((r) => r.value), [2, 1, 2]);
});

test("adds Чатбот before Шийдвэрлээгүй when the chatbot API answered", () => {
  const rows = todaySplit({ arrived: 6, staff: 1, ai: 1, chatbot: 3 });
  assert.deepEqual(labels(rows), ["Ажилтан", "Azaa AI", "Чатбот", "Шийдвэрлээгүй"]);
  assert.equal(rows.at(-1).value, 1);
});

test("rejects a negative Шийдвэрлээгүй: requests decided today may have arrived earlier", () => {
  const rows = todaySplit({ arrived: 1, staff: 3, ai: 0, chatbot: null });
  assert.equal(rows.at(-1).value, 0);
});

test("rejects the pie chart: the home header no longer renders TodayPie", () => {
  const header = readFileSync(new URL("../src/components/Header.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(header, /TodayPie/);
  assert.match(header, /todaySplit/);
});
