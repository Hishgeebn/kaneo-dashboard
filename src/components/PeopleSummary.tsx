import Link from "next/link";
import clsx from "clsx";
import { filterHref, unassignedLast, UNASSIGNED_KEY, type AssigneeProgress } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { Avatar } from "./tv/Avatar";
import { StackBar, onTrackOf } from "./tv/StackBar";

const SHOWN = 8;

/**
 * «Хүмүүс» on the list view: the 8 people with the most open work, each a link to their own tasks; «Бүх N хүнийг
 * харах» jumps to everyone's cards. The counts wrap under the name instead of running off a 360px screen.
 */
export function PeopleSummary({ people, project, system = "" }: { people: AssigneeProgress[]; project: string; system?: string }) {
  const list = unassignedLast(people);
  return (
    <Card className="p-0">
      <h2 className="flex h-12 items-center border-b border-home-line px-4 text-base font-bold">Хүмүүс</h2>
      <ul>
        {list.slice(0, SHOWN).map((p) => (
          <li key={p.key} className="border-b border-home-line last:border-b-0">
            <Link href={filterHref({ project, assignee: p.key, system, tv: "0" })} className="flex min-h-11 items-center gap-3 px-4 py-2.5 hover:bg-home-soft">
              <Avatar personKey={p.key} name={p.name} className="text-[15px]" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="min-w-0 truncate text-[15px] font-bold">{p.name}</span>
                  <span className="text-[0.875rem] text-home-muted">
                    <b className="text-home-ink">{p.open}</b> дутуу · <b className={clsx(p.overdue > 0 ? "text-late" : "text-home-ink")}>{p.overdue}</b> хоцорсон
                  </span>
                </div>
                <StackBar done={p.done} onTrack={onTrackOf(p)} late={p.overdue} label={p.name} className="h-1.5 gap-0.5" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {list.length > SHOWN && (
        <a href="#by-person" className="flex h-12 items-center justify-center border-t border-home-line text-[15px] font-bold text-home-blue hover:underline">
          Бүх {list.filter((p) => p.key !== UNASSIGNED_KEY).length} хүнийг харах
        </a>
      )}
    </Card>
  );
}
