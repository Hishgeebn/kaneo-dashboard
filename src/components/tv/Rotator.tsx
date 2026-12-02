"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { ROTATE_SECONDS } from "@/lib/timing";
import { useRotation } from "./useRotation";

/**
 * A section of the TV board: a heading row (title, then a column label over each number column),
 * and pages of rows. With more than one page it switches every ROTATE_SECONDS (src/lib/timing.ts)
 * and shows a quiet «2/4» with dots; with one page there is no indicator.
 * Motion: the bars grow once, on first load (`data-grow`, dropped after 1.5 s so later pages do not
 * replay it); pages only crossfade. Both are off for reduced motion (see globals.css).
 * The pages are rendered on the server and passed in; this only decides which one is visible.
 */
export function Rotator({
  title,
  template,
  labels,
  pages,
  seconds = ROTATE_SECONDS,
  className,
}: {
  title: string;
  /** CSS grid-template-columns shared by the heading row and every row below it. */
  template: string;
  /** Labels for the columns after the first two (name and bar). */
  labels: string[];
  pages: React.ReactNode[];
  seconds?: number;
  className?: string;
}) {
  const [grow, setGrow] = useState(true);
  const count = pages.length;
  const current = useRotation(count, seconds);

  useEffect(() => {
    const timer = setTimeout(() => setGrow(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (count === 0) return null;

  return (
    <section data-grow={grow} className={clsx("flex min-h-0 flex-col", className)}>
      <div
        className="grid items-baseline border-b border-hairline pb-[0.3em]"
        style={{ gridTemplateColumns: template, columnGap: "1em" }}
      >
        <h2 className="col-span-2 flex items-baseline gap-[1em] text-[1.5em] font-bold leading-none">
          {title}
          {count > 1 && (
            <span role="status" aria-label={`${count} хуудасны ${current + 1}-р хуудас`} className="flex items-center gap-[0.5em] text-[0.75em] font-medium text-ink-muted">
              <span className="tabular-nums">
                {current + 1}/{count}
              </span>
              <span aria-hidden className="flex items-center gap-[0.3em]">
                {pages.map((_, i) => (
                  <span key={i} className={clsx("size-[0.4em] rounded-full", i === current ? "bg-ink" : "bg-hairline")} />
                ))}
              </span>
            </span>
          )}
        </h2>
        {labels.map((l) => (
          <span key={l} className="text-right text-[1.15em] font-medium text-ink-muted">
            {l}
          </span>
        ))}
      </div>
      <div key={current} className="page-fade min-h-0 flex-1">
        {pages[current]}
      </div>
    </section>
  );
}
