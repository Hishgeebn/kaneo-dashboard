import clsx from "clsx";

/**
 * One stacked bar: done | open (on time) | late, square ends with thin gaps (the mock's bars). The bar always fills
 * its track, so the segments show the share of this row's tasks; the numbers next to it carry the same facts
 * (colour is never the only signal). Pass the height (and gap) in `className`.
 */
export function StackBar({
  done,
  onTrack,
  late,
  label,
  className = "h-[0.81em] gap-[0.12em]",
}: {
  done: number;
  onTrack: number;
  late: number;
  label: string;
  className?: string;
}) {
  const parts = [
    { n: done, color: "bg-done" },
    { n: onTrack, color: "bg-home-blue" },
    { n: late, color: "bg-late" },
  ].filter((p) => p.n > 0);

  return (
    <div role="img" aria-label={`${label}: ${done} дууссан, ${onTrack} хийгдэж буй, ${late} хоцорсон`} className={clsx("bar-grow flex overflow-hidden rounded-full bg-home-line", className)}>
      {parts.map((p) => (
        <span key={p.color} className={p.color} style={{ flex: `${p.n} 1 0` }} />
      ))}
    </div>
  );
}

/** Open work that is not late yet (the blue part of a bar). */
export const onTrackOf = (t: { open: number; overdue: number }) => Math.max(0, t.open - t.overdue);
