// Run with `npm test`. Pure aggregation only: no Kaneo calls.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assigneeOptions,
  bySystem,
  isCategoryLabel,
  NO_SYSTEM_KEY,
  NO_SYSTEM_LABEL,
  systemOptions,
  filterHref,
  buildTaskProgress,
  canMoveTask,
  lateTasks,
  mostLateFirst,
  nestSubtasks,
  paginate,
  unassignedLast,
  withSections,
  groupSubtasks,
  columnStage,
  dueWords,
  sectionOf,
  taskGroup,
  tasksOfSystem,
  subtaskParents,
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

// ---- filterHref: the TV filter chips are plain links ----
test("filterHref keeps the other filter and encodes ids", () => {
  assert.equal(filterHref({ project: "p 1", assignee: "u/2" }), "/tasks?project=p%201&assignee=u%2F2");
  assert.equal(filterHref({ project: "p1", assignee: UNASSIGNED_KEY }), "/tasks?project=p1&assignee=none");
  assert.equal(filterHref({ assignee: "u1", tv: "0" }), "/tasks?assignee=u1&tv=0");
});

test("rejects empty values: no dangling params", () => {
  assert.equal(filterHref({ project: "", assignee: "u1" }), "/tasks?assignee=u1");
  assert.equal(filterHref({ project: "p1", assignee: "" }), "/tasks?project=p1");
  assert.equal(filterHref({}), "/tasks");
  assert.doesNotMatch(filterHref({ project: "", assignee: "", tv: "" }), /[?&=]/);
});

// ---- subtasks: in Kaneo a `subtask` relation's source is the parent, its target the child ----
const rel = (sourceTaskId, targetTaskId, relationType = "subtask") => ({ id: `${sourceTaskId}-${targetTaskId}`, sourceTaskId, targetTaskId, relationType });

test("subtaskParents maps target under source for subtask", () => {
  assert.deepEqual(subtaskParents([rel("p1", "c1"), rel("p1", "c2"), rel("p1", "c1")]), { c1: "p1", c2: "p1" });
  assert.deepEqual(subtaskParents([]), {});
});

test("subtaskParents rejects blocks and related relations", () => {
  assert.deepEqual(subtaskParents([rel("p1", "c1", "blocks"), rel("p1", "c2", "related")]), {});
});

// Parent P with 5 subtasks (2 done); only some of them belong to the person shown.
const family = () => [{
  id: "p", name: "P", columns: cols("done"),
  tasks: [
    task("x9", "to-do", "u-bat", PAST), // unrelated, sorts first (overdue)
    task("p1", "to-do", "u-bat"),
    task("c1", "done", "u-bat"),
    task("c2", "to-do", "u-bat"),
    task("c3", "done", "u-sara"),
    task("c4", "to-do", "u-sara"),
    task("c5", "to-do", "u-sara"),
  ],
}];
const parentOf = { c1: "p1", c2: "p1", c3: "p1", c4: "p1", c5: "p1" };

test("nestSubtasks: child follows its parent with depth 1 and parent shows 2/5", () => {
  const all = toTaskItems(family(), members, NOW);
  const visible = all.filter((t) => t.assigneeKey === "u-bat");
  const rows = nestSubtasks(visible, all, parentOf);
  assert.deepEqual(rows.map((r) => [r.task.id, r.depth]), [["x9", 0], ["p1", 0], ["c1", 1], ["c2", 1]]);
  assert.deepEqual(rows[1].subtasks, { done: 2, total: 5 }); // counted over the whole workspace, not the visible 2
  assert.equal(rows[0].subtasks, undefined);
  assert.equal(rows[2].subtasks, undefined);
});

test("nestSubtasks: subtasks whose parent is someone else's go under that parent (a context row), never top level", () => {
  const all = toTaskItems(family(), members, NOW);
  const visible = all.filter((t) => t.assigneeKey === "u-sara"); // c3–c5; their parent p1 is Bat's
  const rows = nestSubtasks(visible, all, parentOf);
  assert.deepEqual(rows.map((r) => [r.task.id, r.depth, r.context ?? false]), [["p1", 0, true], ["c3", 1, false], ["c4", 1, false], ["c5", 1, false]]);
  assert.deepEqual(rows[0].subtasks, { done: 2, total: 5 });
  // the context parent is shown, not counted: the section heads count Sara's 3 subtasks only
  const heads = withSections(rows).filter((i) => "head" in i);
  assert.equal(heads.reduce((n, h) => n + h.count, 0), 3);
  assert.deepEqual(groupSubtasks(rows).map((g) => [g.row.task.id, g.children.length]), [["p1", 3]]);
});

test("nestSubtasks rejects inventing a parent that is not on the board (missing parent stays a plain row)", () => {
  const all = toTaskItems(family(), members, NOW).filter((t) => t.id !== "p1");
  const visible = all.filter((t) => t.assigneeKey === "u-sara");
  const rows = nestSubtasks(visible, all, parentOf);
  assert.deepEqual(rows.map((r) => [r.task.id, r.depth]), [["c3", 0], ["c4", 0], ["c5", 0]]); // no parent to show: in place, flat
  // deeper chains and loops never drop a row: one level only
  const loop = nestSubtasks(all, all, { ...parentOf, p1: "c1", x9: "x9" });
  assert.equal(loop.length, all.length);
  assert.deepEqual(new Set(loop.map((r) => r.task.id)), new Set(all.map((t) => t.id)));
});

test("buildTaskProgress totals unchanged with subtasks", () => {
  const all = toTaskItems(family(), members, NOW);
  const p = buildTaskProgress(family(), members, NOW);
  assert.deepEqual([p.summary.total, p.summary.done, p.summary.open], [7, 2, 5]);
  assert.equal(nestSubtasks(all, all, parentOf).length, p.summary.total); // nesting only reorders
});

// ---- canMoveTask: the status change on /tasks ----
test("canMoveTask allows a column of the task's own project", () => {
  assert.deepEqual(canMoveTask(projects(), "a2", "in-progress"), { ok: true, projectId: "pA", from: "to-do" });
  assert.deepEqual(canMoveTask(projects(), "b3", "done"), { ok: true, projectId: "pB", from: "in-progress" });
});

test("canMoveTask rejects unknown task", () => {
  assert.equal(canMoveTask(projects(), "nope", "to-do").ok, false);
});

test("canMoveTask rejects column of another project", () => {
  // "done" is pB's final column; pA's is "үндсэн-ажил-дууссан"
  assert.equal(canMoveTask(projects(), "a2", "done").ok, false);
  assert.equal(canMoveTask(projects(), "b3", "үндсэн-ажил-дууссан").ok, false);
});

test("canMoveTask rejects archived task", () => {
  const list = [{ id: "p", name: "P", columns: cols("done"), tasks: [task("z1", "archived", "u-bat")] }];
  assert.equal(canMoveTask(list, "z1", "to-do").ok, false);
});

test("canMoveTask rejects task of an excluded project", () => {
  // getWorkspaceTasks already drops excluded projects, so their tasks are simply not in the list
  const kept = projects().filter((p) => p.id !== "pB");
  assert.equal(canMoveTask(kept, "b3", "to-do").ok, false);
  assert.equal(canMoveTask(kept, "a2", "to-do").ok, true);
});

test("mostLateFirst sorts offices by late count, most first", () => {
  const rows = [{ name: "А", overdue: 1 }, { name: "Б", overdue: 12 }, { name: "В", overdue: 0 }, { name: "Г", overdue: 6 }];
  assert.deepEqual(mostLateFirst(rows).map((r) => r.name), ["Б", "Г", "А", "В"]);
  assert.deepEqual(rows.map((r) => r.name), ["А", "Б", "В", "Г"]); // the input is not changed
});

test("rejects reordering ties: equal late counts keep Kaneo's order", () => {
  const rows = ["П1", "П2", "П3", "П4", "П5"].map((name, i) => ({ name, overdue: i === 3 ? 2 : 0 }));
  assert.deepEqual(mostLateFirst(rows).map((r) => r.name), ["П4", "П1", "П2", "П3", "П5"]);
  assert.deepEqual(mostLateFirst([]), []);
});

test("withSections: a head before late, open, to-do and done runs; subtasks stay under their parent", () => {
  const all = toTaskItems(family(), members, NOW);
  const mine = buildTaskProgress(family(), members, NOW, { assignee: "u-bat" }).byAssignee[0];
  const rows = nestSubtasks([...mine.openTasks, ...mine.doneTasks], all, parentOf);
  const items = withSections(rows);
  assert.deepEqual(
    items.map((i) => ("head" in i ? `# ${i.head}` : `${i.task.id}${i.depth ? " └" : ""}`)),
    ["# late", "x9", "# todo", "p1", "c2 └", "c1 └"], // p1 and c2 are to do; c1 is done but stays under its parent
  );
  assert.deepEqual(items.filter((i) => "head" in i).map((i) => i.count), [1, 3]); // a head counts the rows under it
});

test("rejects a head with no rows: an empty list has no sections", () => {
  assert.deepEqual(withSections([]), []);
  const done = toTaskItems(family(), members, NOW).filter((t) => t.done);
  const items = withSections(done.map((task) => ({ task, depth: 0 })));
  assert.deepEqual(items.filter((i) => "head" in i).map((i) => i.head), ["done"]);
});

// «Системүүд»: each Kaneo label is one of UFE's systems.
const labelled = () => [
  {
    id: "pS", name: "ИТСБ", columns: cols("done"),
    tasks: [
      task("s1", "done", "u-bat", null, { labels: ["Mobile App"] }),
      task("s2", "to-do", "u-bat", PAST, { labels: ["Mobile App", "Infosys"] }), // two labels, late
      task("s3", "to-do", "u-sara", FUTURE, { labels: ["Infosys"] }),
      task("s4", "to-do", null), // no label
      task("s5", "done", "u-sara", null, { labels: [] }),
    ],
  },
];

test("bySystem counts a task under each of its labels and puts Системгүй last", () => {
  const rows = buildTaskProgress(labelled(), members, NOW).bySystem;
  assert.deepEqual(rows.map((r) => r.name), ["Infosys", "Mobile App", NO_SYSTEM_LABEL]); // equal late: more open first
  const app = rows.find((r) => r.key === "Mobile App");
  assert.deepEqual([app.total, app.done, app.open, app.percent, app.overdue], [2, 1, 1, 50, 1]);
  const infosys = rows.find((r) => r.key === "Infosys");
  assert.deepEqual([infosys.total, infosys.done, infosys.open, infosys.overdue], [2, 0, 2, 1]);
  const none = rows.at(-1);
  assert.deepEqual([none.key, none.total, none.done], [NO_SYSTEM_KEY, 2, 1]);
  // «Системгүй» stays last even when it has the most late work
  const late = bySystem([{ labels: [], done: false, overdue: true }, { labels: ["A"], done: true, overdue: false }]);
  assert.deepEqual(late.map((r) => r.key), ["A", NO_SYSTEM_KEY]);
});

test("Strategic / Non-strategic are not systems: no row of their own, a task with only them is Системгүй", () => {
  const projects = [
    {
      id: "pC", name: "ИТСБ", columns: cols("done"),
      tasks: [
        task("c1", "to-do", "u-bat", PAST, { labels: ["Strategic", "Infosys"] }),
        task("c2", "to-do", "u-bat", null, { labels: ["Non-strategic"] }),
        task("c3", "done", "u-sara", null, { labels: ["non strategic", "STRATEGIC "] }),
      ],
    },
  ];
  const p = buildTaskProgress(projects, members, NOW);
  assert.deepEqual(p.bySystem.map((r) => r.name), ["Infosys", NO_SYSTEM_LABEL]);
  assert.equal(p.bySystem.find((r) => r.key === NO_SYSTEM_KEY).total, 2); // c2 and c3
  assert.deepEqual(systemOptions(toTaskItems(projects, members, NOW)).map((o) => o.key), ["Infosys", NO_SYSTEM_KEY]);
});

test("rejects dropping a real system whose name only contains the word (e.g. «Strategic planning app»)", () => {
  assert.equal(isCategoryLabel("Strategic planning app"), false);
  assert.equal(isCategoryLabel("Infosys"), false);
  assert.equal(isCategoryLabel("Non-strategic"), true);
});

test("rejects counting a two-label task once in the summary", () => {
  const p = buildTaskProgress(labelled(), members, NOW);
  assert.equal(p.summary.total, 5); // the task count…
  assert.equal(p.bySystem.reduce((n, r) => n + r.total, 0), 6); // …not the label sum (s2 is in two rows)
  assert.equal(p.summary.overdue, 1);
});

test("system filter keeps only that label's tasks", () => {
  const app = buildTaskProgress(labelled(), members, NOW, { system: "Mobile App" });
  assert.equal(app.summary.total, 2);
  assert.deepEqual(app.byAssignee.flatMap((p) => [...p.openTasks, ...p.doneTasks]).map((t) => t.id).sort(), ["s1", "s2"]);
  const none = buildTaskProgress(labelled(), members, NOW, { system: NO_SYSTEM_KEY });
  assert.deepEqual([none.summary.total, none.bySystem.map((r) => r.key)], [2, [NO_SYSTEM_KEY]]);
  // with a person too: both apply
  assert.equal(buildTaskProgress(labelled(), members, NOW, { system: "Infosys", assignee: "u-sara" }).summary.total, 1);
});

test("rejects an unknown system (= Бүгд)", () => {
  const all = buildTaskProgress(labelled(), members, NOW).summary;
  assert.deepEqual(buildTaskProgress(labelled(), members, NOW, { system: "Байхгүй систем" }).summary, all);
  assert.deepEqual(buildTaskProgress(labelled(), members, NOW, { system: "mobile app" }).summary, all); // names are exact
  const options = systemOptions(toTaskItems(labelled(), members, NOW)).map((o) => o.key);
  assert.deepEqual(options, ["Infosys", "Mobile App", NO_SYSTEM_KEY]);
  // no unlabelled task → no «Системгүй» choice, so ?system=none is ignored too
  const onlyLabelled = [{ ...labelled()[0], tasks: labelled()[0].tasks.slice(0, 3) }];
  assert.deepEqual(buildTaskProgress(onlyLabelled, members, NOW, { system: NO_SYSTEM_KEY }).summary.total, 3);
});

test("filterHref encodes a label name with spaces", () => {
  assert.equal(filterHref({ system: "AI development" }), "/tasks?system=AI%20development");
  assert.equal(filterHref({ project: "p1", system: "Mobile App", tv: "0" }), "/tasks?project=p1&system=Mobile%20App&tv=0");
  assert.equal(filterHref({ system: "R&D #1" }), "/tasks?system=R%26D%20%231");
});

test("rejects empty system param", () => {
  assert.equal(filterHref({ system: "" }), "/tasks");
  assert.equal(filterHref({ project: "p1", system: "" }), "/tasks?project=p1");
  assert.equal(buildTaskProgress(labelled(), members, NOW, { system: "" }).summary.total, 5);
});

// Task rows on /tasks: sections, the status pill, due words and a system's own task list.
const staged = () => [
  {
    id: "pT", name: "ИТСБ",
    columns: [
      { id: "to-do", name: "Хийх", isFinal: false },
      { id: "in-progress", name: "Хийгдэж байна", isFinal: false },
      { id: "in-review", name: "Хянаж байна", isFinal: false },
      { id: "done", name: "Дууссан", isFinal: true },
    ],
    tasks: [
      task("t1", "done", "u-bat", PAST, { labels: ["Infosys"] }), // done, its date passed: still done
      task("t2", "to-do", "u-bat", FUTURE, { labels: ["Infosys"] }),
      task("t3", "in-progress", "u-sara", FUTURE, { labels: ["Mobile App"] }),
      task("t4", "in-review", "u-bat", null, { labels: ["Infosys", "Mobile App"] }),
      task("t5", "to-do", "u-sara", PAST), // late, no label
    ],
  },
];

test("task list order: late, then in progress (and review), then to do, then done", () => {
  const all = toTaskItems(staged(), members, NOW);
  const group = taskGroup("x", "X", all);
  const rows = withSections(nestSubtasks([...group.openTasks, ...group.doneTasks], all, {}));
  assert.deepEqual(
    rows.map((i) => ("head" in i ? `# ${i.head} ${i.count}` : i.task.id)),
    ["# late 1", "t5", "# open 2", "t3", "t4", "# todo 1", "t2", "# done 1", "t1"], // t4 has no date: after t3
  );
  assert.deepEqual(all.map(columnStage), ["done", "todo", "doing", "review", "todo"]);
});

test("rejects a done task in the late group even when its due date has passed", () => {
  const done = toTaskItems(staged(), members, NOW).find((t) => t.id === "t1");
  assert.equal(done.overdue, false);
  assert.equal(sectionOf({ ...done, overdue: true }), "done"); // even if something marked it overdue
  assert.notEqual(sectionOf(done), "late");
});

test("a to-do parent with an in-progress subtask is listed under «Хийгдэж буй»", () => {
  const all = toTaskItems(staged(), members, NOW);
  const rows = withSections(nestSubtasks(all.filter((t) => t.id === "t2" || t.id === "t3"), all, { t3: "t2" }));
  assert.deepEqual(rows.map((i) => ("head" in i ? `# ${i.head}` : i.task.id)), ["# open", "t2", "t3"]);
});

test("due words: late red, today / within 72 h amber, days left, no date", () => {
  const now = new Date("2026-12-02T04:00:00Z"); // 12:00 in Ulaanbaatar
  const item = (extra) => ({ done: false, overdue: false, dueSoon: false, daysLate: 0, dueDate: null, ...extra });
  assert.deepEqual(dueWords(item({ overdue: true, daysLate: 3, dueDate: new Date("2026-11-29T04:00:00Z") }), now), { text: "3 хоног хоцорсон", tone: "late" });
  assert.deepEqual(dueWords(item({ dueSoon: true, dueDate: new Date("2026-12-02T10:00:00Z") }), now), { text: "Өнөөдөр дуусна", tone: "soon" });
  assert.deepEqual(dueWords(item({ dueSoon: true, dueDate: new Date("2026-12-04T04:00:00Z") }), now), { text: "2 хоног үлдсэн", tone: "soon" });
  assert.deepEqual(dueWords(item({ dueDate: new Date("2026-12-07T04:00:00Z") }), now), { text: "5 хоног үлдсэн", tone: "normal" });
  assert.deepEqual(dueWords(item({}), now), { text: "Хугацаагүй", tone: "none" });
  assert.deepEqual(dueWords(item({ done: true, dueDate: new Date("2026-11-20T10:00:00Z") }), now), { text: "Хугацаа 11/20", tone: "none" });
});

test("rejects calling a done task late in words", () => {
  const now = new Date("2026-12-02T04:00:00Z");
  assert.notEqual(dueWords({ done: true, overdue: false, dueSoon: false, daysLate: 0, dueDate: new Date("2026-11-20T10:00:00Z") }, now).tone, "late");
});

test("tasksOfSystem: exactly the tasks with that label; «none» = tasks without a label; with a person, only theirs", () => {
  const all = toTaskItems(staged(), members, NOW);
  assert.deepEqual(tasksOfSystem(all, "Infosys").map((t) => t.id), ["t1", "t2", "t4"]);
  assert.deepEqual(tasksOfSystem(all, "Mobile App").map((t) => t.id), ["t3", "t4"]);
  assert.deepEqual(tasksOfSystem(all, NO_SYSTEM_KEY).map((t) => t.id), ["t5"]);
  assert.deepEqual(tasksOfSystem(all, "Infosys", "u-bat").map((t) => t.id), ["t1", "t2", "t4"]);
  assert.deepEqual(tasksOfSystem(all, "Mobile App", "u-sara").map((t) => t.id), ["t3"]);
  const g = taskGroup("Infosys", "Infosys", tasksOfSystem(all, "Infosys"));
  assert.deepEqual([g.total, g.done, g.open, g.overdue], [3, 1, 2, 0]);
});

test("rejects an unknown system key (empty list) and never mixes in other labels' tasks", () => {
  const all = toTaskItems(staged(), members, NOW);
  assert.deepEqual(tasksOfSystem(all, "Moodle"), []);
  assert.deepEqual(tasksOfSystem(all, ""), []);
  assert.ok(tasksOfSystem(all, "Mobile App").every((t) => t.labels.includes("Mobile App")));
  assert.ok(!tasksOfSystem(all, NO_SYSTEM_KEY).some((t) => t.labels.length > 0));
  assert.equal(taskGroup("Moodle", "Moodle", []).total, 0);
});

test("groupSubtasks puts each subtask inside its parent's group; heads pass through; every row once", () => {
  const all = toTaskItems(family(), members, NOW);
  const rows = nestSubtasks(all, all, parentOf);
  const items = withSections(rows);
  const groups = groupSubtasks(items);
  const shape = groups.map((g) => ("head" in g ? `# ${g.head}` : `${g.row.task.id}[${g.children.map((c) => c.task.id).join(",")}]`));
  assert.deepEqual(shape, ["# late", "x9[]", "# todo", "p1[c1,c2,c3,c4,c5]"]); // subtasks keep their order, inside p1
  const flat = groups.flatMap((g) => ("head" in g ? [] : [g.row, ...g.children]));
  assert.equal(flat.length, rows.length);
  assert.deepEqual(new Set(flat.map((r) => r.task.id)), new Set(all.map((t) => t.id)));
});

test("rejects a subtask as a top-level row, and a parent without subtasks getting children", () => {
  const all = toTaskItems(family(), members, NOW);
  const groups = groupSubtasks(nestSubtasks(all, all, parentOf));
  assert.ok(groups.every((g) => g.row.depth === 0), "no group starts with a subtask");
  assert.deepEqual(groups.find((g) => g.row.task.id === "x9").children, []); // x9 has no subtasks: nothing to fold
  assert.deepEqual(groupSubtasks([]), []);
});
