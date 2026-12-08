// Run with `npm test`. The home page's chart maths: pure, no network.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
import { decidedShare, flowSeries, heroTiles, weeklyFlow, homeTiles, peakIndex, sumCheck, todayOf } from "../src/lib/home-charts.ts";

/** The real 1-month answer (2026-12-05): 96 arrived, 9 approved, 59 rejected (8 by staff), 7 cancelled. */
const FEED = JSON.parse(readFileSync(new URL("./chatbot-dashboard.fixture.json", import.meta.url), "utf8"));
const feed = (over) => ({ ...structuredClone(FEED), ...over });

const day = (date, arrived, resolved = 0, rejected = 0) => ({ date, arrived, resolved, rejected });
// Sun 11-29, Mon 11-30, Tue 12-01, Wed 12-02 (Ulaanbaatar calendar days)
const DAILY = [day("2026-11-29", 2, 1, 0), day("2026-11-30", 3, 0, 2), day("2026-12-01", 0), day("2026-12-02", 5, 1, 1)];

test("buckets 7d by day, and 1m and 6m by Mon–Sun week", () => {
  assert.deepEqual(flowSeries(DAILY, "7d").map((b) => b.label), ["11/29", "11/30", "12/01", "12/02"]);
  for (const period of ["1m", "6m"]) {
    const weeks = flowSeries(DAILY, period);
    assert.deepEqual(weeks.map((b) => b.label), ["11/23", "11/30"]); // Sunday 11-29 closes the week of Monday 11-23
    assert.deepEqual(weeks.map((b) => b.arrived), [2, 8]);
  }
  assert.deepEqual([weeklyFlow("7d"), weeklyFlow("1m"), weeklyFlow("6m")], [false, true, true]);
  assert.match(read("src/app/page.tsx"), /weekly=\{weeklyFlow\(data\.period\)\}/);
});

test("rejects day bars for 1m: no week has more bars than one, and weekly totals equal the daily sums", () => {
  const days = flowSeries(DAILY, "7d");
  const weeks = flowSeries(DAILY, "1m");
  assert.notEqual(weeks.length, days.length);
  assert.equal(weeks.reduce((s, b) => s + b.arrived, 0), days.reduce((s, b) => s + b.arrived, 0));
  assert.equal(weeks.reduce((s, b) => s + b.decided, 0), days.reduce((s, b) => s + b.decided, 0));
});

test("decided equals resolved plus rejected", () => {
  assert.deepEqual(flowSeries(DAILY, "7d").map((b) => b.decided), [1, 2, 0, 2]);
  assert.deepEqual(flowSeries(DAILY, "6m").map((b) => b.decided), [1, 4]);
});

test("rejects an empty daily list: empty series, no NaN", () => {
  assert.deepEqual(flowSeries([], "1m"), []);
  assert.deepEqual(flowSeries([], "6m"), []);
});

test("decidedShare gives 85/15 for 58/10", () => {
  assert.deepEqual(decidedShare({ auto: 58, person: 10 }), { aiPct: 85, personPct: 15, total: 68 });
  const odd = decidedShare({ auto: 1, person: 2 }); // 33.3 / 66.7 still adds up to 100
  assert.equal(odd.aiPct + odd.personPct, 100);
});

test("rejects zero decisions: null", () => {
  assert.equal(decidedShare({ auto: 0, person: 0 }), null);
});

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

test("tiles: approved + rejected equals the decided total shown in «Хэн шийдсэн бэ?»", () => {
  const t = homeTiles(FEED);
  assert.deepEqual(t, { arrived: 45, approved: 9, rejected: 8, staffRejected: 8, ruleRejected: 51, cancelled: 7, ai: 7, person: 10 });
  assert.equal(t.approved + t.rejected, decidedShare({ auto: t.ai, person: t.person }).total); // 17 шийдвэр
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

test("peakIndex marks the busiest bucket, the later one on a tie", () => {
  assert.equal(peakIndex(flowSeries(DAILY, "7d")), 3); // 12/02 with 5 arrived
  const tie = [{ label: "a", arrived: 4, decided: 0 }, { label: "b", arrived: 4, decided: 9 }, { label: "c", arrived: 1, decided: 0 }];
  assert.equal(peakIndex(tie), 1);
});

test("rejects an empty or all-zero series: peakIndex is -1 (no label)", () => {
  assert.equal(peakIndex([]), -1);
  assert.equal(peakIndex(flowSeries([day("2026-12-01", 0)], "1m")), -1);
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
