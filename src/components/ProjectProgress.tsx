import clsx from "clsx";
import { mostLateFirst, type ProjectProgress as Row } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { StackBar, onTrackOf } from "./tv/StackBar";

/** «Албад»: one row per project, the most late first: name, «N хоцорсон», % done and the stacked bar. */
export function ProjectProgress({ rows }: { rows: Row[] }) {
  return (
    <Card className="p-0">
      <h2 className="flex h-12 items-center border-b border-hairline px-4 font-heading text-base font-bold">Албад</h2>
      <ul>
        {mostLateFirst(rows).map((p) => (
          <li key={p.id} className="flex flex-col gap-1.5 border-b border-divider px-4 py-2.5 last:border-b-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 break-words text-[15px] font-bold">{p.name}</span>
              <span className="flex shrink-0 items-baseline gap-3">
                <span className={clsx("text-[0.875rem]", p.overdue > 0 ? "font-bold text-late" : "text-ink-muted")}>{p.overdue} хоцорсон</span>
                <b className="w-11 text-right font-heading text-[15px]">{p.percent}%</b>
              </span>
            </div>
            <StackBar done={p.done} onTrack={onTrackOf(p)} late={p.overdue} label={p.name} className="h-2 gap-0.5" />
          </li>
        ))}
      </ul>
    </Card>
  );
}
