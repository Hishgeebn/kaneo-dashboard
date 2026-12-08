"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { ROTATE_SECONDS } from "@/lib/timing";
import { useRotation } from "./useRotation";

/**
 * A card of the TV board: a head row (title, then the page marks and `aside` on the right, so `aside` can head the
 * right-hand number column) and pages of rows. With
 * more than one page it switches every ROTATE_SECONDS (src/lib/timing.ts) and shows «‹ ▬ ▬ 1/2 ›»: the arrows and
 * each bar are buttons that switch the page by hand (the countdown then restarts); with one page there is no indicator. Without a `title` there is no head and the marks float in the bottom-right corner. It holds the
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
  const [current, go] = useRotation(count, seconds, focused);

  useEffect(() => {
    const timer = setTimeout(() => setGrow(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (count === 0) return null;
  const head = heads?.[current] ?? { title, aside };

  const step = "flex h-[2.5em] w-[2em] shrink-0 items-center justify-center text-[1.28em] font-bold text-home-muted hover:text-home-ink";
  // data-pager: using these buttons must not hold the page like the status select does, so the TV keeps rotating.
  const marks = count > 1 && (
    <nav data-pager aria-label="Хуудас солих" className="flex shrink-0 items-center">
      <button type="button" onClick={() => go(current - 1)} aria-label="Өмнөх хуудас" className={step}>
        ‹
      </button>
      <span className="flex items-center">
        {pages.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => go(i)}
            aria-label={`${i + 1}-р хуудас`}
            aria-current={i === current ? "page" : undefined}
            className="group flex h-[2.5em] items-center px-[0.18em]"
          >
            <span className={clsx("h-[0.35em] w-[1.39em]", i === current ? "bg-home-blue" : "bg-home-muted/40 group-hover:bg-home-muted")} />
          </button>
        ))}
      </span>
      <span role="status" aria-label={`${count} хуудасны ${current + 1}-р хуудас`} className="ml-[0.46em] text-[1.28em] font-bold tabular-nums">
        {current + 1}/{count}
      </span>
      <button type="button" onClick={() => go(current + 1)} aria-label="Дараагийн хуудас" className={step}>
        ›
      </button>
    </nav>
  );

  return (
    <section
      data-grow={grow}
      onFocus={(e) => !(e.target as HTMLElement).closest("[data-pager]") && setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      className={clsx("relative flex min-h-0 flex-col overflow-hidden rounded-[1.5em] bg-raised shadow-home-card", className)}
    >
      {head.title !== undefined && (
        <div className="flex h-[3.25em] shrink-0 items-center justify-between gap-[1em] border-b border-home-line px-[1.39em]">
          <h2 className="shrink-0 text-[1.39em] font-bold">{head.title}</h2>
          <div className="flex min-w-0 items-center gap-[0.6em]">
            {head.aside && <span className="truncate text-[1.28em] text-home-muted">{head.aside}</span>}
            {marks}
          </div>
        </div>
      )}
      <div key={current} className="page-fade min-h-0 flex-1 overflow-hidden">
        {pages[current]}
      </div>
      {head.title === undefined && marks && <div className="absolute bottom-[0.6em] right-[1em] z-10 bg-raised px-[0.2em] ring-1 ring-home-line">{marks}</div>}
    </section>
  );
}
