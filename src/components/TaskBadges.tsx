import clsx from "clsx";

/** «N хэтэрсэн» — red, for work past its due date. */
export function OverdueBadge({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-sm font-semibold text-red-700 ring-1 ring-red-200">
      {count} хэтэрсэн
    </span>
  );
}

/** The board column a task is in: green when that column is the final one, blue otherwise. */
export function StatusPill({ name, done }: { name: string; done: boolean }) {
  return (
    <span
      className={clsx(
        "inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-sm font-medium",
        done ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-[#0B63F6]",
      )}
    >
      <span className="truncate">{name}</span>
    </span>
  );
}
