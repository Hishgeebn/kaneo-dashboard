import clsx from "clsx";
import { columnStage, dueWords, type NestedRow, type RowGroup, type TaskItem } from "@/lib/tasks-progress";
import { StatusSelect } from "./StatusSelect";
import { SubtaskGroup, SubtaskPanel, SubtaskToggle } from "./Subtasks";
import { Avatar } from "./tv/Avatar";
import { PERSON_ROW_HEIGHT } from "./tv/rows";

/** Due words colour: late red, soon amber, otherwise grey (never colour alone: the words say it). */
const DUE_TONE = { late: "font-bold text-late", soon: "font-bold text-amber", normal: "text-home-muted", none: "text-home-muted" } as const;

type Props = {
  row: NestedRow;
  /** The task's project columns, for the status select. */
  columns: { id: string; name: string }[];
  now: Date;
  /** Show the assignee (avatar + name): off when the whole list is one person's. */
  who: boolean;
  /** TV board (em sizes, one fixed-height row) or the list view (stacked, fits 360px). */
  tv?: boolean;
  /** TV: width of the status column (fits the longest column name). */
  selectWidth?: string;
  /** The «2/5 дэд ажил» fold button of a parent whose subtasks are listed (TaskGroupRows); otherwise a plain count. */
  toggle?: React.ReactNode;
};

/**
 * A parent and its subtasks (`groupSubtasks`): the parent row is always shown; its subtasks are folded under it until
 * its «2/5 дэд ажил» button opens them. A parent with no listed subtasks has no button.
 */
export function TaskGroupRows({ group: { row, children }, columnsByProject, ...props }: Omit<Props, "row" | "columns" | "toggle"> & {
  group: RowGroup;
  columnsByProject: Record<string, { id: string; name: string }[]>;
}) {
  const cols = (t: TaskItem) => columnsByProject[t.projectId] ?? [];
  if (children.length === 0) return <TaskRow row={row} columns={cols(row.task)} {...props} />;
  // A context parent (someone else's main task, shown to hold this list's subtasks) always names its owner.
  const counts = row.subtasks ?? { done: children.filter((c) => c.task.done).length, total: children.length };
  return (
    <SubtaskGroup>
      <TaskRow row={row} columns={cols(row.task)} toggle={<SubtaskToggle done={counts.done} total={counts.total} tv={props.tv} />} {...props} who={props.who || !!row.context} />
      <SubtaskPanel>
        {children.map((c) => (
          <TaskRow key={c.task.id} row={c} columns={cols(c.task)} {...props} />
        ))}
      </SubtaskPanel>
    </SubtaskGroup>
  );
}

/**
 * One task, readable at a glance: the title big and bold (2 lines at most), under it who · алба · system chips and
 * «2/5 дэд ажил» (the fold button of its subtasks, see TaskGroupRows); the due date in words («3 хоног хоцорсон» red, «Өнөөдөр дуусна» amber) and the
 * board column as a coloured status pill that also changes it. A subtask (depth 1) is indented under its parent, lighter.
 */
export function TaskRow({ row: { task: t, depth, subtasks }, columns, now, who, tv = false, selectWidth, toggle }: Props) {
  const due = dueWords(t, now);
  const child = depth === 1;
  const select = <StatusSelect taskId={t.id} value={t.columnId} columns={columns} tone={columnStage(t)} tv={tv} />;

  if (tv) {
    return (
      <li
        className={clsx("flex items-center gap-[1.16em] border-b border-home-line pr-[1.62em]", child ? "bg-home-soft pl-[3.4em]" : "pl-[1.62em]")}
        style={{ height: PERSON_ROW_HEIGHT }}
      >
        {child && <span aria-hidden className="-mt-[1.2em] h-[1.4em] w-[1.04em] shrink-0 border-b-2 border-l-2 border-home-muted/40" />}
        {who && <Avatar personKey={t.assigneeKey} name={t.assigneeName} />}
        <div className="min-w-0 flex-1">
          <p title={t.title} className={clsx("line-clamp-2 text-[1.45em] leading-[1.2]", child ? "font-semibold" : "font-bold")}>
            {t.title}
          </p>
          <Meta task={t} who={who} subtasks={subtasks} toggle={toggle} className="mt-[0.3em] flex-nowrap overflow-hidden text-[1.16em]" />
        </div>
        <span title={due.text} className={clsx("w-[10.5em] shrink-0 truncate text-right text-[1.28em]", DUE_TONE[due.tone])}>
          {due.text}
        </span>
        <div className="shrink-0" style={{ width: selectWidth }}>
          {select}
        </div>
      </li>
    );
  }

  return (
    <li className={clsx("py-3", child && "border-l-2 border-home-line bg-home-soft pl-3")}>
      <div className="flex items-start gap-3">
        {who && <Avatar personKey={t.assigneeKey} name={t.assigneeName} className="text-[15px]" />}
        <div className="min-w-0 flex-1">
          <p title={t.title} className={clsx("line-clamp-2 break-words text-base leading-snug", child ? "font-semibold" : "font-bold")}>
            {t.title}
          </p>
          <Meta task={t} who={who} subtasks={subtasks} toggle={toggle} className="mt-1 flex-wrap gap-y-1 text-sm" />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <div className="w-full sm:w-56">{select}</div>
        <span className={clsx("text-sm", DUE_TONE[due.tone])}>{due.text}</span>
      </div>
    </li>
  );
}

/** who · алба, the system labels as neutral chips, and the subtask progress of a parent. */
function Meta({ task: t, who, subtasks, toggle, className }: { task: TaskItem; who: boolean; subtasks: NestedRow["subtasks"]; toggle?: React.ReactNode; className: string }) {
  const place = [who ? t.assigneeName : null, t.projectName].filter(Boolean).join(" · ");
  return (
    <p className={clsx("flex min-w-0 items-center gap-x-[0.5em] text-home-muted", className)}>
      <span title={place} className="min-w-0 truncate">
        {place}
      </span>
      {t.labels.map((l) => (
        <span key={l} className="shrink-0 whitespace-nowrap rounded-full bg-home-line px-[0.55em] py-[0.05em] font-medium text-home-ink">
          {l}
        </span>
      ))}
      {toggle ??
        (subtasks && (
        <span title={`${subtasks.done}/${subtasks.total} дэд ажил дууссан`} className="flex shrink-0 items-center gap-[0.4em] whitespace-nowrap font-semibold text-home-ink">
          <span aria-hidden className="h-[0.45em] w-[3em] overflow-hidden rounded-full bg-home-line">
            <span className="block h-full bg-done" style={{ width: `${(subtasks.done / Math.max(1, subtasks.total)) * 100}%` }} />
          </span>
          {subtasks.done}/{subtasks.total} дэд ажил
        </span>
        ))}
    </p>
  );
}
