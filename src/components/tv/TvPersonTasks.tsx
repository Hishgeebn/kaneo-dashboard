import Link from "next/link";
import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import clsx from "clsx";
import { nestSubtasks, paginate, withSections, type AssigneeProgress, type NestedRow, type Section, type TaskItem } from "@/lib/tasks-progress";
import { StatusSelect } from "../StatusSelect";
import { Corner } from "../Card";
import { Avatar } from "./Avatar";
import { PERSON_ROW_HEIGHT, PERSON_ROWS_PER_PAGE } from "./rows";
import { Rotator } from "./Rotator";
import { StackBar, onTrackOf } from "./StackBar";

const ub = { in: tz("Asia/Ulaanbaatar") };

const SECTIONS: Record<Section, { label: string; text: string; bg: string }> = {
  late: { label: "Хоцорсон", text: "text-late", bg: "bg-late" },
  open: { label: "Хийгдэж буй", text: "text-open", bg: "bg-open" },
  done: { label: "Дууссан", text: "text-done", bg: "bg-done" },
};

/**
 * One person (`?assignee=`): left, a card with their %, bar and counts; right, their every task in sections
 * «Хоцорсон», «Хийгдэж буй», «Дууссан» (open late first, then done), each subtask right under its parent with «└»
 * (`nestSubtasks`, `withSections`). The last column moves a task to another column of its project. Pages rotate.
 */
export function TvPersonTasks({
  person,
  all,
  parentOf,
  columnsByProject,
}: {
  person: AssigneeProgress;
  /** Every task of the workspace: a parent's «2/5 дууссан» counts all its subtasks, not only this person's. */
  all: TaskItem[];
  parentOf: Record<string, string>;
  columnsByProject: Record<string, { id: string; name: string }[]>;
}) {
  const rows = nestSubtasks([...person.openTasks, ...person.doneTasks], all, parentOf);
  const counts: Record<Section, number> = { late: person.overdue, open: onTrackOf(person), done: person.done };
  // The select column fits the longest column name of the workspace, so no name is ever cut (1.28 = the select's text size).
  const longest = Math.max(8, ...Object.values(columnsByProject).flatMap((cols) => cols.map((c) => c.name.length)));
  const selectWidth = `calc(${longest} * 1.28ch + 3em)`;
  const pages = paginate(withSections(rows), PERSON_ROWS_PER_PAGE).map((page, i) => (
    <ul key={i}>
      {page.map((item) =>
        "head" in item ? (
          <li key={`head-${item.head}`} className="flex h-[2.78em] items-center gap-[0.7em] border-b border-hairline bg-subtle px-[1.62em]">
            <span aria-hidden className={clsx("size-[0.7em]", SECTIONS[item.head].bg)} />
            <span className="font-heading text-[1.28em] font-bold">{SECTIONS[item.head].label}</span>
            <span className={clsx("font-heading text-[1.28em] font-bold", SECTIONS[item.head].text)}>{counts[item.head]}</span>
          </li>
        ) : (
          <TaskRow key={item.task.id} row={item} columns={columnsByProject[item.task.projectId] ?? []} selectWidth={selectWidth} />
        ),
      )}
    </ul>
  ));

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[24.36em_minmax(0,1fr)] gap-[1.39em]">
      <PersonCard person={person} offices={[...new Set([...person.openTasks, ...person.doneTasks].map((t) => t.projectName))]} />
      <Rotator pages={pages} />
    </div>
  );
}

function PersonCard({ person, offices }: { person: AssigneeProgress; offices: string[] }) {
  const counts = [
    { label: "Хоцорсон", n: person.overdue, text: "text-late" },
    { label: "Хийгдэж буй", n: onTrackOf(person), text: "text-open" },
    { label: "Дууссан", n: person.done, text: "text-done" },
  ];
  return (
    <section data-grow="true" aria-label={person.name} className="relative flex min-h-0 flex-col gap-[1.16em] border border-hairline bg-raised p-[1.62em]">
      <Corner />
      <div className="flex min-w-0 items-center gap-[1.04em]">
        <Avatar personKey={person.key} name={person.name} size="lg" />
        <div className="min-w-0">
          <h2 title={person.name} className="truncate font-heading text-[1.74em] font-bold leading-tight">
            {person.name}
          </h2>
          <p title={offices.join(" · ")} className="truncate text-[1.28em] text-ink-muted">
            {offices.join(" · ")}
          </p>
        </div>
      </div>
      <p className="flex items-end gap-[0.7em]">
        <span className="font-heading text-[5.57em] font-extrabold leading-[0.85] tracking-[-0.03em]">{person.percent}%</span>
        <span className="flex flex-col pb-[0.1em] text-[1.39em] leading-tight">
          <b className="text-done">дууссан</b>
          <span>{person.total} ажлаас</span>
        </span>
      </p>
      <StackBar done={person.done} onTrack={onTrackOf(person)} late={person.overdue} label={person.name} className="h-[1.16em] gap-[0.17em]" />
      <dl className="flex flex-col gap-[0.4em]">
        {counts.map((c) => (
          <div key={c.label} className="flex items-baseline justify-between gap-[1em]">
            <dt className="text-[1.39em]">{c.label}</dt>
            <dd className={clsx("font-heading text-[1.62em] font-bold", c.text)}>{c.n}</dd>
          </div>
        ))}
      </dl>
      <Link
        href="/tasks"
        className="mt-auto flex h-[3.25em] shrink-0 items-center justify-center gap-[0.58em] rounded-[0.58em] border border-control hover:bg-surface"
      >
        <svg className="size-[1.1em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
        <span className="text-[1.28em] font-semibold">Шүүлтүүр цэвэрлэх</span>
      </Link>
    </section>
  );
}

/**
 * The one status cell (never colour alone): «N хоног хоцорсон» red, the due date in amber when it is within 72 h,
 * otherwise the due date or «—». The Kaneo column name appears only in the select.
 */
function status(t: TaskItem) {
  const due = t.dueDate ? format(t.dueDate, "MM/dd", ub) : "—";
  if (t.done) return { label: due, text: "text-ink-muted", dot: "bg-done" };
  if (t.overdue) return { label: `${t.daysLate} хоног хоцорсон`, text: "font-bold text-late", dot: "bg-late" };
  if (t.dueSoon) return { label: due, text: "font-bold text-amber", dot: "bg-amber" };
  return { label: due, text: "text-ink-muted", dot: "bg-open" };
}

/** [indent └] dot | title (+ «2/5») | project | status | select — every column but the title has a fixed width. */
function TaskRow({
  row: { task: t, depth, subtasks },
  columns,
  selectWidth,
}: {
  row: NestedRow;
  columns: { id: string; name: string }[];
  selectWidth: string;
}) {
  const s = status(t);
  return (
    <li className="flex items-center gap-[1.16em] border-b border-divider px-[1.62em]" style={{ height: PERSON_ROW_HEIGHT }}>
      {depth === 1 && <span aria-hidden className="-mt-[1em] ml-[0.4em] h-[1.28em] w-[1.04em] shrink-0 border-b-2 border-l-2 border-rule" />}
      <span aria-hidden className={clsx("size-[0.7em] shrink-0 rounded-full", s.dot)} />
      <span className="flex min-w-0 flex-1 items-center gap-[0.81em]">
        <span title={t.title} className={clsx("truncate text-[1.39em]", depth === 1 ? "font-medium" : "font-semibold")}>
          {t.title}
        </span>
        {subtasks && (
          <span
            title={`${subtasks.done}/${subtasks.total} дэд ажил дууссан`}
            className="shrink-0 whitespace-nowrap rounded-full bg-track px-[0.55em] py-[0.18em] text-[1.28em] font-semibold"
          >
            {subtasks.done}/{subtasks.total} дууссан
          </span>
        )}
      </span>
      <span title={t.projectName} className="w-[5.4em] shrink-0 truncate text-[1.28em] text-ink-muted">
        {t.projectName}
      </span>
      <span title={s.label} className={clsx("w-[10.2em] shrink-0 truncate text-right text-[1.28em]", s.text)}>
        {s.label}
      </span>
      <div className="shrink-0" style={{ width: selectWidth }}>
        <StatusSelect taskId={t.id} value={t.columnId} columns={columns} tv />
      </div>
    </li>
  );
}
