import Link from "next/link";
import clsx from "clsx";
import { filterHref, paginate, unassignedLast, UNASSIGNED_KEY, type AssigneeProgress } from "@/lib/tasks-progress";
import { ROW_HEIGHT, ROWS_PER_PAGE } from "./rows";
import { Avatar } from "./Avatar";
import { Rotator } from "./Rotator";
import { StackBar, onTrackOf } from "./StackBar";

/**
 * «Хүмүүс»: most open work first, «Хариуцагчгүй» always last. avatar | name | bar | «N дутуу» «N хоцорсон» (numbers
 * with their words, as in the mock). A row opens that person's tasks (keeping the chosen project and system).
 */
export function TvPeople({ people, project, system }: { people: AssigneeProgress[]; project: string; system: string }) {
  const pages = paginate(unassignedLast(people), ROWS_PER_PAGE).map((page, i) => (
    <ul key={i} className="h-full">
      {page.map((p) => (
        <li key={p.key} className="border-b border-divider last:border-b-0" style={{ height: ROW_HEIGHT }}>
          <Link
            href={filterHref({ project, assignee: p.key, system })}
            className="flex h-full items-center gap-[0.93em] px-[1.39em] hover:bg-surface"
          >
            <Avatar personKey={p.key} name={p.name} />
            <span title={p.name} className={clsx("w-[8.4em] shrink-0 truncate text-[1.39em]", p.key === UNASSIGNED_KEY ? "font-medium text-ink-muted" : "font-semibold")}>
              {p.name}
            </span>
            <StackBar done={p.done} onTrack={onTrackOf(p)} late={p.overdue} label={p.name} className="h-[0.81em] min-w-[2em] flex-1 gap-[0.12em]" />
            <span className="w-[4.6em] shrink-0 whitespace-nowrap text-right text-[1.39em]">
              <b className="font-heading">{p.open}</b> дутуу
            </span>
            <span className="w-[6.2em] shrink-0 whitespace-nowrap text-right text-[1.39em]">
              <b className={clsx("font-heading", p.overdue > 0 ? "text-late" : "text-ink-muted")}>{p.overdue}</b>{" "}
              <span className={p.overdue > 0 ? "text-late" : "text-ink-muted"}>хоцорсон</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  ));
  return <Rotator title="Хүмүүс" pages={pages} className="min-h-0 flex-1" />;
}
