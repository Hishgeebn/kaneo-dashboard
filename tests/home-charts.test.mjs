// Run with `npm test`. The home page's chart maths: pure, no network.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { heroTiles, homeTiles, requestSplit, sumCheck, todayOf } from "../src/lib/home-charts.ts";

/** The real 1-month answer (2026-12-05): 96 arrived, 9 approved, 59 rejected (8 by staff), 7 cancelled. */
const FEED = JSON.parse(readFileSync(new URL("./chatbot-dashboard.fixture.json", import.meta.url), "utf8"));
const feed = (over) => ({ ...structuredClone(FEED), ...over });

const NOW = new Date("2026-12-02T04:00:00Z"); // 12:00 in Ulaanbaatar
const card = (over) => ({ outcome: "open", createdAt: new Date("2026-11-01T00:00:00Z"), closedAt: null, ...over });

test("todayOf counts today's created and closed cards", () => {
  const cards = [
    card({ createdAt: new Date("2026-12-01T17:00:00Z") }), // 01:00 UB today
    card({ outcome: "resolved", closedAt: new Date("2026-12-02T02:00:00Z") }),
    card({ outcome: "rejected", closedAt: new Date("2026-12-02T03:00:00Z") }),
  ];
  assert.deepEqual(todayOf(cards, NOW), { arrived: 1, resolved: 1, rejected: 1 });
});

test("rejects yesterday's card", () => {
  const cards = [
    card({ createdAt: new Date("2026-12-01T15:00:00Z") }), // 23:00 UB yesterday
    card({ outcome: "resolved", closedAt: new Date("2026-12-01T15:59:00Z") }), // 23:59 UB yesterday
  ];
  assert.deepEqual(todayOf(cards, NOW), { arrived: 0, resolved: 0, rejected: 0 });
});

test("tiles: the chatbot totals with rule refusals left out", () => {
  const t = homeTiles(FEED);
  assert.deepEqual(t, { arrived: 45, approved: 9, rejected: 8, staffRejected: 8, ruleRejected: 51, cancelled: 7, ai: 7, person: 10 });
  assert.equal(t.ai + t.person, t.approved + t.rejected); // 17 шийдвэр
  assert.equal(sumCheck(FEED), null);
});

test("Ирсэн leaves out rule refusals and adds up: approved + rejected + cancelled + open", () => {
  const t = homeTiles(FEED); // 96 arrived, 51 refused by a rule at once
  assert.equal(t.arrived, FEED.totals.arrived - 51);
  assert.equal(t.approved + t.rejected + t.cancelled + FEED.totals.open, t.arrived); // 9 + 8 + 7 + 21 = 45
});

test("rejects leaving out rule refusals when they do not add up (counts as sent)", () => {
  const bad = homeTiles(feed({ rejection_reasons: [{ code: "staff", label: "Ажилтан", count: 60 }] }));
  assert.equal(bad.arrived, 96); // unreliable split: nothing is subtracted
  assert.equal(bad.rejected, 59);
});

test("rejects a feed where decided_by does not add up to resolved + rejected", () => {
  assert.match(sumCheck(feed({ decided_by: { auto: 58, person: 11 } })), /Azaa AI \+ ажилтан 69 ≠ зөвшөөрсөн \+ татгалзсан 68/);
  assert.match(sumCheck(feed({ decision_time: { ...FEED.decision_time, count: 67 } })), /67 ≠ 68/);
});

test("staff rejections equal staff + parent + consent_lapsed reason counts", () => {
  const reasons = [
    { code: "debt", label: "Төлбөрийн өртэй", count: 40 },
    { code: "staff", label: "Ажилтан", count: 3 },
    { code: "parent", label: "Эцэг эх", count: 2 },
    { code: "consent_lapsed", label: "Зөвшөөрөл", count: 1 },
  ];
  const t = homeTiles(feed({ rejection_reasons: reasons }));
  assert.equal(t.staffRejected, 6); // debt is a rule, not a person
  assert.equal(t.ruleRejected, 59 - 6);
});

test("rejects negative rule refusals", () => {
  const bad = feed({ rejection_reasons: [{ code: "staff", label: "Ажилтан", count: 60 }] });
  assert.equal(homeTiles(bad).ruleRejected, -1);
  assert.match(sumCheck(bad), /ажилтны татгалзал 60 > татгалзсан 59/);
});

test("daily arrivals add up to totals.arrived", () => {
  assert.equal(FEED.daily.reduce((n, d) => n + d.arrived, 0), FEED.totals.arrived);
  assert.equal(FEED.by_type.reduce((n, t) => n + t.arrived, 0), FEED.totals.arrived);
  assert.ok(FEED.overdue.open.length <= FEED.totals.overdue_open);
});

test("rejects a daily series that over-counts arrivals", () => {
  const daily = FEED.daily.map((d, i) => (i === 0 ? { ...d, arrived: d.arrived + 1 } : d));
  assert.match(sumCheck(feed({ daily })), /өдөр бүрийн ирсэн 97 ≠ ирсэн 96/);
  const types = FEED.by_type.map((t, i) => (i === 0 ? { ...t, arrived: t.arrived - 1 } : t));
  assert.match(sumCheck(feed({ by_type: types })), /төрлөөр ирсэн 95 ≠ ирсэн 96/);
  const late = { ...FEED.overdue, open: [...FEED.overdue.open, ...FEED.overdue.open, ...FEED.overdue.open] };
  assert.match(sumCheck(feed({ overdue: late })), /хоцорсон жагсаалт 3 > хоцорсон 2/);
});

test("hero tiles: Татгалзсан = staff refusals + cancellations, and Ирсэн = Зөвшөөрсөн + Татгалзсан + Шийдвэрлээгүй", () => {
  const t = heroTiles(homeTiles(FEED), FEED.totals.open);
  assert.deepEqual(t, { arrived: 45, approved: 9, rejected: 15, open: 21 }); // 8 by staff + 7 cancelled
  assert.equal(t.approved + t.rejected + t.open, t.arrived);
});

test("hero tiles never count rule refusals in Татгалзсан, and a missing cancelled count adds nothing", () => {
  const t = heroTiles(homeTiles(FEED), FEED.totals.open);
  assert.notEqual(t.rejected, FEED.totals.rejected + FEED.totals.cancelled); // 59 + 7 would include the 51 rule refusals
  assert.equal(heroTiles({ arrived: 5, approved: 2, rejected: 1, cancelled: null }, 2).rejected, 1);
});

test("request split adds up to Ирсэн: AI + ажилтан + зөвшөөрөл ирээгүй + цуцалсан + шийдвэрлээгүй", () => {
  const split = requestSplit(FEED, FEED.totals.open);
  assert.deepEqual(split.parts.map((p) => [p.key, p.count]), [["ai", 6], ["person", 10], ["lapsed", 1], ["cancelled", 7], ["open", 21]]);
  assert.equal(split.total, homeTiles(FEED).arrived); // 45
  assert.equal(split.ruleRejected, 51);
});

test("rejects counting a lapsed consent as an Azaa AI decision, and rule refusals anywhere in the split", () => {
  const split = requestSplit(FEED, FEED.totals.open);
  assert.equal(split.parts.find((p) => p.key === "ai").count, homeTiles(FEED).ai - 1); // the 1 lapsed moved out
  assert.ok(!split.parts.some((p) => p.count === 51));
  // more lapsed than Azaa AI decisions cannot be right: nothing moves, never a negative count
  const odd = requestSplit(feed({ rejection_reasons: FEED.rejection_reasons.map((r) => (r.code === "consent_lapsed" ? { ...r, count: 99 } : r)) }), 0);
  assert.ok(odd.parts.every((p) => p.count >= 0));
});
