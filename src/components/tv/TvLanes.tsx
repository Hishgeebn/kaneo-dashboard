import Link from "next/link";
import clsx from "clsx";
import { filterHref, mostLateFirst, paginate, type ProjectProgress, type SystemProgress, type Totals } from "@/lib/tasks-progress";
import { ROW_HEIGHT, ROWS_PER_PAGE } from "./rows";
import { Rotator } from "./Rotator";
import { StackBar, onTrackOf } from "./StackBar";

type Lane = Totals & { key: string; name: string; href: string };

/**
 * The middle card: «Албад» (one row per project, the most late first) and «Системүүд» (one row per Kaneo label, from
 * `bySystem`: the most late first, «Системгүй» last) take turns, both under the head «хоцорсноор» (sorted by late), in ONE card, each list in pages of ROWS_PER_PAGE, so
 * every row keeps the full TV size. A row: name | bar | % | «N хоцорсон»; it opens `?project=` / `?system=`.
 */
export function TvLanes({ projects, systems, project, system }: { projects: ProjectProgress[]; systems: SystemProgress[]; project: string; system: string }) {
  const lists = [
    {
      title: "Албад",
      rows: mostLateFirst(projects).map((p): Lane => ({ ...p, key: p.id, href: filterHref({ project: p.id, system }) })),
    },
    {
      title: "Системүүд",
      rows: systems.map((s): Lane => ({ ...s, href: filterHref({ project, system: s.key }) })),
    },
  ].filter((l) => l.rows.length > 0);

  const screens = lists.flatMap((list) => paginate(list.rows, ROWS_PER_PAGE).map((rows, i) => ({ key: `${list.title}-${i}`, title: list.title, rows })));
  const pages = screens.map((screen) => (
    <ul key={screen.key} className="h-full">
      {screen.rows.map((row) => (
        <LaneRow key={row.key} row={row} />
      ))}
    </ul>
  ));
  const heads = screens.map((screen) => ({ title: screen.title, aside: "хоцорсноор" }));
  return <Rotator heads={heads} pages={pages} className="min-h-0 flex-1" />;
}

function LaneRow({ row }: { row: Lane }) {
  return (
    <li className="border-b border-divider last:border-b-0" style={{ height: ROW_HEIGHT }}>
      <Link href={row.href} className="flex h-full items-center gap-[0.93em] px-[1.39em] hover:bg-surface">
        <span title={row.name} className="w-[6.9em] shrink-0 truncate text-[1.39em] font-bold">
          {row.name}
        </span>
        <StackBar done={row.done} onTrack={onTrackOf(row)} late={row.overdue} label={row.name} className="h-[0.81em] min-w-[2em] flex-1 gap-[0.12em]" />
        <span className="w-[3.4em] shrink-0 whitespace-nowrap text-right font-heading text-[1.39em] font-bold">{row.percent}%</span>
        <span className={clsx("w-[6.9em] shrink-0 whitespace-nowrap text-right text-[1.39em]", row.overdue > 0 ? "font-bold text-late" : "text-ink-muted")}>
          {row.overdue} хоцорсон
        </span>
      </Link>
    </li>
  );
}
