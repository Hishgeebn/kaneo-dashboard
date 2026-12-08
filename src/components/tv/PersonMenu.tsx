"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { UNASSIGNED_KEY } from "@/lib/tasks-progress";
import { Avatar } from "./Avatar";

export type PersonChoice = { key: string; name: string; href: string };

/**
 * «Хүн» filter of the TV: a button (avatar stack «Бүх хүн · N», or the chosen person) that opens a menu of links,
 * «Бүх хүн» first, then EVERY person (never capped), «Хариуцагчгүй» last. The links are built on the server
 * (`filterHref`), so the URL stays the state. Closes on a choice, Escape or a tap outside.
 */
export function PersonMenu({
  all,
  people,
  stack,
  selected,
}: {
  /** «Бүх хүн»: the link without a person. */
  all: string;
  /** Every person, «Хариуцагчгүй» last. */
  people: PersonChoice[];
  /** The few avatars shown on the closed button. */
  stack: { key: string; name: string }[];
  /** The chosen person's key, or "". */
  selected: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const chosen = people.find((p) => p.key === selected);
  const count = people.filter((p) => p.key !== UNASSIGNED_KEY).length;

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const item = "flex h-[2.6em] min-w-0 items-center gap-[0.6em] rounded-[0.45em] px-[0.5em] hover:bg-home-soft";
  return (
    <div ref={box} className="relative min-w-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={clsx(
          "flex h-[3.25em] min-w-[13em] max-w-[22em] items-center gap-[0.7em] rounded-full bg-raised pl-[0.45em] pr-[0.93em] shadow-home-card",
          chosen && "ring-2 ring-home-blue",
        )}
      >
        {chosen ? (
          <Avatar personKey={chosen.key} name={chosen.name} size="sm" />
        ) : (
          <span aria-hidden className="flex shrink-0 -space-x-[0.6em]">
            {stack.map((p) => (
              <Avatar key={p.key} personKey={p.key} name={p.name} size="sm" className="ring-2 ring-white" />
            ))}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-left text-[1.28em] font-bold">
          {chosen ? chosen.name : "Бүх хүн"}
          {!chosen && <span className="font-medium text-home-muted"> · {count}</span>}
        </span>
        <svg className={clsx("size-[1.1em] shrink-0 transition-transform", open && "rotate-180")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <nav
          aria-label="Хүн сонгох"
          className="absolute right-0 top-full z-30 mt-[0.45em] grid max-h-[40em] w-[38em] grid-cols-2 gap-x-[0.7em] gap-y-[0.2em] overflow-y-auto rounded-[1.2em] bg-raised p-[0.45em] shadow-lg ring-1 ring-home-line"
        >
          <Link href={all} scroll={false} onClick={() => setOpen(false)} aria-current={!chosen ? "page" : undefined} className={clsx(item, !chosen && "bg-home-blue-soft")}>
            <span aria-hidden className="flex size-[2.2em] shrink-0 items-center justify-center rounded-full bg-home-soft font-bold">∗</span>
            <span className="min-w-0 flex-1 truncate text-[1.28em] font-semibold">Бүх хүн</span>
            {!chosen && <Check />}
          </Link>
          {people.map((p) => (
            <Link
              key={p.key}
              href={p.href}
              scroll={false}
              onClick={() => setOpen(false)}
              aria-current={p.key === selected ? "page" : undefined}
              className={clsx(item, p.key === selected && "bg-home-blue-soft")}
            >
              <Avatar personKey={p.key} name={p.name} size="sm" />
              <span title={p.name} className={clsx("min-w-0 flex-1 truncate text-[1.28em]", p.key === UNASSIGNED_KEY ? "font-medium text-home-muted" : "font-semibold")}>
                {p.name}
              </span>
              {p.key === selected && <Check />}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

const Check = () => (
  <svg className="size-[1.1em] shrink-0 text-home-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);
