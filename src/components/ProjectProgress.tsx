import Link from "next/link";
import clsx from "clsx";
import { mostLateFirst, type Totals } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { StackBar, onTrackOf } from "./tv/StackBar";

type Row = Totals & { id: string; name: string; href?: string };

/**
 * «Албад» (one row per project, the most late first) or, with `title="Системүүд"` and `keepOrder`, the systems in
 * `bySystem` order («Системгүй» last): name, «N хоцорсон», % done and the stacked bar. A row with `href` is a link.
 */
export function ProjectProgress({ rows, title = "Албад", keepOrder = false }: { rows: Row[]; title?: string; keepOrder?: boolean }) {
  return (
    <Card className="p-0">
      <h2 className="flex h-12 items-center border-b border-hairline px-4 font-heading text-base font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-ink-muted">{title} алга</p>
      ) : (
        <ul>
          {(keepOrder ? rows : mostLateFirst(rows)).map((p) => {
            const body = (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 break-words text-[15px] font-bold">{p.name}</span>
                  <span className="flex shrink-0 items-baseline gap-3">
                    <span className={clsx("text-[0.875rem]", p.overdue > 0 ? "font-bold text-late" : "text-ink-muted")}>{p.overdue} хоцорсон</span>
                    <b className="w-11 text-right font-heading text-[15px]">{p.percent}%</b>
                  </span>
                </div>
                <StackBar done={p.done} onTrack={onTrackOf(p)} late={p.overdue} label={p.name} className="h-2 gap-0.5" />
              </>
            );
            const row = "flex flex-col gap-1.5 px-4 py-2.5";
            return (
              <li key={p.id} className="border-b border-divider last:border-b-0">
                {p.href ? (
                  <Link href={p.href} className={clsx(row, "min-h-11 hover:bg-surface")}>
                    {body}
                  </Link>
                ) : (
                  <div className={row}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
