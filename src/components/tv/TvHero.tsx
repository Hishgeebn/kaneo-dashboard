import type { Totals } from "@/lib/tasks-progress";
import { StackBar, onTrackOf } from "./StackBar";

/** «How far along are we?»: the % done, one stacked bar for all tasks, and the three counts as its legend. */
export function TvHero({ summary }: { summary: Totals }) {
  const onTrack = onTrackOf(summary);
  const legend = [
    { n: summary.done, label: "дууссан", color: "bg-done" },
    { n: onTrack, label: "хийгдэж буй", color: "bg-open" },
    { n: summary.overdue, label: "хоцорсон", color: "bg-late" },
  ];
  return (
    <section data-grow="true" aria-label="Ерөнхий явц" className="flex h-[7.6em] shrink-0 items-center gap-[2em]">
      <p className="shrink-0 text-[7.2em] font-extrabold leading-none tracking-tight">{summary.percent}%</p>
      <div className="min-w-0 flex-1">
        <StackBar done={summary.done} onTrack={onTrack} late={summary.overdue} label="Бүх ажил" className="h-[2.4em] rounded-[0.35em]" />
        <p className="mt-[0.5em] text-[1.15em] font-medium text-ink-muted">Нийт {summary.total} ажил</p>
      </div>
      <ul className="flex shrink-0 flex-col gap-[0.25em]">
        {legend.map((l) => (
          <li key={l.label} className="flex items-baseline gap-[0.5em]">
            <span aria-hidden className={`size-[0.8em] self-center rounded-[0.15em] ${l.color}`} />
            <span className="w-[2.4em] text-right text-[1.7em] font-bold leading-tight">{l.n}</span>
            <span className="text-[1.3em] font-medium text-ink-muted">{l.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
