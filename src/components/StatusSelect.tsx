"use client";

import { useActionState, useEffect, useState } from "react";
import clsx from "clsx";
import { changeTaskStatus, type StatusChange } from "@/app/tasks/actions";
import type { ColumnStage } from "@/lib/tasks-progress";

/** The status pill colours (never colour alone: the column name is the text): done green, in review amber, in progress blue, to do grey. */
const TONES: Record<ColumnStage, string> = {
  done: "bg-home-green-soft text-done",
  review: "bg-home-amber-soft text-amber",
  doing: "bg-home-blue-soft text-home-blue",
  todo: "bg-home-line text-home-ink",
};

/**
 * «Ажлын явц» only: the board column a task is in, as a native select; choosing another column saves it to Kaneo
 * right away (server action `changeTaskStatus`) and says «✓ Хадгалсан» or what went wrong under it.
 * `tv` sizes it in em for the TV frame; the message is then a chip exactly as wide as the select, right under it
 * (it never covers the project or date columns), and it goes away after a few seconds. `tone` (the column's stage)
 * styles it as the row's status pill.
 */
export function StatusSelect({
  taskId,
  value,
  columns,
  tone,
  tv = false,
}: {
  taskId: string;
  /** The column the task is in now (its slug). */
  value: string;
  /** The columns of the task's own project, in board order. */
  columns: { id: string; name: string }[];
  tone?: ColumnStage;
  tv?: boolean;
}) {
  const [state, action, pending] = useActionState(changeTaskStatus.bind(null, taskId), null);
  const [hidden, setHidden] = useState<StatusChange>(null);
  useEffect(() => {
    if (!tv || !state) return;
    const timer = setTimeout(() => setHidden(state), state.ok ? 4000 : 8000);
    return () => clearTimeout(timer);
  }, [state, tv]);
  const message = pending || (tv && hidden === state) ? "" : state ? `${state.ok ? "✓ " : ""}${state.message}` : "";
  // A column that is no longer on the board still shows, so the select never lies about where the task is.
  const options = columns.some((c) => c.id === value) ? columns : [{ id: value, name: value }, ...columns];

  return (
    <form action={action} className={clsx("relative min-w-0", tv && "flex items-center")}>
      <select
        // Remounts when the saved column changes, so the default follows Kaneo (and a failed save snaps back).
        key={value}
        name="status"
        defaultValue={value}
        aria-label="Төлөв солих"
        disabled={pending}
        onChange={(e) => {
          e.currentTarget.form?.requestSubmit();
          if (tv) e.currentTarget.blur(); // lets the TV page rotate again (Rotator holds it while focused)
        }}
        className={clsx(
          "block w-full cursor-pointer truncate border font-semibold focus:border-home-blue focus:outline-none focus:ring-2 focus:ring-home-blue/30 disabled:cursor-wait disabled:opacity-60",
          tone ? `rounded-full border-transparent font-bold ${TONES[tone]}` : "border-home-line bg-raised text-home-ink",
          tv ? "h-[2.18em] px-[0.6em] text-[1.28em]" : "min-h-11 px-3 text-sm",
          !tone && (tv ? "rounded-[0.45em]" : "rounded-[10px]"),
        )}
      >
        {options.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <p
        role="status"
        className={clsx(
          "empty:hidden",
          state?.ok ? "text-done" : "text-late",
          tv
            ? "absolute inset-x-0 top-full z-10 mt-[0.15em] line-clamp-2 rounded-[0.4em] bg-raised px-[0.5em] py-[0.15em] text-[1.05em] font-semibold leading-tight shadow-sm ring-1 ring-home-line"
            : "mt-1 text-sm font-medium",
        )}
      >
        {message}
      </p>
    </form>
  );
}
