import type { Totals } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { ProgressBar } from "./ProgressBar";

/** Totals for the current filter: counts, progress bar and overdue. */
export function TaskSummary({ summary }: { summary: Totals }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-800">Ерөнхий явц</h2>
          <p className="mt-1 text-sm text-slate-500">
            {summary.done} / {summary.total} ажил дууссан
          </p>
        </div>
        <p className="text-[40px] font-bold leading-none text-slate-800">{summary.percent}%</p>
      </div>
      <ProgressBar percent={summary.percent} label="Дууссан ажлын хувь" className="mt-3 h-3" />

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Нийт" value={summary.total} tone="text-slate-800" />
        <Stat label="Дууссан" value={summary.done} tone="text-emerald-700" />
        <Stat label="Дутуу" value={summary.open} tone="text-[#0B63F6]" />
        <Stat label="Хугацаа хэтэрсэн" value={summary.overdue} tone={summary.overdue > 0 ? "text-red-600" : "text-slate-500"} />
      </dl>
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-2.5">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className={`mt-0.5 text-[28px] font-bold leading-none ${tone}`}>{value}</dd>
    </div>
  );
}
