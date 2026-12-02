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
};

export type TaskItem = {
  id: string;
  title: string;
  number: number | null;
  projectId: string;
  projectName: string;
  columnName: string;
  done: boolean;
  overdue: boolean;
  /** Open, not late yet, due within DUE_SOON_HOURS. */
  dueSoon: boolean;
  /** Whole Ulaanbaatar calendar days past the due date (at least 1 when overdue, otherwise 0). */
  daysLate: number;
  dueDate: Date | null;
  assigneeKey: string;
  assigneeName: string;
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

/** Open work: overdue first, then the nearest due date, tasks without a date last. */
function openOrder(a: TaskItem, b: TaskItem) {
  return Number(b.overdue) - Number(a.overdue) || byDue(a, b) || (b.number ?? 0) - (a.number ?? 0);
}

function doneOrder(a: TaskItem, b: TaskItem) {
  return a.projectName.localeCompare(b.projectName) || (b.number ?? 0) - (a.number ?? 0);
}

const DAY_MS = 86_400_000;
/** Ulaanbaatar is UTC+8 all year (no daylight saving). */
const UB_OFFSET_MS = 8 * 3_600_000;
const ubDay = (t: number) => Math.floor((t + UB_OFFSET_MS) / DAY_MS);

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
      const due = task.dueDate ? new Date(task.dueDate) : null;
      const dueDate = due && !Number.isNaN(due.getTime()) ? due : null;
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
        assigneeKey: person.key,
        assigneeName: person.name,
      });
    }
  }
  return items;
}

/** All progress numbers for the page, for the tasks that match `filter`. */
export function buildTaskProgress(
  projects: ProgressProject[],
  members: ProgressMember[],
  now: Date,
  filter: TaskFilter = {},
): TaskProgress {
  const items = toTaskItems(projects, members, now).filter(
    (t) =>
      (!filter.projectId || t.projectId === filter.projectId) &&
      (!filter.assignee || t.assigneeKey === filter.assignee),
  );

  const byProject = projects
    .map((p) => ({ id: p.id, name: p.name, ...totals(items.filter((t) => t.projectId === p.id)) }))
    .filter((p) => p.total > 0);

  const people = new Map<string, TaskItem[]>();
  for (const t of items) people.set(t.assigneeKey, [...(people.get(t.assigneeKey) ?? []), t]);

  const byAssignee = [...people.entries()]
    .map(([key, list]): AssigneeProgress => ({
      key,
      name: list[0].assigneeName,
      ...totals(list),
      openTasks: list.filter((t) => !t.done).sort(openOrder),
      doneTasks: list.filter((t) => t.done).sort(doneOrder),
    }))
    .sort((a, b) => b.open - a.open || b.total - a.total || a.name.localeCompare(b.name));

  return { summary: totals(items), byProject, byAssignee };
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

/** People for the TV board: the order given, but «Хариуцагчгүй» always last. */
export function unassignedLast<T extends { key: string }>(people: readonly T[]): T[] {
  return [...people.filter((p) => p.key !== UNASSIGNED_KEY), ...people.filter((p) => p.key === UNASSIGNED_KEY)];
}
