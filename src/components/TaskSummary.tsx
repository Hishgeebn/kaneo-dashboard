import type { Totals } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { StackBar, onTrackOf } from "./tv/StackBar";

/** «Ерөнхий явц» for the current filter: % done, the stacked bar, and the three counts. */
export function TaskSummary({ summary }: { summary: Totals }) {
  const onTrack = onTrackOf(summary);
  const counts = [
    { n: summary.done, label: "дууссан", color: "text-done" },
    { n: onTrack, label: "хийгдэж буй", color: "text-home-blue" },
    { n: summary.overdue, label: "хоцорсон", color: "text-late" },
  ];
  return (
    <Card className="gap-3 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold">Ерөнхий явц</h2>
        <span className="mr-4 text-sm text-home-muted">{summary.total} ажлаас</span>
      </div>
      <p className="flex items-end gap-2.5">
        <span className="text-[56px] font-extrabold leading-[0.85] tracking-tight">{summary.percent}%</span>
        <span className="text-[15px] font-bold text-done">дууссан</span>
      </p>
      <StackBar done={summary.done} onTrack={onTrack} late={summary.overdue} label="Бүх ажил" className="h-3 gap-0.5" />
      <dl className="grid grid-cols-3 gap-2">
        {counts.map((c) => (
          <div key={c.label} className="flex min-w-0 flex-col">
            <dt className="order-2 text-[0.875rem] text-home-muted">{c.label}</dt>
            <dd className={`order-1 text-lg font-bold ${c.color}`}>{c.n}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
