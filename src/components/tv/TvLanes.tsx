import Link from "next/link";
import clsx from "clsx";
import { filterHref, mostLateFirst, paginate, type ProjectProgress, type Totals } from "@/lib/tasks-progress";
import { ROW_HEIGHT, ROWS_PER_PAGE } from "./rows";
import { Rotator } from "./Rotator";
import { StackBar, onTrackOf } from "./StackBar";

type Lane = Totals & { key: string; name: string; href: string };

/**
 * «Албад»: one row per project, the most late first, under the head «хоцорсноор», in pages of ROWS_PER_PAGE so every row
 * keeps the full TV size. A row: name | bar | % | «N хоцорсон»; it opens `?project=` (keeps the system). The systems
 * have their own card (TvSystems).
 */
export function TvLanes({ projects, system }: { projects: ProjectProgress[]; system: string }) {
  const rows = mostLateFirst(projects).map((p): Lane => ({ ...p, key: p.id, href: filterHref({ project: p.id, system }) }));
  const pages = paginate(rows, ROWS_PER_PAGE).map((page, i) => (
    <ul key={i} className="h-full">
      {page.map((row) => (
        <LaneRow key={row.key} row={row} />
      ))}
    </ul>
  ));
  return <Rotator title="Албад" aside="хоцорсноор" pages={pages} className="min-h-0" />;
}

function LaneRow({ row }: { row: Lane }) {
  return (
    <li className="border-b border-home-line last:border-b-0" style={{ height: ROW_HEIGHT }}>
      <Link href={row.href} className="flex h-full items-center gap-[0.93em] px-[1.39em] hover:bg-home-soft">
        <span title={row.name} className="w-[6.9em] shrink-0 truncate text-[1.39em] font-bold">
          {row.name}
        </span>
        <StackBar done={row.done} onTrack={onTrackOf(row)} late={row.overdue} label={row.name} className="h-[0.81em] min-w-[2em] flex-1 gap-[0.12em]" />
        <span className="w-[3.4em] shrink-0 whitespace-nowrap text-right text-[1.39em] font-bold">{row.percent}%</span>
        <span className={clsx("w-[6.9em] shrink-0 whitespace-nowrap text-right text-[1.39em]", row.overdue > 0 ? "font-bold text-late" : "text-home-muted")}>
          {row.overdue} хоцорсон
        </span>
      </Link>
    </li>
  );
}
