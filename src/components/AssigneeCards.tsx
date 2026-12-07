import { tz } from "@date-fns/tz";
import { differenceInCalendarDays, format } from "date-fns";
import clsx from "clsx";
import { nestSubtasks, type AssigneeProgress, type NestedRow, type TaskItem } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { StatusSelect } from "./StatusSelect";
import { Avatar } from "./tv/Avatar";
import { StackBar, onTrackOf } from "./tv/StackBar";

const ub = { in: tz("Asia/Ulaanbaatar") };

type Board = {
  /** Every task of the workspace: a parent's «2/5 дууссан» counts all its subtasks. */
  all: TaskItem[];
  parentOf: Record<string, string>;
  columnsByProject: Record<string, { id: string; name: string }[]>;
};

/** A card per person with all their tasks: open first, finished ones folded away; subtasks under their parent. */
export function AssigneeCards({ people, now, ...board }: { people: AssigneeProgress[]; now: Date } & Board) {
  return (
    <section aria-labelledby="by-person">
      <h2 id="by-person" className="px-1 font-heading text-lg font-bold text-ink">
        Хүн бүрийн ажил
      </h2>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        {people.map((p) => (
          <PersonCard key={p.key} person={p} now={now} board={board} />
        ))}
      </div>
    </section>
  );
}

function PersonCard({ person, now, board }: { person: AssigneeProgress; now: Date; board: Board }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Avatar personKey={person.key} name={person.name} className="text-[17px]" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-heading text-base font-bold leading-tight">{person.name}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
            <span>
              <b className="font-semibold text-done">{person.done}</b> / {person.total} дууссан
            </span>
            {person.overdue > 0 && <b className="font-semibold text-late">{person.overdue} хоцорсон</b>}
          </p>
        </div>
        <p className="shrink-0 font-heading text-2xl font-bold tabular-nums">{person.percent}%</p>
      </div>
      <StackBar done={person.done} onTrack={onTrackOf(person)} late={person.overdue} label={person.name} className="mt-3 h-2 gap-0.5" />

      {person.openTasks.length === 0 ? (
        <p className="mt-3 bg-subtle px-3 py-2.5 text-sm font-semibold text-done">Дутуу ажил алга</p>
      ) : (
        <>
          <p className="mt-3 text-sm font-semibold">Дутуу ажил ({person.openTasks.length})</p>
          <TaskList rows={nestSubtasks(person.openTasks, board.all, board.parentOf)} now={now} columnsByProject={board.columnsByProject} />
        </>
      )}

      {person.doneTasks.length > 0 && (
        <details className="group mt-2 border-t border-divider">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink-muted [&::-webkit-details-marker]:hidden">
            <span>Дууссан ажил ({person.doneTasks.length})</span>
            <span aria-hidden className="transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <TaskList rows={nestSubtasks(person.doneTasks, board.all, board.parentOf)} now={now} columnsByProject={board.columnsByProject} />
        </details>
      )}
    </Card>
  );
}

function TaskList({ rows, now, columnsByProject }: { rows: NestedRow[]; now: Date; columnsByProject: Board["columnsByProject"] }) {
  return (
    <ul className="divide-y divide-divider">
      {rows.map(({ task: t, depth, subtasks }) => (
        <li key={t.id} className={clsx("py-2.5", depth === 1 && "pl-4")}>
          <p className="break-words text-sm font-medium leading-snug">
            {depth === 1 && (
              <span aria-hidden className="text-ink-muted">
                └{" "}
              </span>
            )}
            {t.number !== null && <span className="text-ink-muted">#{t.number} </span>}
            {t.title}
            {subtasks && (
              <span className="whitespace-nowrap font-normal text-ink-muted">
                {" "}
                · {subtasks.done}/{subtasks.total} дууссан
              </span>
            )}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <div className="w-full sm:w-56">
              <StatusSelect taskId={t.id} value={t.columnId} columns={columnsByProject[t.projectId] ?? []} />
            </div>
            <span className="min-w-0 break-words text-sm text-ink-muted">{t.projectName}</span>
            <DueDate task={t} now={now} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DueDate({ task, now }: { task: TaskItem; now: Date }) {
  if (!task.dueDate) return null;
  const date = format(task.dueDate, "yyyy-MM-dd", ub);
  if (!task.overdue) return <span className={task.dueSoon ? "text-sm font-semibold text-amber" : "text-sm text-ink-muted"}>· {date}</span>;
  const days = Math.max(1, differenceInCalendarDays(now, task.dueDate, ub));
  return (
    <span className="text-sm font-semibold text-late">
      · {date} · {days} өдөр хэтэрсэн
    </span>
  );
}
