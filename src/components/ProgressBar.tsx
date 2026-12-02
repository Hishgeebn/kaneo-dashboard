import clsx from "clsx";

/** A thin progress bar: green fill (done) on a grey track. `percent` is 0–100. */
export function ProgressBar({
  percent,
  label,
  className,
  height = "h-2.5",
}: {
  percent: number;
  label: string;
  className?: string;
  /** Tailwind height class; the TV view passes an `em` height so it scales with the screen. */
  height?: string;
}) {
  const value = Math.min(100, Math.max(0, percent));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={clsx("w-full overflow-hidden rounded-full bg-slate-100", height, className)}
    >
      <div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${value}%` }} />
    </div>
  );
}
