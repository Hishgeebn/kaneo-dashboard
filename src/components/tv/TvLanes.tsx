import Link from "next/link";
import clsx from "clsx";
import { filterHref, mostLateFirst, paginate, type ProjectProgress } from "@/lib/tasks-progress";
import { ROW_HEIGHT, ROWS_PER_PAGE } from "./rows";
import { Rotator } from "./Rotator";
import { StackBar, onTrackOf } from "./StackBar";

/** «Албад»: one row per project, the most late first (`mostLateFirst`): name | bar | late count. A row opens that project. */
export function TvLanes({ rows }: { rows: ProjectProgress[] }) {
  const pages = paginate(mostLateFirst(rows), ROWS_PER_PAGE).map((page, i) => (
    <ul key={i} className="h-full">
      {page.map((p) => (
        <li key={p.id} className="border-b border-divider last:border-b-0" style={{ height: ROW_HEIGHT }}>
          <Link
            href={filterHref({ project: p.id })}
            className="flex h-full items-center gap-[1.16em] px-[1.39em] hover:bg-surface"
          >
            <span title={p.name} className="w-[5.6em] shrink-0 truncate text-[1.39em] font-bold">
              {p.name}
            </span>
            <StackBar done={p.done} onTrack={onTrackOf(p)} late={p.overdue} label={p.name} className="h-[0.81em] min-w-0 flex-1 gap-[0.12em]" />
            <span className={clsx("w-[1.8em] shrink-0 text-right font-heading text-[1.62em] font-bold", p.overdue > 0 ? "text-late" : "text-ink-muted")}>
              {p.overdue}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  ));
  return <Rotator title="Албад" aside="хоцорсон" pages={pages} className="min-h-0 flex-1" />;
}
