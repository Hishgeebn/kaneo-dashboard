import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chatbotDashboardSchema } from "../src/lib/chatbot/schema.ts";
import { requestCounts, staffRejectedTypes } from "../src/lib/request-counts.ts";

const fixture = JSON.parse(readFileSync(new URL("chatbot-dashboard.fixture.json", import.meta.url)));

test("excludes cancelled requests from the period total and preserves its open count", () => {
  const kaneo = { open: 14, resolved: 46, rejected: 6 };
  const counts = requestCounts(kaneo, fixture.totals, 1);
  assert.deepEqual(counts, { total: 75, resolved: 53, rejected: 7, cancelled: 1, open: 15 });
  assert.equal(counts.resolved + counts.rejected + counts.open, counts.total);
});

test("with Kaneo alone, all open requests in the selected period count toward its total", () => {
  assert.deepEqual(requestCounts({ open: 15, resolved: 53, rejected: 9 }), {
    total: 77, resolved: 53, rejected: 9, cancelled: 0, open: 15,
  });
});

test("refuses chatbot counts if closed outcomes exceed period arrivals", () => {
  const totals = { ...fixture.totals, arrived: 10 };
  assert.equal(chatbotDashboardSchema.safeParse({ ...fixture, totals }).success, false);
});

test("uses chatbot staff rejections in the total without changing its open count", () => {
  const chatbot = { ...fixture.totals, arrived: 86, rejected: 55, resolved: 9, cancelled: 7, open: 15 };
  const kaneo = { open: 0, rejected: 0, resolved: 0 };
  const counts = requestCounts(kaneo, chatbot, 6);
  assert.deepEqual(counts, { total: 30, resolved: 9, rejected: 6, cancelled: 7, open: 15 });
  assert.equal(counts.resolved + counts.rejected + counts.open, counts.total);
  assert.equal(requestCounts(kaneo, chatbot, 0).rejected, 0);
  assert.equal(requestCounts(kaneo, chatbot, null).total, null);
});

test("excludes chatbot types without confirmed staff counts when there are automatic rejections", () => {
  const bot = { ...fixture, by_type: [{ ...fixture.by_type[0], rejected: 3 }] };
  assert.deepEqual(staffRejectedTypes(bot, 1), []);
  const confirmed = { ...bot, by_type: [{ ...bot.by_type[0], staff_rejected: 1 }] };
  assert.equal(staffRejectedTypes(confirmed, 1)[0].value, 1);
});
