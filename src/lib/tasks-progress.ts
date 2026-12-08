/**
 * «Ажлын явц»: turns tasks + board columns + workspace members into progress numbers.
 * Pure on purpose (no network, no env, no imports) so `npm test` can check it.
 *
 * A task is DONE when the board column it sits in has `isFinal`; every other column is "open".
 * Overdue = open and its due date is before `now`. Archived tasks are never counted.
 */

export const UNASSIGNED_LABEL = "Хариуцагчгүй";
export const UNKNOWN_ASSIGNEE_LABEL = "Тодорхойгүй хариуцагч";
/** The `?assignee=` value for tasks nobody is assigned to. */
export const UNASSIGNED_KEY = "none";
/** «Системүүд»: the row (and `?system=` value) for tasks without any Kaneo label. */
export const NO_SYSTEM_KEY = "none";
export const NO_SYSTEM_LABEL = "Системгүй";
/** Kaneo labels that sort work by priority, not by system («Strategic», «Non-strategic»): never a system row. */
export const isCategoryLabel = (name: string) => /^(non[-\s]?)?strategic$/i.test(name.trim());

/** An open task due within this many hours (and not yet late) needs attention: shown amber. */
export const DUE_SOON_HOURS = 72;

export type ProgressColumn = { id: string; name: string; isFinal: boolean };

export type ProgressTask = {
  id: string;
  title: string;
  number: number | null;
  /** The slug of the column the task sits in (Kaneo's `status`). */
  status: string;
  /** The assignee's user id, if any. */
  userId: string | null;
  /** Name Kaneo sends with the task; only used when the person is not in the member list. */
  assigneeName?: string | null;
  /** ISO date-time, if the task has a due date. */
  dueDate: string | null;
  /** ISO date-time the task was created (Kaneo's `createdAt`); optional so older fixtures stay valid. */
  createdAt?: string | null;
  /** Names of the task's Kaneo labels: UFE's systems («Mobile App», «Infosys»…), plus «Strategic» / «Non-strategic» (dropped, see isCategoryLabel). */
  labels?: string[];
};

export type ProgressProject = {
  id: string;
  name: string;
  columns: ProgressColumn[];
  tasks: ProgressTask[];
};

export type ProgressMember = { id: string; name: string };

export type TaskFilter = {
  /** Only this project (id). */
  projectId?: string | null;
  /** Only this person (user id) or `UNASSIGNED_KEY` for tasks without an assignee. */
  assignee?: string | null;
  /** Only tasks with this label name, or `NO_SYSTEM_KEY` for tasks without labels. An unknown value is ignored. */
  system?: string | null;
  /** Only tasks created in this Ulaanbaatar month ("YYYY-MM", see `ubMonth`). */
  month?: string | null;
};

export type TaskItem = {
  id: string;
  title: string;
  number: number | null;
  projectId: string;
  projectName: string;
  /** The slug of the board column the task sits in (Kaneo's `status`); what a status change sends. */
  columnId: string;
  columnName: string;
  done: boolean;
  overdue: boolean;
  /** Open, not late yet, due within DUE_SOON_HOURS. */
  dueSoon: boolean;
  /** Whole Ulaanbaatar calendar days past the due date (at least 1 when overdue, otherwise 0). */
  daysLate: number;
  dueDate: Date | null;
  createdAt: Date | null;
  assigneeKey: string;
  assigneeName: string;
  /** Label names (systems); empty = «Системгүй». */
  labels: string[];
};

export type Totals = {
  total: number;
  done: number;
  open: number;
  /** Whole percent of tasks done; 0 when there are no tasks. */
  percent: number;
  overdue: number;
};

export type ProjectProgress = Totals & { id: string; name: string };

/** One system (Kaneo label) row; `key` is the label name or NO_SYSTEM_KEY. */
export type SystemProgress = Totals & { key: string; name: string };

export type AssigneeProgress = Totals & {
  key: string;
  name: string;
  /** Open tasks first (overdue, then nearest due date), then done tasks. */
  openTasks: TaskItem[];
  doneTasks: TaskItem[];
};

export type TaskProgress = {
  summary: Totals;
  byProject: ProjectProgress[];
  bySystem: SystemProgress[];
  byAssignee: AssigneeProgress[];
};

function totals(items: TaskItem[]): Totals {
  const total = items.length;
  const done = items.filter((t) => t.done).length;
  return {
    total,
    done,
    open: total - done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    overdue: items.filter((t) => t.overdue).length,
  };
}

const byDue = (a: TaskItem, b: TaskItem) =>
  (a.dueDate?.getTime() ?? Infinity) - (b.dueDate?.getTime() ?? Infinity);

/** Open work: overdue first, then in progress, then to do (sectionOf); within each the nearest due date, undated last. */
function openOrder(a: TaskItem, b: TaskItem) {
  return SECTION_RANK[sectionOf(a)] - SECTION_RANK[sectionOf(b)] || byDue(a, b) || (b.number ?? 0) - (a.number ?? 0);
}

function doneOrder(a: TaskItem, b: TaskItem) {
  return a.projectName.localeCompare(b.projectName) || (b.number ?? 0) - (a.number ?? 0);
}

const DAY_MS = 86_400_000;
/** Ulaanbaatar is UTC+8 all year (no daylight saving). */
const UB_OFFSET_MS = 8 * 3_600_000;
const ubDay = (t: number) => Math.floor((t + UB_OFFSET_MS) / DAY_MS);
/** "YYYY-MM" of a moment in Ulaanbaatar time. */
export const ubMonth = (d: Date) => new Date(d.getTime() + UB_OFFSET_MS).toISOString().slice(0, 7);
/** "YYYY-MM-DD" in Ulaanbaatar time, "" without a date. */
const ubDate = (d: Date | null) => (d ? new Date(d.getTime() + UB_OFFSET_MS).toISOString().slice(0, 10) : "");
/** A valid `?month=` value: "YYYY-MM" with month 01–12. */
export const isMonth = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const validDate = (iso: string | null | undefined) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

/** Every non-archived task of every project as a flat list, with done / overdue / assignee decided. */
export function toTaskItems(projects: ProgressProject[], members: ProgressMember[], now: Date): TaskItem[] {
  const names = new Map(members.map((m) => [m.id, m.name]));
  const items: TaskItem[] = [];

  for (const project of projects) {
    const columns = new Map(project.columns.map((c) => [c.id, c]));
    for (const task of project.tasks) {
      if (task.status === "archived") continue;

      const column = columns.get(task.status);
      const done = column?.isFinal === true; // never decided from the slug or name
      const dueDate = validDate(task.dueDate);
      const overdue = !done && dueDate !== null && dueDate.getTime() < now.getTime();
      const person = task.userId
        ? { key: task.userId, name: names.get(task.userId) ?? (task.assigneeName?.trim() || UNKNOWN_ASSIGNEE_LABEL) }
        : { key: UNASSIGNED_KEY, name: UNASSIGNED_LABEL };

      items.push({
        id: task.id,
        title: task.title,
        number: task.number,
        projectId: project.id,
        projectName: project.name,
        columnId: task.status,
        columnName: column?.name ?? task.status,
        done,
        overdue,
        daysLate: overdue && dueDate ? Math.max(1, ubDay(now.getTime()) - ubDay(dueDate.getTime())) : 0,
        dueSoon:
          !done &&
          dueDate !== null &&
          dueDate.getTime() >= now.getTime() &&
          dueDate.getTime() - now.getTime() <= DUE_SOON_HOURS * 3_600_000,
        dueDate,
        createdAt: validDate(task.createdAt),
        assigneeKey: person.key,
        assigneeName: person.name,
        labels: [...new Set(task.labels ?? [])].filter((name) => !isCategoryLabel(name)), // systems only
      });
    }
  }
  return items;
}

/** A Kaneo task relation; for `subtask` the source is the parent and the target the child. */
export type TaskRelation = { sourceTaskId: string; targetTaskId: string; relationType: string };

/** child task id → parent task id, from `subtask` relations only (`blocks` / `related` are not nesting). */
export function subtaskParents(relations: readonly TaskRelation[]): Record<string, string> {
  const parentOf: Record<string, string> = {};
  for (const r of relations) if (r.relationType === "subtask") parentOf[r.targetTaskId] = r.sourceTaskId;
  return parentOf;
}

export type NestedRow = {
  task: TaskItem;
  /** 1 = shown right under its parent, indented. */
  depth: 0 | 1;
  /** Only on a parent: its subtasks over the whole workspace («2/5 дууссан»). */
  subtasks?: { done: number; total: number };
  /** A parent from outside the list (e.g. someone else's), shown only to hold the list's subtasks; not counted. */
  context?: true;
};

/**
 * `visible` in its own order, but each subtask moved right after its parent (depth 1). When that parent is not in
 * `visible` but is in `all` (another person's main task, another system), the parent is brought in as a `context` row
 * at the place of its first subtask, so a subtask is never a top-level row. A parent's done/total counts every subtask
 * in `all`. Every row of `visible` appears exactly once; only context parents are added.
 */
export function nestSubtasks(visible: readonly TaskItem[], all: readonly TaskItem[], parentOf: Record<string, string>): NestedRow[] {
  const counts = new Map<string, { done: number; total: number }>();
  for (const t of all) {
    const parent = parentOf[t.id];
    if (!parent) continue;
    const c = counts.get(parent) ?? { done: 0, total: 0 };
    counts.set(parent, { done: c.done + Number(t.done), total: c.total + 1 });
  }

  const shown = new Set(visible.map((t) => t.id));
  const byId = new Map(all.map((t) => [t.id, t]));
  // shortcut: one level of nesting, upgrade if teams nest deeper. A child nests only under a parent that is
  // itself top level, so grandchildren and loops stay flat instead of being lost.
  const nests = (id: string) => {
    const parent = parentOf[id];
    return parent !== undefined && shown.has(parent) && !shown.has(parentOf[parent] ?? "");
  };
  // A subtask whose parent is not listed but exists: it goes under that parent, brought in as a context row.
  const outside = (t: TaskItem) => {
    const parent = parentOf[t.id];
    return parent !== undefined && !shown.has(parent) && byId.has(parent) ? parent : undefined;
  };
  const children = new Map<string, TaskItem[]>();
  for (const t of visible) {
    const parent = nests(t.id) ? parentOf[t.id] : outside(t);
    if (parent !== undefined) children.set(parent, [...(children.get(parent) ?? []), t]);
  }

  const rows: NestedRow[] = [];
  const pushed = new Set<string>();
  const push = (parent: TaskItem, context: boolean) => {
    pushed.add(parent.id);
    rows.push({ task: parent, depth: 0, subtasks: counts.get(parent.id), ...(context ? { context: true as const } : {}) });
    for (const c of children.get(parent.id) ?? []) rows.push({ task: c, depth: 1, subtasks: counts.get(c.id) });
  };
  for (const t of visible) {
    if (nests(t.id)) continue;
    const parent = outside(t);
    if (parent === undefined) push(t, false);
    else if (!pushed.has(parent)) push(byId.get(parent)!, true);
  }
  return rows;
}

/**
 * May `taskId` be moved to the column `columnId` from /tasks? Only a task of `projects` (the workspace's
 * projects, excluded ones already dropped), not archived, and only to a column of that task's own project.
 */
export function canMoveTask(
  projects: readonly ProgressProject[],
  taskId: string,
  columnId: string,
): { ok: true; projectId: string; from: string } | { ok: false; reason: string } {
  for (const project of projects) {
    const task = project.tasks.find((t) => t.id === taskId);
    if (!task) continue;
    if (task.status === "archived") return { ok: false, reason: "archived task" };
    if (!project.columns.some((c) => c.id === columnId)) return { ok: false, reason: "column of another project" };
    return { ok: true, projectId: project.id, from: task.status };
  }
  return { ok: false, reason: "unknown task" };
}

/** All progress numbers for the page, for the tasks that match `filter`. */
export function buildTaskProgress(
  projects: ProgressProject[],
  members: ProgressMember[],
  now: Date,
  filter: TaskFilter = {},
): TaskProgress {
  const items = filterTasks(toTaskItems(projects, members, now), filter);

  const byProject = projects
    .map((p) => ({ id: p.id, name: p.name, ...totals(items.filter((t) => t.projectId === p.id)) }))
    .filter((p) => p.total > 0);

  const people = new Map<string, TaskItem[]>();
  for (const t of items) people.set(t.assigneeKey, [...(people.get(t.assigneeKey) ?? []), t]);

  const byAssignee = [...people.entries()]
    .map(([key, list]) => taskGroup(key, list[0].assigneeName, list))
    .sort((a, b) => b.open - a.open || b.total - a.total || a.name.localeCompare(b.name));

  return { summary: totals(items), byProject, bySystem: bySystem(items), byAssignee };
}

/** The tasks of `all` that match `filter`; a `system` that is no option of `all` is ignored. */
export function filterTasks(all: readonly TaskItem[], filter: TaskFilter = {}): TaskItem[] {
  const system = systemOptions(all).some((s) => s.key === filter.system) ? filter.system : null;
  return all.filter(
    (t) =>
      (!filter.projectId || t.projectId === filter.projectId) &&
      (!filter.assignee || t.assigneeKey === filter.assignee) &&
      (!system || (system === NO_SYSTEM_KEY ? t.labels.length === 0 : t.labels.includes(system))) &&
      (!filter.month || (t.createdAt !== null && ubMonth(t.createdAt) === filter.month)),
  );
}

/** The months to export: each Ulaanbaatar month some task was created in, newest first («2026 оны 12 сар»). */
export function monthOptions(items: readonly TaskItem[]): { key: string; name: string }[] {
  const keys = [...new Set(items.flatMap((t) => (t.createdAt ? [ubMonth(t.createdAt)] : [])))].sort().reverse();
  return keys.map((key) => ({ key, name: `${key.slice(0, 4)} оны ${Number(key.slice(5))} сар` }));
}

export const EXPORT_HEADERS = ["Төсөл", "№", "Ажил", "Үндсэн ажил", "Хариуцагч", "Систем", "Төлөв", "Дууссан", "Үүсгэсэн", "Он", "Сар", "Дуусах хугацаа", "Хоцорсон хоног"];

/** The Excel sheet: EXPORT_HEADERS, then one row per task (a subtask names its parent from `all`), by project then number. */
export function exportRows(items: readonly TaskItem[], all: readonly TaskItem[], parentOf: Record<string, string>): (string | number)[][] {
  const byId = new Map(all.map((t) => [t.id, t]));
  const rows = [...items]
    .sort((a, b) => a.projectName.localeCompare(b.projectName) || (a.number ?? 0) - (b.number ?? 0))
    .map((t) => {
      const month = t.createdAt ? ubMonth(t.createdAt) : "";
      return [
        t.projectName,
        t.number ?? "",
        t.title,
        byId.get(parentOf[t.id] ?? "")?.title ?? "",
        t.assigneeName,
        t.labels.join(", "),
        t.columnName,
        t.done ? "Тийм" : "Үгүй",
        ubDate(t.createdAt),
        month ? Number(month.slice(0, 4)) : "",
        month ? Number(month.slice(5)) : "",
        ubDate(t.dueDate),
        t.daysLate,
      ];
    });
  return [EXPORT_HEADERS, ...rows];
}

/** A person's (or a system's) tasks with their counts: open work first (late, then nearest due), then done. */
export function taskGroup(key: string, name: string, list: readonly TaskItem[]): AssigneeProgress {
  return {
    key,
    name,
    ...totals([...list]),
    openTasks: list.filter((t) => !t.done).sort(openOrder),
    doneTasks: list.filter((t) => t.done).sort(doneOrder),
  };
}

/**
 * The tasks of one system (`?system=`): those carrying that label, or for NO_SYSTEM_KEY those with no label at all;
 * only one person's when `assignee` is given. A key that is no label gives an empty list (never other labels' tasks).
 */
export function tasksOfSystem(items: readonly TaskItem[], system: string, assignee?: string | null): TaskItem[] {
  return items.filter(
    (t) => (system === NO_SYSTEM_KEY ? t.labels.length === 0 : t.labels.includes(system)) && (!assignee || t.assigneeKey === assignee),
  );
}

/**
 * «Системүүд»: one row per Kaneo label name. A task with several labels counts in each of them (so the rows can add
 * up to more than the task count; the summary never does); tasks without a label go to «Системгүй», always last.
 * The most late first, then the most open work, then by name (like «Албад»).
 */
export function bySystem(items: readonly TaskItem[]): SystemProgress[] {
  const groups = new Map<string, TaskItem[]>();
  for (const t of items) for (const key of t.labels.length > 0 ? t.labels : [NO_SYSTEM_KEY]) groups.set(key, [...(groups.get(key) ?? []), t]);
  const rows = [...groups].map(([key, list]) => ({ key, name: key === NO_SYSTEM_KEY ? NO_SYSTEM_LABEL : key, ...totals(list) }));
  const named = rows
    .filter((r) => r.key !== NO_SYSTEM_KEY)
    .sort((a, b) => b.overdue - a.overdue || b.open - a.open || a.name.localeCompare(b.name));
  return [...named, ...rows.filter((r) => r.key === NO_SYSTEM_KEY)];
}

/** The values `?system=` may take: every label name in `items` (by name), then «Системгүй» if some task has none. */
export function systemOptions(items: readonly TaskItem[]): { key: string; name: string }[] {
  const names = [...new Set(items.flatMap((t) => t.labels))].sort((a, b) => a.localeCompare(b));
  return [
    ...names.map((name) => ({ key: name, name })),
    ...(items.some((t) => t.labels.length === 0) ? [{ key: NO_SYSTEM_KEY, name: NO_SYSTEM_LABEL }] : []),
  ];
}

/**
 * The people for the assignee filter: every member, anyone who has tasks but is no longer a member,
 * and «Хариуцагчгүй» last. Members come first by name.
 */
export function assigneeOptions(members: ProgressMember[], items: TaskItem[]): { key: string; name: string }[] {
  const known = new Map(members.map((m) => [m.id, m.name]));
  for (const t of items) if (t.assigneeKey !== UNASSIGNED_KEY && !known.has(t.assigneeKey)) known.set(t.assigneeKey, t.assigneeName);
  return [
    ...[...known].map(([key, name]) => ({ key, name })).sort((a, b) => a.name.localeCompare(b.name)),
    { key: UNASSIGNED_KEY, name: UNASSIGNED_LABEL },
  ];
}

/**
 * Splits `items` into screens of `perPage` (the TV view shows one screen at a time and rotates).
 * Always returns at least one page (empty input → one empty page). A `perPage` that is 0, negative,
 * fractional or not a number counts as 1 (fractions round down), so it can never loop forever.
 */
export function paginate<T>(items: readonly T[], perPage: number): T[][] {
  const size = Number.isFinite(perPage) && perPage >= 1 ? Math.floor(perPage) : 1;
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
  return pages.length > 0 ? pages : [[]];
}

/**
 * The most overdue open tasks, for the late-work strip: most days late first, ties by the earlier
 * due date. Done tasks, tasks that are not late and tasks without a due date are never listed.
 * `limit` of 0, a negative or a non-number gives an empty list; fewer late tasks than `limit` give all of them.
 */
export function lateTasks(items: readonly TaskItem[], limit: number): TaskItem[] {
  if (!(limit >= 1)) return [];
  return items
    .filter((t) => !t.done && t.overdue && t.dueDate !== null)
    .sort((a, b) => b.daysLate - a.daysLate || a.dueDate!.getTime() - b.dueDate!.getTime())
    .slice(0, Math.floor(limit));
}

/** «Албад» on the TV: the most late first; equal counts keep the order given (Kaneo's). */
export function mostLateFirst<T extends { overdue: number }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => b.overdue - a.overdue); // Array#sort is stable
}

/**
 * The task's board column as a status pill: done = a final column (`isFinal`), then Kaneo's standard slugs
 * «in-review» (хянаж байна) and «in-progress» (хийгдэж байна); any other open column is to do. Lateness is not a column.
 */
export type ColumnStage = "done" | "review" | "doing" | "todo";
export const columnStage = (t: TaskItem): ColumnStage =>
  t.done ? "done" : t.columnId === "in-review" ? "review" : t.columnId === "in-progress" ? "doing" : "todo";

/** A task list's groups, in this order: late (open past due), in progress (incl. review), to do, done. */
export type Section = "late" | "open" | "todo" | "done";
const SECTION_RANK: Record<Section, number> = { late: 0, open: 1, todo: 2, done: 3 };
export function sectionOf(t: TaskItem): Section {
  if (t.done) return "done"; // a finished task is never late, whatever its date
  if (t.overdue) return "late";
  return columnStage(t) === "todo" ? "todo" : "open";
}

/**
 * The due date in plain words for a task row: «3 хоног хоцорсон» (late), «Өнөөдөр дуусна» / «2 хоног үлдсэн» within
 * DUE_SOON_HOURS (soon), «9 хоног үлдсэн», «Хугацаагүй» without a date; a done task shows its date («Хугацаа 12/08»).
 * Days are Ulaanbaatar calendar days.
 */
export function dueWords(t: TaskItem, now: Date): { text: string; tone: "late" | "soon" | "normal" | "none" } {
  if (!t.dueDate) return { text: "Хугацаагүй", tone: "none" };
  if (t.done) return { text: `Хугацаа ${new Date(t.dueDate.getTime() + UB_OFFSET_MS).toISOString().slice(5, 10).replace("-", "/")}`, tone: "none" };
  if (t.overdue) return { text: `${t.daysLate} хоног хоцорсон`, tone: "late" };
  const left = ubDay(t.dueDate.getTime()) - ubDay(now.getTime());
  if (left <= 0) return { text: "Өнөөдөр дуусна", tone: "soon" };
  return { text: `${left} хоног үлдсэн`, tone: t.dueSoon ? "soon" : "normal" };
}

/**
 * A task list's nested rows (`nestSubtasks`) in sections «Хоцорсон», «Хийгдэж буй», «Хийх», «Дууссан», each run
 * after a head with its row count. A parent and its subtasks stay together and go to the most urgent section among
 * them (a to-do parent with late or in-progress subtasks is late / in progress); groups keep their order otherwise.
 * A context parent (not one of the list's tasks) neither counts nor picks the section. No empty heads.
 */
export function withSections(rows: readonly NestedRow[]): ({ head: Section; count: number } | NestedRow)[] {
  const groups: NestedRow[][] = [];
  for (const row of rows) {
    if (row.depth === 0 || groups.length === 0) groups.push([row]);
    else groups.at(-1)!.push(row);
  }
  const ranked = groups
    .map((group) => {
      const own = group.filter((r) => !r.context); // a context parent is not the list's task: no say in section or count
      return { group, own: own.length, section: own.map((r) => sectionOf(r.task)).reduce((a, b) => (SECTION_RANK[b] < SECTION_RANK[a] ? b : a)) };
    })
    .sort((a, b) => SECTION_RANK[a.section] - SECTION_RANK[b.section]); // Array#sort is stable
  const out: ({ head: Section; count: number } | NestedRow)[] = [];
  for (const { group, own, section } of ranked) {
    const head = out.findLast((i): i is { head: Section; count: number } => "head" in i);
    if (head?.head === section) head.count += own;
    else out.push({ head: section, count: own });
    out.push(...group);
  }
  return out;
}

/** People for the TV board: the order given, but «Хариуцагчгүй» always last. */
export function unassignedLast<T extends { key: string }>(people: readonly T[]): T[] {
  return [...people.filter((p) => p.key !== UNASSIGNED_KEY), ...people.filter((p) => p.key === UNASSIGNED_KEY)];
}

/** The `/tasks` link for a filter; empty values are left out, so «Бүгд» is just no parameter. Values are URL-encoded. */
export function filterHref({ project, assignee, system, tv }: { project?: string; assignee?: string; system?: string; tv?: string }): string {
  const query = Object.entries({ project, assignee, system, tv })
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
    .join("&");
  return query ? `/tasks?${query}` : "/tasks";
}

/** Number of identity tones (`--color-tone-1…6` in dashboard.css). */
export const TONE_COUNT = 6;

/** A person's avatar tone, 1…TONE_COUNT, always the same for the same key; null for «Хариуцагчгүй». */
export function toneOf(key: string): number | null {
  if (key === UNASSIGNED_KEY) return null;
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return (hash % TONE_COUNT) + 1;
}

/** Up to two capital letters for an avatar: «Б.Түвшинжаргал» → «БТ», «Enkhzul.n» → «EN»; nothing → «?». */
export function initials(name: string): string {
  const parts = name.split(/[\s._-]+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => [...p][0].toLocaleUpperCase()).join("") || "?";
}

/** A parent row with the subtasks listed under it (folded on the page until opened). */
export type RowGroup = { row: NestedRow; children: NestedRow[] };

/**
 * Nested rows (optionally with section heads) as parent groups: each subtask (depth 1) goes INSIDE the group of the
 * row before it, never as a row of its own; heads pass through. Only regroups: every row appears exactly once.
 */
export function groupSubtasks<H extends { head: Section } = never>(items: readonly (H | NestedRow)[]): (H | RowGroup)[] {
  const out: (H | RowGroup)[] = [];
  for (const item of items) {
    const last = out.at(-1);
    if ("head" in item) out.push(item);
    else if (item.depth === 1 && last && "row" in last) last.children.push(item);
    else out.push({ row: item, children: [] });
  }
  return out;
}
