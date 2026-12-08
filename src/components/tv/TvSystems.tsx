import Link from "next/link";
import clsx from "clsx";
import { filterHref, NO_SYSTEM_KEY, type SystemProgress } from "@/lib/tasks-progress";
import { StackBar, onTrackOf } from "./StackBar";

/**
 * «Системүүд»: EVERY system (Kaneo label) at once, never paged, in `bySystem` order (the most late first, «Системгүй»
 * last): small tiles of name and % done over the stacked bar and «N хоцорсон» (red when late). The grid grows a row
 * per 5 systems, and the cards above give up the height. A tile opens `?system=` (keeps the project).
 */
export function TvSystems({ systems, project, system, className }: { systems: SystemProgress[]; project: string; system: string; className?: string }) {
  if (systems.length === 0) return null;
  return (
    <section aria-label="Системүүд" data-grow="true" className={clsx("flex min-h-0 flex-col overflow-hidden rounded-[1.5em] bg-raised shadow-home-card", className)}>
      <div className="flex h-[3.25em] shrink-0 items-center justify-between gap-[1em] border-b border-home-line px-[1.39em]">
        <h2 className="text-[1.39em] font-bold">Системүүд</h2>
        <span className="truncate text-[1.28em] text-home-muted">{systems.length} систем · хоцорсноор</span>
      </div>
      <ul className="grid grid-cols-5 gap-[0.5em] p-[0.7em]">
        {systems.map((s) => (
          <li key={s.key}>
            <Link
              href={filterHref({ project, system: s.key })}
              aria-current={s.key === system ? "page" : undefined}
              className={clsx(
                "flex h-full flex-col justify-center gap-[0.35em] rounded-[0.9em] px-[0.75em] py-[0.55em] hover:bg-home-line",
                s.key === system ? "bg-home-blue-soft ring-2 ring-home-blue" : "bg-home-soft ring-1 ring-home-line",
              )}
            >
              <span className="flex items-baseline justify-between gap-[0.4em] text-[1.16em] leading-[1.2]">
                <span title={s.name} className={clsx("min-w-0 truncate", s.key === NO_SYSTEM_KEY ? "font-medium text-home-muted" : "font-semibold")}>
                  {s.name}
                </span>
                <span className="shrink-0 font-bold">{s.percent}%</span>
              </span>
              <span className="flex items-center gap-[0.5em]">
                <StackBar done={s.done} onTrack={onTrackOf(s)} late={s.overdue} label={s.name} className="h-[0.6em] min-w-[1.5em] flex-1 gap-[0.1em]" />
                <span className={clsx("shrink-0 whitespace-nowrap text-[1.16em] leading-[1.2]", s.overdue > 0 ? "font-bold text-late" : "text-home-muted")}>
                  {s.overdue} хоцорсон
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
