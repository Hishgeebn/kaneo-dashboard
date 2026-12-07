"use client";

import { useTransition } from "react";
import clsx from "clsx";
import { refreshKaneoData } from "@/app/actions";

/**
 * «Шинэчлэх», outlined in white on the navy band. `large` = the list view's size (44px touch target, 14px text);
 * otherwise em-sized for the TV.
 */
export function RefreshButton({ large = false }: { large?: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => refreshKaneoData())}
      className={clsx(
        "inline-flex shrink-0 items-center font-semibold text-white ring-1 ring-white/35 transition-colors hover:bg-white/10 disabled:opacity-60",
        large ? "min-h-11 gap-2 rounded-[10px] px-4 text-[0.875rem]" : "h-[2.55em] gap-[0.45em] rounded-[0.45em] px-[1em] text-[1.28em]",
      )}
    >
      <svg
        width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden className={clsx(isPending && "animate-spin")}
      >
        <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
      {isPending ? "Татаж байна…" : "Шинэчлэх"}
    </button>
  );
}
