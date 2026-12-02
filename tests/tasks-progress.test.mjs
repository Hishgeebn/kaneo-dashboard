// Run with `npm test`. Pure aggregation only: no Kaneo calls.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assigneeOptions,
  buildTaskProgress,
  lateTasks,
  paginate,
  unassignedLast,
  toTaskItems,
  UNASSIGNED_KEY,
  UNASSIGNED_LABEL,
  UNKNOWN_ASSIGNEE_LABEL,
} from "../src/lib/tasks-progress.ts";

const NOW = new Date("2026-12-02T04:00:00Z");
const PAST = "2026-11-20T10:00:00.000Z";
const FUTURE = "2026-12-20T10:00:00.000Z";

const members = [
  { id: "u-bat", name: "Бат" },
  { id: "u-sara", name: "Сараа" },
];

// Project A: the final column has a custom slug. Project B: the usual "done".
const cols = (finalSlug) => [
  { id: "to-do", name: "Ирсэн", isFinal: false },
  { id: "in-progress", name: "Хийгдэж байна", isFinal: false },
  { id: finalSlug, name: "Дууссан", isFinal: true },
];
const task = (id, status, userId, dueDate = null, extra = {}) => ({
  id, title: `Ажил ${id}`, number: Number(id.replace(/\D/g, "")) || null, status, userId, dueDate, ...extra,
});

const projects = () => [
  {
    id: "pA", name: "Хөгжүүлэлт", columns: cols("үндсэн-ажил-дууссан"),
    tasks: [
      task("a1", "үндсэн-ажил-дууссан", "u-bat", PAST), // done (past due date does not matter)
      task("a2", "to-do", "u-bat", PAST), // open + overdue
      task("a3", "in-progress", "u-sara", FUTURE), // open, not overdue
      task("a4", "to-do", null), // unassigned
    ],
  },
  {
    id: "pB", name: "ИТСБ", columns: cols("done"),
    tasks: [
      task("b1", "done", "u-sara"),
      task("b2", "done", "u-bat"),
      task("b3", "in-progress", "u-sara", PAST), // open + overdue
    ],
  },
];

test("counts done, open, percent and overdue per project and per person (done = final column)", () => {
  const p = buildTaskProgress(projects(), members, NOW);

  assert.deepEqual(p.summary, { total: 7, done: 3, open: 4, percent: 43, overdue: 2 });

  const A = p.byProject.find((r) => r.id === "pA");
  assert.deepEqual([A.total, A.done, A.open, A.percent, A.overdue], [4, 1, 3, 25, 1]);
  const B = p.byProject.find((r) => r.id === "pB");
  assert.deepEqual([B.total, B.done, B.open, B.percent, B.overdue], [3, 2, 1, 67, 1]);

  const bat = p.byAssignee.find((r) => r.key === "u-bat");
  assert.equal(bat.name, "Бат");
  assert.deepEqual([bat.total, bat.done, bat.open, bat.percent, bat.overdue], [3, 2, 1, 67, 1]);
  const sara = p.byAssignee.find((r) => r.key === "u-sara");
  assert.deepEqual([sara.total, sara.done, sara.open, sara.percent, sara.overdue], [3, 1, 2, 33, 1]);
  const none = p.byAssignee.find((r) => r.key === UNASSIGNED_KEY);
  assert.equal(none.name, UNASSIGNED_LABEL);
  assert.deepEqual([none.total, none.done, none.open, none.percent], [1, 0, 1, 0]);

  // open first (overdue before not overdue), done tasks kept apart
  assert.deepEqual(sara.openTasks.map((t) => t.id), ["b3", "a3"]);
  assert.deepEqual(sara.doneTasks.map((t) => t.id), ["b1"]);
  assert.equal(sara.openTasks[0].columnName, "Хийгдэж байна");
  assert.equal(sara.openTasks[0].projectName, "ИТСБ");
  // people sorted by open count, most first
  assert.deepEqual(p.byAssignee.map((r) => r.open), [2, 1, 1]);
});

test("filters by project and by person (and by «Хариуцагчгүй»)", () => {
  const byProject = buildTaskProgress(projects(), members, NOW, { projectId: "pB" });
  assert.equal(byProject.summary.total, 3);
  assert.deepEqual(byProject.byProject.map((r) => r.id), ["pB"]);

  const byPerson = buildTaskProgress(projects(), members, NOW, { assignee: "u-bat" });
  assert.equal(byPerson.summary.total, 3);
  assert.deepEqual(byPerson.byAssignee.map((r) => r.key), ["u-bat"]);

  const nobody = buildTaskProgress(projects(), members, NOW, { assignee: UNASSIGNED_KEY });
  assert.deepEqual([nobody.summary.total, nobody.byAssignee[0].name], [1, UNASSIGNED_LABEL]);
});

test("a task in a non-final column is never done, even if its slug or column name says done", () => {
  const trap = [{
    id: "p", name: "P",
    columns: [
      { id: "done", name: "Done", isFinal: false }, // looks final, is not
      { id: "closed", name: "Ирсэн", isFinal: true }, // looks open, is final
    ],
    tasks: [task("t1", "done", "u-bat", PAST), task("t2", "closed", "u-bat", PAST)],
  }];
  const p = buildTaskProgress(trap, members, NOW);
  const items = toTaskItems(trap, members, NOW);
  assert.equal(items.find((t) => t.id === "t1").done, false);
  assert.equal(items.find((t) => t.id === "t2").done, true);
  assert.deepEqual([p.summary.done, p.summary.open, p.summary.overdue], [1, 1, 1]);
});

test("a task whose column is not on the board stays open instead of crashing", () => {
  const p = buildTaskProgress(
    [{ id: "p", name: "P", columns: cols("done"), tasks: [task("t1", "deleted-column", "u-bat")] }],
    members,
    NOW,
  );
  assert.equal(p.summary.open, 1);
  assert.equal(p.byAssignee[0].openTasks[0].columnName, "deleted-column");
});

test("archived tasks are not counted", () => {
  const withArchived = projects();
  withArchived[0].tasks.push(task("a9", "archived", "u-bat", PAST), task("a10", "archived", null));
  const p = buildTaskProgress(withArchived, members, NOW);
  assert.deepEqual(p.summary, buildTaskProgress(projects(), members, NOW).summary);
  assert.equal(p.byAssignee.find((r) => r.key === "u-bat").total, 3);
});

test("a task assigned to someone who is not a member does not crash and is not given to a member", () => {
  const stray = projects();
  stray[0].tasks.push(task("a7", "to-do", "u-gone"), task("a8", "to-do", "u-gone2", null, { assigneeName: "Хуучин Ажилтан" }));
  const p = buildTaskProgress(stray, members, NOW);

  assert.equal(p.summary.total, 9); // still counted
  const gone = p.byAssignee.find((r) => r.key === "u-gone");
  assert.equal(gone.name, UNKNOWN_ASSIGNEE_LABEL);
  assert.equal(gone.total, 1);
  assert.equal(p.byAssignee.find((r) => r.key === "u-gone2").name, "Хуучин Ажилтан");
  assert.equal(p.byAssignee.find((r) => r.key === UNASSIGNED_KEY).total, 1); // only the truly unassigned one
  assert.equal(p.byAssignee.find((r) => r.key === "u-bat").total, 3);
  // the filter offers them too, so their card can be opened
  const keys = assigneeOptions(members, toTaskItems(stray, members, NOW)).map((o) => o.key);
  assert.ok(keys.includes("u-gone") && keys.includes("u-gone2") && keys.includes("u-bat"));
  assert.equal(keys.at(-1), UNASSIGNED_KEY);
});

test("a due date in the future, or on a done task, is not overdue; a bad date is ignored", () => {
  const p = [{
    id: "p", name: "P", columns: cols("done"),
    tasks: [
      task("t1", "to-do", "u-bat", FUTURE), // future
      task("t2", "done", "u-bat", PAST), // done
      task("t3", "to-do", "u-bat", "not a date"), // garbage
      task("t4", "to-do", "u-bat", null), // no date
      task("t5", "to-do", "u-bat", NOW.toISOString()), // due exactly now: not yet before now
    ],
  }];
  const r = buildTaskProgress(p, members, NOW);
  assert.equal(r.summary.overdue, 0);
  assert.equal(r.summary.total, 5);
  assert.equal(toTaskItems(p, members, NOW).find((t) => t.id === "t3").dueDate, null);
});

test("no projects, no tasks or a filter that matches nothing gives zeros and 0%, never NaN", () => {
  const zero = { total: 0, done: 0, open: 0, percent: 0, overdue: 0 };
  for (const r of [
    buildTaskProgress([], [], NOW),
    buildTaskProgress([{ id: "p", name: "P", columns: [], tasks: [] }], members, NOW),
    buildTaskProgress(projects(), members, NOW, { projectId: "no-such-project" }),
  ]) {
    assert.deepEqual(r.summary, zero);
    assert.deepEqual(r.byProject, []);
    assert.deepEqual(r.byAssignee, []);
  }
});

test("due soon: open work due within 72 hours is flagged, late, far, done and undated work is not", () => {
  const hours = (h) => new Date(NOW.getTime() + h * 3_600_000).toISOString();
  const p = [{
    id: "p", name: "P", columns: cols("done"),
    tasks: [
      task("t1", "to-do", "u-bat", hours(24)), // soon
      task("t2", "to-do", "u-bat", hours(72)), // soon (edge)
      task("t3", "to-do", "u-bat", hours(73)), // far
      task("t4", "to-do", "u-bat", hours(-1)), // late, not "soon"
      task("t5", "done", "u-bat", hours(24)), // done
      task("t6", "to-do", "u-bat", null), // no date
    ],
  }];
  const soon = toTaskItems(p, members, NOW).filter((t) => t.dueSoon).map((t) => t.id);
  assert.deepEqual(soon, ["t1", "t2"]);
});

test("paginate: 11 people at 4×2 per screen make a page of 8 and a page of 3, in order", () => {
  const people = Array.from({ length: 11 }, (_, i) => i + 1);
  const pages = paginate(people, 4 * 2);
  assert.deepEqual(pages.map((x) => x.length), [8, 3]);
  assert.deepEqual(pages.flat(), people);
  assert.deepEqual(paginate([1, 2, 3, 4], 4).length, 1); // exactly one full page, no empty extra page
});

test("paginate: no items gives one empty page, and a bad page size counts as 1 without looping", () => {
  assert.deepEqual(paginate([], 8), [[]]);
  assert.deepEqual(paginate([], 0), [[]]);
  assert.deepEqual(paginate([1, 2, 3], 0), [[1], [2], [3]]);
  assert.deepEqual(paginate([1, 2, 3], -5), [[1], [2], [3]]);
  assert.deepEqual(paginate([1, 2, 3], Number.NaN), [[1], [2], [3]]);
  assert.deepEqual(paginate([1, 2, 3], 2.9), [[1, 2], [3]]);
  assert.deepEqual(paginate([1, 2, 3], Infinity), [[1], [2], [3]]);
});

// Late-work strip. NOW is 2026-12-02 12:00 in Ulaanbaatar (04:00Z).
const daysAgo = (d) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const lateProject = () => [{
  id: "p", name: "ИТСБ", columns: cols("done"),
  tasks: [
    task("t1", "to-do", "u-bat", daysAgo(5)),
    task("t2", "in-progress", "u-sara", daysAgo(30)),
    task("t3", "to-do", "u-bat", daysAgo(12)),
    task("t4", "done", "u-bat", daysAgo(90)), // done: never listed
    task("t5", "to-do", "u-bat", null), // undated: never listed
    task("t6", "to-do", "u-bat", daysAgo(-3)), // not late yet
    task("t7", "to-do", "u-sara", daysAgo(12)), // same days late as t3
  ],
}];

test("lateTasks: most days late first, ties by due date, with person and office", () => {
  const items = toTaskItems(lateProject(), members, NOW);
  const late = lateTasks(items, 3);
  assert.deepEqual(late.map((t) => t.id), ["t2", "t3", "t7"]);
  assert.deepEqual(late.map((t) => t.daysLate), [30, 12, 12]);
  assert.equal(late[0].assigneeName, "Сараа");
  assert.equal(late[0].projectName, "ИТСБ");
});

test("lateTasks: a tie in days late goes to the earlier due date", () => {
  // both fall on the same Ulaanbaatar calendar day (2 days ago); t-early is due first
  const early = new Date(NOW.getTime() - 2 * 86_400_000 - 2 * 3_600_000).toISOString();
  const later = new Date(NOW.getTime() - 2 * 86_400_000).toISOString();
  const items = toTaskItems(
    [{ id: "p", name: "P", columns: cols("done"), tasks: [task("t-later", "to-do", null, later), task("t-early", "to-do", null, early)] }],
    members,
    NOW,
  );
  assert.deepEqual(lateTasks(items, 5).map((t) => t.id), ["t-early", "t-later"]);
});

test("lateTasks: done, undated and not-yet-late tasks are never listed", () => {
  const items = toTaskItems(lateProject(), members, NOW);
  const ids = lateTasks(items, 50).map((t) => t.id);
  for (const bad of ["t4", "t5", "t6"]) assert.equal(ids.includes(bad), false, bad);
  assert.deepEqual(ids.sort(), ["t1", "t2", "t3", "t7"]);
});

test("lateTasks: a limit of 0, negative or not a number gives an empty list; a bigger limit gives all", () => {
  const items = toTaskItems(lateProject(), members, NOW);
  assert.deepEqual(lateTasks(items, 0), []);
  assert.deepEqual(lateTasks(items, -2), []);
  assert.deepEqual(lateTasks(items, Number.NaN), []);
  assert.equal(lateTasks(items, 100).length, 4); // fewer than the limit: all of them
  assert.deepEqual(lateTasks([], 6), []);
});

test("daysLate counts Ulaanbaatar calendar days, at least 1, and is 0 when not late", () => {
  // 18:00 Ulaanbaatar yesterday, now 12:00 today → 1 day; 11:00 today (a few hours ago) → still counted as 1
  const items = toTaskItems(
    [{ id: "p", name: "P", columns: cols("done"), tasks: [
      task("a", "to-do", null, "2026-12-01T10:00:00Z"),
      task("b", "to-do", null, new Date(NOW.getTime() - 3_600_000).toISOString()),
      task("c", "to-do", null, daysAgo(-1)),
      task("d", "done", null, daysAgo(9)),
    ] }],
    members,
    NOW,
  );
  const days = Object.fromEntries(items.map((t) => [t.id, t.daysLate]));
  assert.deepEqual(days, { a: 1, b: 1, c: 0, d: 0 });
});

test("unassignedLast puts «Хариуцагчгүй» last whatever its open count, and keeps the rest in order", () => {
  const p = buildTaskProgress(
    [{ id: "p", name: "P", columns: cols("done"), tasks: [
      task("n1", "to-do", null), task("n2", "to-do", null), task("n3", "to-do", null), // most open work, but unassigned
      task("s1", "to-do", "u-sara"), task("s2", "to-do", "u-sara"),
      task("b1", "to-do", "u-bat"),
    ] }],
    members,
    NOW,
  );
  assert.equal(p.byAssignee[0].key, UNASSIGNED_KEY); // by open count it would be first
  assert.deepEqual(unassignedLast(p.byAssignee).map((r) => r.key), ["u-sara", "u-bat", UNASSIGNED_KEY]);
  assert.deepEqual(unassignedLast([]), []);
  assert.deepEqual(unassignedLast([{ key: "x" }, { key: "y" }]).map((r) => r.key), ["x", "y"]);
});
