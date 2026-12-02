// Run with `npm test`. The home page's open-request list: pure maths, no network.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isClosedLate, isOverdue, openBoard, openByWeek } from "../src/lib/open-requests.ts";

const NOW = new Date("2026-12-02T04:00:00Z"); // 12:00 in Ulaanbaatar
const days = (n) => new Date(NOW.getTime() + n * 86_400_000);

const NAME = "Мөнхбаяр Уянга";
const CODE = "B26FM1005";

/** A Kaneo request; the title carries a student name and code, like the real ones. */
const req = (number, over = {}) => ({
  project: "REQ",
  number,
  title: `№${number} Төлбөрийн тодорхойлолт — ${NAME} (${CODE})`,
  status: "Шалгаж байна",
  assignee: "Бат",
  type: "Төлбөрийн тодорхойлолт",
  outcome: "open",
  rejectReasons: [],
  createdAt: days(-10),
  closedAt: null,
  durationKnown: true,
  dueAt: days(3),
  closedBy: null,
  ...over,
});

const late = (id, daysLate, over = {}) => ({
  request_id: id,
  number: "12",
  title: "Тодорхойлолт",
  office: "Сургалтын алба",
  due: days(-daysLate).toISOString(),
  days_late: daysLate,
  ...over,
});

const bot = (over = {}, lateList = []) => ({
  totals: { arrived: 0, resolved: 0, rejected: 0, cancelled: 0, open: lateList.length, overdue_open: lateList.length, closed_late: 0, ...over },
  overdue: { open: lateList, by_office: [] },
});

test("lists most overdue first, then nearest due, requests without a due date last", () => {
  const board = openBoard(
    [req(1, { dueAt: null }), req(2, { dueAt: days(5) }), req(3, { dueAt: days(-4) }), req(4, { dueAt: days(1) }), req(5, { dueAt: days(-1) })],
    null,
    NOW,
  );
  assert.deepEqual(board.rows.map((r) => r.number), [3, 5, 4, 2, 1]);
  assert.equal(board.rows[0].dueText, "4 хоног хэтэрсэн");
  assert.equal(board.rows[4].dueText, "Хугацаагүй");
});

test("adds chatbot late requests in due order and counts chatbot backlog in total and overdue", () => {
  const b = bot({ open: 10, overdue_open: 2 }, [late(7, 5), late(9, 2)]);
  const board = openBoard([req(1, { dueAt: days(-3) }), req(2)], b, NOW);
  assert.deepEqual(board.rows.map((r) => r.key), ["bot-7", `1-${days(-10).getTime()}`, "bot-9", `2-${days(-10).getTime()}`]);
  assert.equal(board.total, 12); // 2 Kaneo + 10 chatbot
  assert.equal(board.overdue, 3); // 1 Kaneo + 2 chatbot
  const first = board.rows[0];
  assert.equal(first.type, "№12 Тодорхойлолт");
  assert.equal(first.office, "Сургалтын алба");
  assert.equal(first.assignee, null);
  assert.equal(first.status, "Чатбот");
  assert.equal(first.dueText, "5 хоног хэтэрсэн");
});

test("due later today is not overdue, one minute past due is", () => {
  const todayLater = openBoard([req(1, { dueAt: new Date(NOW.getTime() + 3 * 3_600_000) })], null, NOW);
  assert.equal(todayLater.overdue, 0);
  assert.equal(todayLater.rows[0].dueText, "Өнөөдөр дуусна");
  const justPast = openBoard([req(1, { dueAt: new Date(NOW.getTime() - 60_000) })], null, NOW);
  assert.equal(justPast.overdue, 1);
  assert.equal(justPast.rows[0].dueText, "1 хоног хэтэрсэн"); // at least 1
});

test("empty backlog gives total 0, overdue 0, no rows", () => {
  const board = openBoard([], null, NOW);
  assert.deepEqual(board, { total: 0, overdue: 0, rows: [], unlisted: 0 });
});

test("leaves out resolved and rejected requests from rows and total", () => {
  const board = openBoard([req(1), req(2, { outcome: "resolved", closedAt: days(-1) }), req(3, { outcome: "rejected", closedAt: days(-1) })], null, NOW);
  assert.deepEqual(board.rows.map((r) => r.number), [1]);
  assert.equal(board.total, 1);
});

test("never invents rows for chatbot requests that are not late: they count as unlisted", () => {
  const board = openBoard([req(1)], bot({ open: 6, overdue_open: 1 }, [late(7, 2)]), NOW);
  assert.equal(board.rows.length, 2);
  assert.equal(board.total, 7);
  assert.equal(board.unlisted, 5);
});

test("without the chatbot API, total equals Kaneo rows and unlisted is 0", () => {
  const board = openBoard([req(1), req(2)], null, NOW);
  assert.equal(board.total, board.rows.length);
  assert.equal(board.unlisted, 0);
});

test("a closed-but-late request does not raise open overdue", () => {
  const closedLate = req(1, { outcome: "resolved", dueAt: days(-5), closedAt: days(-2) });
  const board = openBoard([closedLate], bot({ closed_late: 4 }), NOW);
  assert.equal(board.overdue, 0);
  assert.equal(board.total, 0);
  assert.equal(isOverdue(closedLate, NOW), true); // late, but it is not in the open list
});

test("rows never carry the student name or student code", () => {
  const board = openBoard([req(1), req(2, { dueAt: days(-2) })], bot({ open: 1 }, [late(7, 3)]), NOW);
  const text = JSON.stringify(board);
  assert.ok(board.rows.length > 0);
  assert.ok(!text.includes(NAME) && !text.includes("Уянга") && !text.includes(CODE), text);
  for (const row of board.rows) assert.ok(!("who" in row) && !("student" in row));
});

test("kpi closedLate counts only requests closed after their due date", () => {
  assert.equal(isClosedLate(req(1, { outcome: "resolved", dueAt: days(-5), closedAt: days(-2) })), true);
  assert.equal(isClosedLate(req(2, { outcome: "resolved", dueAt: days(-2), closedAt: days(-5) })), false); // on time
  assert.equal(isClosedLate(req(3, { dueAt: days(-5) })), false); // still open: not closed late
  assert.equal(isClosedLate(req(4, { outcome: "resolved", dueAt: null, closedAt: days(-1) })), false); // no due date
});

// ---- openByWeek: NOW is Wednesday 2026-12-02 (Ulaanbaatar). Weeks run Monday to Sunday. ----
const at = (iso) => new Date(iso); // UTC instants; Ulaanbaatar is UTC+8
// Week ends (Sunday 23:59:59.999 UB): 11-29 (1 back), 11-22, 11-15, 11-08, ...
const WEEK_BACK = (n) => new Date(NOW.getTime() - n * 7 * 86_400_000);
const botWeeks = (open, daily, extra = {}) => ({ ...bot({ open, ...extra }), daily });
const day = (date, arrived, resolved = 0, rejected = 0) => ({ date, arrived, resolved, rejected });

test("last week bar equals openBoard total for Kaneo plus chatbot", () => {
  const b = botWeeks(10, [day("2026-10-01", 0), day("2026-12-01", 3, 1, 0)]);
  const reqs = [req(1), req(2, { createdAt: days(-1) })];
  const weeks = openByWeek(reqs, b, NOW);
  assert.equal(weeks.at(-1).open, openBoard(reqs, b, NOW).total);
  assert.equal(weeks.at(-1).current, true);
  assert.equal(weeks.at(-1).label, "Энэ 7 хоног");
  assert.equal(weeks.length, 8);
  assert.equal(weeks[0].label, "10/12"); // oldest week starts Monday 10-12
});

test("card created in week 3 and closed in week 5 counts in weeks 3 and 4 only", () => {
  // weeks are numbered 1..8 oldest first: week n starts Monday 2026-10-12 + 7(n-1) days
  const created = at("2026-10-28T04:00:00Z"); // week 3 (10-26..11-01)
  const closed = at("2026-11-11T04:00:00Z"); // week 5 (11-09..11-15)
  const weeks = openByWeek([req(1, { createdAt: created, outcome: "resolved", closedAt: closed })], null, NOW);
  assert.deepEqual(weeks.map((w) => w.open), [0, 0, 1, 1, 0, 0, 0, 0]);
});

test("chatbot backlog goes back by daily arrived minus resolved minus rejected", () => {
  // open now 10; since Sunday 11-29: 12-01 had +4 -1 -1 = +2, 12-02 had +1 => 3 more now than at last week's end
  const daily = [day("2026-10-01", 0), day("2026-11-30", 0), day("2026-12-01", 4, 1, 1), day("2026-12-02", 1)];
  const weeks = openByWeek([], botWeeks(10, daily), NOW);
  assert.equal(weeks.at(-1).open, 10);
  assert.equal(weeks.at(-2).open, 7);
});

test("card created Monday 00:30 Ulaanbaatar (Sunday UTC) belongs to the new week", () => {
  const created = at("2026-11-29T16:30:00Z"); // Mon 2026-11-30 00:30 UB
  const weeks = openByWeek([req(1, { createdAt: created })], null, NOW);
  assert.equal(weeks.at(-1).open, 1);
  assert.equal(weeks.at(-2).open, 0);
});

test("does not count a card closed before the week end", () => {
  const weeks = openByWeek([req(1, { createdAt: WEEK_BACK(3), outcome: "resolved", closedAt: WEEK_BACK(2) })], null, NOW);
  assert.equal(weeks.at(-1).open, 0);
  assert.equal(weeks.at(-2).open, 0);
});

test("does not count a card created after the week end", () => {
  const weeks = openByWeek([req(1, { createdAt: days(-1) })], null, NOW);
  assert.equal(weeks.at(-2).open, 0);
  assert.equal(weeks.at(-1).open, 1);
});

test("drops weeks the chatbot daily history does not cover instead of guessing", () => {
  const weeks = openByWeek([], botWeeks(5, [day("2026-11-20", 0), day("2026-12-01", 1)]), NOW);
  // history starts Fri 11-20: week ending 11-22 is covered, the one ending 11-15 is not
  assert.deepEqual(weeks.map((w) => w.label), ["11/16", "11/23", "Энэ 7 хоног"]);
  assert.deepEqual(openByWeek([], botWeeks(5, []), NOW).map((w) => w.label), ["Энэ 7 хоног"]);
});

test("chatbot week never goes below zero", () => {
  const weeks = openByWeek([], botWeeks(1, [day("2026-10-01", 0), day("2026-12-01", 0, 9, 0)]), NOW);
  assert.ok(weeks.every((w) => w.open >= 0));
  assert.equal(weeks.at(-2).open, 10);
});

test("chatbot cards in shown plus null history do not double count", () => {
  const shown = [req(1, { project: "chatbot" }), req(2, { project: "chatbot", createdAt: days(-1) })];
  const weeks = openByWeek(shown, null, NOW);
  assert.equal(weeks.at(-1).open, openBoard(shown, null, NOW).total);
});
