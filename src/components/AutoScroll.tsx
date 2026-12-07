"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { needsScroll, nextOffset, nextPage } from "@/lib/auto-scroll";
import { ROTATE_SECONDS, SCROLL_SECONDS_PER_ROW } from "@/lib/timing";

/**
 * Rows (`<li>`) that scroll slowly downward in a loop when they do not fit; a second copy follows the
 * first so the end joins the start. With «reduce motion» they jump page by page instead. While scrolling, the
 * top and bottom edges fade (.fade-y) so a half-scrolled row fades out instead of looking cut off.
 */
export function AutoScroll({ children }: { children: React.ReactNode }) {
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLUListElement>(null);
  const offset = useRef(0); // a ref, so a data refresh keeps the position
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const check = () => setOverflow(needsScroll(first.current?.offsetHeight ?? 0, view.current?.clientHeight ?? 0));
    check();
    const ro = new ResizeObserver(check);
    if (view.current) ro.observe(view.current);
    if (first.current) ro.observe(first.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const t = track.current;
    const set = () => t && (t.style.transform = `translateY(${-offset.current}px)`);
    if (!overflow) {
      offset.current = 0;
      if (t) t.style.transform = "";
      return;
    }
    const rowPx = () => (first.current?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    const copyPx = () => first.current?.offsetHeight ?? 0;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = setInterval(() => {
        offset.current = nextPage(offset.current, view.current?.clientHeight ?? 0, rowPx(), copyPx());
        set();
      }, ROTATE_SECONDS * 1000);
      return () => clearInterval(id);
    }

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      offset.current = nextOffset(offset.current, now - last, rowPx(), copyPx(), SCROLL_SECONDS_PER_ROW);
      last = now;
      set();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [overflow]);

  return (
    <div ref={view} className={clsx("min-h-0 flex-1 overflow-hidden", overflow && "fade-y")}>
      <div ref={track} className="will-change-transform">
        <ul ref={first}>{children}</ul>
        {overflow && (
          <ul aria-hidden inert>
            {children}
          </ul>
        )}
      </div>
    </div>
  );
}
