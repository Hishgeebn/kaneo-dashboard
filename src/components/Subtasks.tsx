"use client";

import { createContext, useContext, useId, useState } from "react";
import clsx from "clsx";

const Open = createContext<{ open: boolean; toggle: () => void; id: string } | null>(null);

/** One parent and its subtasks: the toggle (in the parent's row) and the panel share this open state. Open at first (every task in view); the toggle folds them. */
export function SubtaskGroup({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return <Open.Provider value={{ open, toggle: () => setOpen((o) => !o), id }}>{children}</Open.Provider>;
}

/**
 * «2/5 дэд ажил» with a small bar and a chevron that turns when open; a button (Enter / Space work), ≥ 44 px tall.
 * A tap or click lets go of focus again, so a TV list (AutoScroll manual) only waits its normal idle pause.
 */
export function SubtaskToggle({ done, total, tv = false }: { done: number; total: number; tv?: boolean }) {
  const ctx = useContext(Open);
  if (!ctx) return null;
  return (
    <button
      type="button"
      aria-expanded={ctx.open}
      aria-controls={ctx.id}
      title={`${done}/${total} дэд ажил дууссан`}
      onClick={(e) => {
        ctx.toggle();
        if (e.detail > 0) e.currentTarget.blur(); // pointer, not keyboard
      }}
      className={clsx(
        "flex shrink-0 items-center gap-[0.4em] whitespace-nowrap rounded-full bg-home-line px-[0.6em] font-semibold text-home-ink hover:bg-home-blue-soft",
        tv ? "min-h-[2.2em]" : "min-h-11",
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        className={clsx("size-[1em] shrink-0 transition-transform", ctx.open && "rotate-90")}
      >
        <path d="m9 6 6 6-6 6" />
      </svg>
      <span aria-hidden className="h-[0.45em] w-[3em] overflow-hidden rounded-full bg-raised">
        <span className="block h-full bg-done" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
      </span>
      {done}/{total} дэд ажил
    </button>
  );
}

/** The subtasks: a list item holding their own list, shown until the toggle folds it. */
export function SubtaskPanel({ children }: { children: React.ReactNode }) {
  const ctx = useContext(Open);
  return (
    <li id={ctx?.id} hidden={!ctx?.open}>
      <ul>{children}</ul>
    </li>
  );
}
