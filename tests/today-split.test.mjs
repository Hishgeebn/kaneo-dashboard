// Run with `npm test`. The «Өнөөдөр» box shows today's decisions as big numbers by type (no pie chart).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chatbotDayAttribution, todaySplit } from "../src/lib/today.ts";

test("shows only staff and Azaa AI with the provided counts", () => {
  const rows = todaySplit({ staff: 2, ai: 1 });
  assert.deepEqual(rows.map((r) => [r.label, r.value]), [["Ажилтан", 2], ["Azaa AI", 1]]);
});

test("rejects the pie chart: the home header no longer renders TodayPie", () => {
  const header = readFileSync(new URL("../src/components/Header.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(header, /TodayPie/);
  assert.match(header, /todaySplit/);
});

const today = { date: "2026-12-03", arrived: 3, resolved: 2, rejected: 2 };
const daily = [today, { date: "2026-12-02", arrived: 3, resolved: 1, rejected: 0 }];

test("uses the weekly split when all resolutions in the week were by staff", () => {
  assert.deepEqual(chatbotDayAttribution(today, [{ resolved: 3, daily, ai: 0, staff: 3 }]), { ai: 0, staff: 2 });
});

test("keeps attribution unknown when period counts are ambiguous or do not match the daily totals", () => {
  assert.deepEqual(chatbotDayAttribution(today, [{ resolved: 3, daily, ai: 1, staff: 2 }]), { ai: null, staff: null });
  assert.deepEqual(chatbotDayAttribution(today, [{ resolved: 4, daily, ai: 0, staff: 4 }]), { ai: null, staff: null });
});

test("prefers reported daily counts when supplied", () => {
  assert.deepEqual(chatbotDayAttribution({ ...today, ai_resolved: 1, person_resolved: 1 }, []), { ai: 1, staff: 1 });
});
