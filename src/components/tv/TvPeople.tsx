import Link from "next/link";
import clsx from "clsx";
import { filterHref, paginate, unassignedLast, UNASSIGNED_KEY, type AssigneeProgress } from "@/lib/tasks-progress";
import { ROW_HEIGHT, ROWS_PER_PAGE } from "./rows";
import { Avatar } from "./Avatar";
import { Rotator } from "./Rotator";

/**
 * «Хүмүүс»: most open work first, «Хариуцагчгүй» always last. avatar | name | open | late, under ONE column head
 * «дутуу · хоцорсон». A row opens that person's tasks (keeping the chosen project).
 */
export function TvPeople({ people, project }: { people: AssigneeProgress[]; project: string }) {
  const pages = paginate(unassignedLast(people), ROWS_PER_PAGE).map((page, i) => (
    <ul key={i} className="h-full">
      {page.map((p) => (
        <li key={p.key} className="border-b border-divider last:border-b-0" style={{ height: ROW_HEIGHT }}>
          <Link
            href={filterHref({ project, assignee: p.key })}
            className="flex h-full items-center gap-[0.93em] px-[1.39em] hover:bg-surface"
          >
            <Avatar personKey={p.key} name={p.name} />
            <span title={p.name} className={clsx("w-[12em] min-w-0 shrink truncate text-[1.39em]", p.key === UNASSIGNED_KEY ? "font-medium text-ink-muted" : "font-semibold")}>
              {p.name}
            </span>
            <span className="ml-auto w-[2.4em] shrink-0 text-right font-heading text-[1.62em] font-bold">{p.open}</span>
            <span className={clsx("w-[3.6em] shrink-0 text-right font-heading text-[1.62em] font-bold", p.overdue > 0 ? "text-late" : "text-ink-muted")}>
              {p.overdue}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  ));
  return <Rotator title="Хүмүүс" aside="дутуу · хоцорсон" pages={pages} className="min-h-0 flex-1" />;
}
