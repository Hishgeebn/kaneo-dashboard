import type { ProjectProgress as Row } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { OverdueBadge } from "./TaskBadges";
import { ProgressBar } from "./ProgressBar";

/** One row per project: done / total, progress bar, open and overdue counts. */
export function ProjectProgress({ rows }: { rows: Row[] }) {
  return (
    <Card className="p-4 sm:p-5">
      <h2 className="text-base font-semibold text-slate-800">Төсөл тус бүрийн явц</h2>
      <ul className="mt-2 divide-y divide-slate-100">
        {rows.map((p) => (
          <li key={p.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 break-words text-sm font-semibold text-slate-800">{p.name}</p>
              <p className="shrink-0 text-sm font-bold tabular-nums text-slate-800">{p.percent}%</p>
            </div>
            <ProgressBar percent={p.percent} label={`${p.name}: дууссан ажлын хувь`} className="mt-2" />
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <span>
                <b className="font-semibold text-emerald-700">{p.done}</b> / {p.total} дууссан
              </span>
              <span>
                Дутуу <b className="font-semibold text-[#0B63F6]">{p.open}</b>
              </span>
              {p.overdue > 0 && <OverdueBadge count={p.overdue} />}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
