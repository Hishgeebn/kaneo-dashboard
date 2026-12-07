"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { ROTATE_SECONDS } from "@/lib/timing";
import { useRotation } from "./useRotation";

/**
 * A card of the TV board: a head row (title, then the page marks and `aside` on the right, so `aside` can head the
 * right-hand number column) and pages of rows. With
 * more than one page it switches every ROTATE_SECONDS (src/lib/timing.ts) and shows «▬ ▬ 1/2»; with one page there
 * is no indicator. Without a `title` there is no head and the marks float in the bottom-right corner. It holds the
 * page while focus is inside (e.g. the status select). `heads` gives each page its own title and aside (one card that
 * takes turns showing two lists, e.g. «Албад» then «Системүүд»); without it every page uses `title` / `aside`. Motion: bars grow once on first load (`data-grow`, dropped
 * after 1.5 s), pages crossfade; both off for reduced motion (dashboard.css). Pages are rendered on the server.
 */
export function Rotator({
  title,
  aside,
  heads,
  pages,
  seconds = ROTATE_SECONDS,
  className,
}: {
  title?: React.ReactNode;
  aside?: React.ReactNode;
  heads?: { title: React.ReactNode; aside?: React.ReactNode }[];
  pages: React.ReactNode[];
  seconds?: number;
  className?: string;
}) {
  const [grow, setGrow] = useState(true);
  const count = pages.length;
  // Someone is using a control on this page (e.g. the status select): don't switch it away under their finger.
  const [focused, setFocused] = useState(false);
  const current = useRotation(count, seconds, focused);

  useEffect(() => {
    const timer = setTimeout(() => setGrow(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (count === 0) return null;
  const head = heads?.[current] ?? { title, aside };

  const marks = count > 1 && (
    <span role="status" aria-label={`${count} хуудасны ${current + 1}-р хуудас`} className="flex shrink-0 items-center gap-[0.46em]">
      <span aria-hidden className="flex items-center gap-[0.35em]">
        {pages.map((_, i) => (
          <span key={i} className={clsx("h-[0.35em] w-[1.39em]", i === current ? "bg-ink" : "bg-rule")} />
        ))}
      </span>
      <span className="font-heading text-[1.28em] font-bold tabular-nums">
        {current + 1}/{count}
      </span>
    </span>
  );

  return (
    <section
      data-grow={grow}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      className={clsx("relative flex min-h-0 flex-col border border-hairline bg-raised", className)}
    >
      {head.title !== undefined && (
        <div className="flex h-[3.25em] shrink-0 items-center justify-between gap-[1em] border-b border-hairline px-[1.39em]">
          <h2 className="shrink-0 font-heading text-[1.39em] font-bold">{head.title}</h2>
          <div className="flex min-w-0 items-center gap-[1.16em]">
            {head.aside && <span className="truncate text-[1.28em] text-ink-muted">{head.aside}</span>}
            {marks}
          </div>
        </div>
      )}
      <div key={current} className="page-fade min-h-0 flex-1 overflow-hidden">
        {pages[current]}
      </div>
      {head.title === undefined && marks && <div className="absolute bottom-[0.6em] right-[1em] z-10 bg-raised px-[0.5em] py-[0.2em] ring-1 ring-hairline">{marks}</div>}
    </section>
  );
}
