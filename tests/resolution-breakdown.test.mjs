import assert from "node:assert/strict";
import { test } from "node:test";
import { chatbotRuleRejections, resolutionBreakdown } from "../src/lib/resolution-breakdown.ts";

const ai = { closedBy: "ai", verifiedStaffClose: false };
const verifiedStaff = { closedBy: "staff", verifiedStaffClose: true };
const otherActor = { closedBy: "staff", verifiedStaffClose: false };
const chatbot = (resolved, decided_by, rejected = 0, rejection_reasons = []) => ({
  totals: { resolved, rejected }, decided_by, rejection_reasons,
});

test("combines verified resolutions across both sources", () => {
  const result = resolutionBreakdown([ai, verifiedStaff], true, chatbot(10, { ai_resolved: 4, person_resolved: 6 }));
  assert.deepEqual(result, { aiResolved: 5, staffResolved: 7, aiBreakdownComplete: true });
});

test("keeps staff unknown when the closer is a shared account or only auto/person totals exist", () => {
  const result = resolutionBreakdown([otherActor], false, chatbot(2, { auto: 7, person: 5 }));
  assert.deepEqual(result, { aiResolved: 0, staffResolved: null, aiBreakdownComplete: false });
});

test("does not treat every non-AI resolution as verified staff", () => {
  const result = resolutionBreakdown([ai, otherActor], true, chatbot(3, { ai_resolved: 1 }));
  assert.deepEqual(result, { aiResolved: 2, staffResolved: null, aiBreakdownComplete: true });
});

test("rejects inconsistent breakdowns and accepts known zero AI", () => {
  const invalid = resolutionBreakdown([], false, chatbot(2, { ai_resolved: 2, person_resolved: 2 }));
  assert.deepEqual(invalid, { aiResolved: 0, staffResolved: null, aiBreakdownComplete: false });
  const zero = resolutionBreakdown([verifiedStaff], false, chatbot(2, { person_resolved: 2 }));
  assert.deepEqual(zero, { aiResolved: 0, staffResolved: 3, aiBreakdownComplete: true });
});

test("derives only successful chatbot decisions without double-counting rejection reasons", () => {
  const bot = chatbot(9, { auto: 52, person: 10 }, 53, [
    { code: "staff", count: 6 },
    { code: "window", count: 40 },
    { code: "documents", count: 15 },
  ]);
  assert.deepEqual(resolutionBreakdown([], false, bot), {
    aiResolved: 5, staffResolved: 4, aiBreakdownComplete: true,
  });
});

test("distinguishes a verified zero AI from missing breakdown data", () => {
  const bot = chatbot(3, { auto: 9, person: 6 }, 12, [{ code: "staff", count: 3 }]);
  assert.deepEqual(resolutionBreakdown([], false, bot), {
    aiResolved: 0, staffResolved: 3, aiBreakdownComplete: true,
  });
});

test("keeps the split unknown if rejection attribution or decision totals cannot reconcile", () => {
  const variants = [
    chatbot(9, { auto: 52, person: 10 }, 53),
    chatbot(9, { auto: 52, person: 10 }, 53, [{ code: "staff", count: 12 }]),
    chatbot(9, { auto: 52, person: 10 }, 53, [{ code: "staff", count: 6 }, { code: "unknown", count: 1 }]),
    chatbot(9, { auto: 52, person: 8 }, 53, [{ code: "staff", count: 6 }]),
  ];
  for (const bot of variants) {
    assert.deepEqual(resolutionBreakdown([], false, bot), {
      aiResolved: 0, staffResolved: null, aiBreakdownComplete: false,
    });
  }
});

test("uses an explicit count if it disagrees with the derived split", () => {
  const bot = chatbot(9, { auto: 52, person: 10, ai_resolved: 6 }, 53, [{ code: "staff", count: 6 }]);
  assert.deepEqual(resolutionBreakdown([], false, bot), {
    aiResolved: 6, staffResolved: null, aiBreakdownComplete: true,
  });
});

test("counts rule refusals only from consistent rejection attribution", () => {
  const data = chatbot(9, { auto: 54, person: 10 }, 55, [{ code: "staff", count: 6 }]);
  assert.equal(chatbotRuleRejections(data), 49);
  assert.equal(chatbotRuleRejections({ ...data, rejection_reasons: [] }), null);
  assert.equal(chatbotRuleRejections({ ...data, decided_by: { auto: 48, person: 16 } }), null);
});
