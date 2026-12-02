"use client";

import { useRotation } from "./tv/useRotation";

/** Shows one page at a time and switches every ROTATE_SECONDS; with 2+ pages a «2/3» with dots sits bottom right. */
export function PageCycle({ pages }: { pages: React.ReactNode[] }) {
  const n = pages.length;
  const i = useRotation(n);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div key={i} className="page-fade min-h-0 flex-1">
        {pages[i]}
      </div>
      {n > 1 && (
        <span
          role="status"
          aria-label={`${n} хуудасны ${i + 1}-р хуудас`}
          className="absolute bottom-0 right-0 flex items-center gap-[0.5em] text-[1.2em] text-slate-500"
        >
          <span className="tabular-nums">
            {i + 1}/{n}
          </span>
          <span aria-hidden className="flex items-center gap-[0.3em]">
            {pages.map((_, d) => (
              <span key={d} className={`size-[0.45em] rounded-full ${d === i ? "bg-[#0B63F6]" : "bg-slate-200"}`} />
            ))}
          </span>
        </span>
      )}
    </div>
  );
}
