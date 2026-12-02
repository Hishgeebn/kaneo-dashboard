"use client";

import { useTransition } from "react";
import clsx from "clsx";
import { refreshKaneoData } from "@/app/actions";

/** `large` = taller, 14px text for pages that must work on a phone (touch target 44px). */
export function RefreshButton({ large = false }: { large?: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => refreshKaneoData())}
      className={clsx(
        "inline-flex items-center gap-[0.4em] rounded-full bg-white/10 font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/20 disabled:opacity-60",
        large ? "min-h-11 px-4 text-[0.875rem]" : "px-[0.8em] py-[0.25em] text-[1em]",
      )}
    >
      <svg
        width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        className={clsx(isPending && "animate-spin")}
      >
        <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
      {isPending ? "Татаж байна…" : "Шинэчлэх"}
    </button>
  );
}
