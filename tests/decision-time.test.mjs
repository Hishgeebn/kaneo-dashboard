import assert from "node:assert/strict";
import { test } from "node:test";
import { averageDecisionTime } from "../src/lib/decision-time.ts";

const request = (seconds, details = {}) => ({
  outcome: "resolved",
  createdAt: new Date(0),
  closedAt: new Date(seconds * 1000),
  durationKnown: true,
  ...details,
});

test("rounds after averaging exact elapsed time", () => {
  const result = averageDecisionTime([request(59), request(59), request(2)], null);
  assert.deepEqual(result, { average: "0ц 1мин", measured: 3, closed: 3 });
});

test("uses measured decisions and reports coverage across both sources", () => {
  const result = averageDecisionTime([
    request(3600),
    request(3600, { outcome: "rejected" }),
    request(0, { durationKnown: false }),
    request(-1),
    request(0, { closedAt: new Date(NaN) }),
    request(0, { outcome: "open" }),
  ], {
    decision_time: { avg_hours: 3, count: 1 },
    totals: { resolved: 2, rejected: 0 },
  });
  assert.deepEqual(result, { average: "1ц 40мин", measured: 3, closed: 7 });
});

test("returns no average when none of the closed requests have elapsed times", () => {
  const result = averageDecisionTime([request(0, { durationKnown: false })], null);
  assert.deepEqual(result, { average: null, measured: 0, closed: 1 });
});
