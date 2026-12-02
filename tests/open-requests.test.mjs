// Run with `npm test`. The home page's open-request list: pure maths, no network.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isClosedLate, isOverdue, openBoard } from "../src/lib/open-requests.ts";
import { paginate } from "../src/lib/tasks-progress.ts";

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

test("9 open rows make 2 pages of 8 and 1", () => {
  const board = openBoard(Array.from({ length: 9 }, (_, i) => req(i + 1)), null, NOW);
  assert.deepEqual(paginate(board.rows, 8).map((p) => p.length), [8, 1]);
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
