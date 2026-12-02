import { tz } from "@date-fns/tz";
import { differenceInCalendarDays, format } from "date-fns";
import type { AssigneeProgress, TaskItem } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { ProgressBar } from "./ProgressBar";
import { OverdueBadge, StatusPill } from "./TaskBadges";

const ub = { in: tz("Asia/Ulaanbaatar") };

/** A card per person with all their tasks: open first, finished ones folded away. */
export function AssigneeCards({ people, now }: { people: AssigneeProgress[]; now: Date }) {
  return (
    <section aria-labelledby="by-person">
      <h2 id="by-person" className="px-1 text-lg font-semibold text-white">
        Хүн бүрийн ажил
      </h2>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        {people.map((p) => (
          <PersonCard key={p.key} person={p} now={now} />
        ))}
      </div>
    </section>
  );
}

function PersonCard({ person, now }: { person: AssigneeProgress; now: Date }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-base font-bold text-[#0B63F6]"
        >
          {person.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-semibold leading-tight text-slate-800">{person.name}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
            <span>
              <b className="font-semibold text-emerald-700">{person.done}</b> / {person.total} дууссан
            </span>
            {person.overdue > 0 && <OverdueBadge count={person.overdue} />}
          </p>
        </div>
        <p className="shrink-0 text-2xl font-bold tabular-nums text-slate-800">{person.percent}%</p>
      </div>
      <ProgressBar percent={person.percent} label={`${person.name}: дууссан ажлын хувь`} className="mt-3" />

      {person.openTasks.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-700">Дутуу ажил алга</p>
      ) : (
        <>
          <p className="mt-3 text-sm font-semibold text-slate-700">Дутуу ажил ({person.openTasks.length})</p>
          <TaskList tasks={person.openTasks} now={now} />
        </>
      )}

      {person.doneTasks.length > 0 && (
        <details className="group mt-2 border-t border-slate-100">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-600 [&::-webkit-details-marker]:hidden">
            <span>Дууссан ажил ({person.doneTasks.length})</span>
            <span aria-hidden className="text-slate-500 transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <TaskList tasks={person.doneTasks} now={now} />
        </details>
      )}
    </Card>
  );
}

function TaskList({ tasks, now }: { tasks: TaskItem[]; now: Date }) {
  return (
    <ul className="divide-y divide-slate-100">
      {tasks.map((t) => (
        <li key={t.id} className="py-2.5">
          <p className="break-words text-sm font-medium leading-snug text-slate-800">
            {t.number !== null && <span className="text-slate-500">#{t.number} </span>}
            {t.title}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <StatusPill name={t.columnName} done={t.done} />
            <span className="min-w-0 break-words text-sm text-slate-600">{t.projectName}</span>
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
  if (!task.overdue) return <span className="text-sm text-slate-600">· {date}</span>;
  const days = Math.max(1, differenceInCalendarDays(now, task.dueDate, ub));
  return (
    <span className="text-sm font-semibold text-red-700">
      · {date} · {days} өдөр хэтэрсэн
    </span>
  );
}
