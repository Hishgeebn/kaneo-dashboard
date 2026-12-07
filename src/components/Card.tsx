import clsx from "clsx";

/** Square white card with a hairline outline (the design mock's card), used by the list view /tasks?tv=0. */
export function Card({ className, corner = false, children }: { className?: string; corner?: boolean; children: React.ReactNode }) {
  return (
    <div className={clsx("relative flex min-h-0 flex-col border border-hairline bg-raised", className ?? "p-4")}>
      {corner && <Corner className="border-l-[18px] border-t-[18px]" />}
      {children}
    </div>
  );
}

/** The mock's small neon triangle in a card's top-right corner (decoration). Pass its size as border widths. */
export function Corner({ className = "border-l-[1.62em] border-t-[1.62em]" }: { className?: string }) {
  return <span aria-hidden className={clsx("pointer-events-none absolute right-0 top-0 size-0 border-l-transparent border-t-neon", className)} />;
}
