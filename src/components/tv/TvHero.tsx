import type { Totals } from "@/lib/tasks-progress";
import { Corner } from "../Card";
import { StackBar, onTrackOf } from "./StackBar";

/** «Ерөнхий явц»: the % done, one stacked bar for all tasks, and the three counts (number over its word). */
export function TvHero({ summary }: { summary: Totals }) {
  const onTrack = onTrackOf(summary);
  const counts = [
    { n: summary.done, label: "дууссан", color: "text-done" },
    { n: onTrack, label: "хийгдэж буй", color: "text-open" },
    { n: summary.overdue, label: "хоцорсон", color: "text-late" },
  ];
  return (
    <section data-grow="true" aria-label="Ерөнхий явц" className="relative flex shrink-0 flex-col gap-[0.7em] border border-hairline bg-raised px-[1.39em] py-[1.16em]">
      <Corner />
      <div className="flex items-baseline justify-between gap-[1em]">
        <h2 className="font-heading text-[1.39em] font-bold">Ерөнхий явц</h2>
        <span className="mr-[1em] text-[1.28em] text-ink-muted">{summary.total} ажлаас</span>
      </div>
      <p className="flex items-end gap-[0.81em]">
        <span className="font-heading text-[5.57em] font-extrabold leading-[0.85] tracking-[-0.03em]">{summary.percent}%</span>
        <span className="pb-[0.15em] text-[1.39em] font-semibold text-done">дууссан</span>
      </p>
      <StackBar done={summary.done} onTrack={onTrack} late={summary.overdue} label="Бүх ажил" className="h-[1.16em] gap-[0.17em]" />
      <dl className="flex justify-between gap-[0.6em]">
        {counts.map((c) => (
          <div key={c.label} className="flex flex-col">
            <dt className="order-2 whitespace-nowrap text-[1.28em] leading-tight">{c.label}</dt>
            <dd className={`order-1 font-heading text-[1.62em] font-bold leading-tight ${c.color}`}>{c.n}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
