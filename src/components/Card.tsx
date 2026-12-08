import clsx from "clsx";

/** White rounded card with the boards' blue shadow (the original design, d9ba140), used by the list view /tasks?tv=0. */
export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("relative flex min-h-0 flex-col rounded-[1.5em] bg-raised shadow-home-card", className ?? "p-4")}>{children}</div>;
}
