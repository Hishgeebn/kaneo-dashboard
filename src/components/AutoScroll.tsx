"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { needsScroll, nextOffset, nextPage, scrollPaused, stepScroll, type ScrollState } from "@/lib/auto-scroll";
import { ROTATE_SECONDS, SCROLL_END_PAUSE_MS, SCROLL_IDLE_MS, SCROLL_SECONDS_PER_ROW } from "@/lib/timing";

/**
 * Rows (`<li>`) that scroll slowly downward on their own when they do not fit.
 * - default (the home page's open list): an endless loop; a second copy follows the first so the end joins the start.
 *   With «reduce motion» they jump page by page instead. The top and bottom edges fade (.fade-y).
 * - `manual` (a person's / system's tasks on /tasks): ONE list that can also be scrolled by hand (wheel, touch,
 *   scrollbar). It slides from top to bottom, rests, and goes back to the top (`stepScroll`); it holds still while a
 *   mouse is over it, focus is inside (the status select) or for SCROLL_IDLE_MS after a hand scroll. With «reduce
 *   motion» it only scrolls by hand.
 */
export function AutoScroll({ children, manual = false }: { children: React.ReactNode; manual?: boolean }) {
  return manual ? <HandScroll>{children}</HandScroll> : <Loop>{children}</Loop>;
}

function HandScroll({ children }: { children: React.ReactNode }) {
  const view = useRef<HTMLDivElement>(null);
  const state = useRef<ScrollState>({ top: 0, holdUntil: 0 });
  const userAt = useRef(-Infinity);
  const hovered = useRef(false);
  const focused = useRef(false);

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const touched = () => (userAt.current = performance.now());
    // Our own scrollTop writes also fire «scroll»; only a position we did not set is a hand scroll.
    const onScroll = () => {
      if (Math.abs(el.scrollTop - state.current.top) > 1) {
        state.current = { ...state.current, top: el.scrollTop };
        touched();
      }
    };
    const events = ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"] as const;
    for (const e of events) el.addEventListener(e, touched, { passive: true });
    el.addEventListener("scroll", onScroll, { passive: true });
    const stop = () => {
      for (const e of events) el.removeEventListener(e, touched);
      el.removeEventListener("scroll", onScroll);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return stop;

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const paused = scrollPaused({ hovered: hovered.current, focused: focused.current, now, userAt: userAt.current, idleMs: SCROLL_IDLE_MS });
      const rowPx = (el.querySelector("li") as HTMLElement | null)?.offsetHeight ?? 0;
      const next = stepScroll(state.current, {
        now,
        dtMs: now - last,
        maxTop: el.scrollHeight - el.clientHeight,
        rowPx,
        secondsPerRow: SCROLL_SECONDS_PER_ROW,
        paused,
        endMs: SCROLL_END_PAUSE_MS,
      });
      last = now;
      if (next.top !== state.current.top) el.scrollTop = next.top;
      state.current = next;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      stop();
    };
  }, []);

  return (
    <div
      ref={view}
      onPointerEnter={(e) => e.pointerType === "mouse" && (hovered.current = true)}
      onPointerLeave={() => (hovered.current = false)}
      onFocus={() => (focused.current = true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && (focused.current = false)}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
    >
      <ul>{children}</ul>
    </div>
  );
}

function Loop({ children }: { children: React.ReactNode }) {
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
