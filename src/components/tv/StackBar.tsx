import clsx from "clsx";

/**
 * One stacked bar: done | open (on time) | late. The bar always fills its track, so the segments show
 * the share of this row's tasks; the numbers next to it carry the same facts (colour is never the only
 * signal). 2px-ish gaps between segments, rounded only at the outer ends.
 */
export function StackBar({
  done,
  onTrack,
  late,
  label,
  className,
}: {
  done: number;
  onTrack: number;
  late: number;
  label: string;
  className?: string;
}) {
  const parts = [
    { n: done, color: "bg-done" },
    { n: onTrack, color: "bg-open" },
    { n: late, color: "bg-late" },
  ].filter((p) => p.n > 0);

  return (
    <div
      role="img"
      aria-label={`${label}: ${done} дууссан, ${onTrack} хийгдэж буй, ${late} хоцорсон`}
      className={clsx("bar-grow flex h-[1.1em] gap-[0.1em] overflow-hidden rounded-[0.25em]", className)}
    >
      {parts.map((p) => (
        <span key={p.color} className={p.color} style={{ flex: `${p.n} 1 0` }} />
      ))}
    </div>
  );
}

/** Open work that is not late yet (the blue part of a bar). */
export const onTrackOf = (t: { open: number; overdue: number }) => Math.max(0, t.open - t.overdue);
