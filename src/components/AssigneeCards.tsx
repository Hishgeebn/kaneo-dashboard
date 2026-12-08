import { groupSubtasks, nestSubtasks, type AssigneeProgress, type NestedRow, type TaskItem } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { TaskGroupRows } from "./TaskRow";
import { Avatar } from "./tv/Avatar";
import { StackBar, onTrackOf } from "./tv/StackBar";

type Board = {
  /** Every task of the workspace: a parent's «2/5 дууссан» counts all its subtasks. */
  all: TaskItem[];
  parentOf: Record<string, string>;
  columnsByProject: Record<string, { id: string; name: string }[]>;
};

/**
 * A card per person with all their tasks (TaskRow, the TV's row look, stacked): open first (late, in progress, to do),
 * finished ones folded away; subtasks under their parent. `system`: the one card is a system's tasks (`?system=`), so
 * it has no avatar and every row names its assignee.
 */
export function AssigneeCards({ people, now, system = false, ...board }: { people: AssigneeProgress[]; now: Date; system?: boolean } & Board) {
  return (
    <section aria-labelledby="by-person">
      <h2 id="by-person" className="px-1 text-lg font-bold text-white">
        {system ? "Системийн ажил" : "Хүн бүрийн ажил"}
      </h2>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        {people.map((p) => (
          <PersonCard key={p.key} person={p} now={now} board={board} system={system} />
        ))}
      </div>
    </section>
  );
}

function PersonCard({ person, now, board, system }: { person: AssigneeProgress; now: Date; board: Board; system: boolean }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-3">
        {!system && <Avatar personKey={person.key} name={person.name} className="text-[17px]" />}
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-bold leading-tight">{person.name}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-home-muted">
            <span>
              <b className="font-semibold text-done">{person.done}</b> / {person.total} дууссан
            </span>
            {person.overdue > 0 && <b className="font-semibold text-late">{person.overdue} хоцорсон</b>}
          </p>
        </div>
        <p className="shrink-0 text-2xl font-bold tabular-nums">{person.percent}%</p>
      </div>
      <StackBar done={person.done} onTrack={onTrackOf(person)} late={person.overdue} label={person.name} className="mt-3 h-2 gap-0.5" />

      {person.openTasks.length === 0 ? (
        <p className="mt-3 bg-home-soft px-3 py-2.5 text-sm font-semibold text-done">Дутуу ажил алга</p>
      ) : (
        <>
          <p className="mt-3 text-sm font-semibold">Дутуу ажил ({person.openTasks.length})</p>
          <TaskList rows={nestSubtasks(person.openTasks, board.all, board.parentOf)} now={now} columnsByProject={board.columnsByProject} who={system} />
        </>
      )}

      {person.doneTasks.length > 0 && (
        <details className="group mt-2 border-t border-home-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-home-muted [&::-webkit-details-marker]:hidden">
            <span>Дууссан ажил ({person.doneTasks.length})</span>
            <span aria-hidden className="transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <TaskList rows={nestSubtasks(person.doneTasks, board.all, board.parentOf)} now={now} columnsByProject={board.columnsByProject} who={system} />
        </details>
      )}
    </Card>
  );
}

function TaskList({ rows, now, columnsByProject, who }: { rows: NestedRow[]; now: Date; columnsByProject: Board["columnsByProject"]; who: boolean }) {
  return (
    <ul className="divide-y divide-home-line">
      {groupSubtasks<never>(rows).map((group) => (
        <TaskGroupRows key={group.row.task.id} group={group} columnsByProject={columnsByProject} now={now} who={who} />
      ))}
    </ul>
  );
}
