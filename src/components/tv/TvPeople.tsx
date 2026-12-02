import clsx from "clsx";
import { paginate, unassignedLast, UNASSIGNED_KEY, type AssigneeProgress } from "@/lib/tasks-progress";
import { ROW_HEIGHT, ROWS_PER_PAGE } from "./rows";
import { Rotator } from "./Rotator";
import { StackBar, onTrackOf } from "./StackBar";

/** name | bar | open | late */
const TEMPLATE = "11em minmax(0, 1fr) 3.8em 5.2em";

/** «Хүмүүс»: most open work first, «Хариуцагчгүй» always last. */
export function TvPeople({ people }: { people: AssigneeProgress[] }) {
  const pages = paginate(unassignedLast(people), ROWS_PER_PAGE).map((page, i) => (
    <ul key={i}>
      {page.map((p) => (
        <li
          key={p.key}
          className="grid items-center border-b border-hairline last:border-b-0"
          style={{ gridTemplateColumns: TEMPLATE, columnGap: "1em", height: ROW_HEIGHT }}
        >
          <span title={p.name} className={clsx("truncate text-[1.35em] font-semibold", p.key === UNASSIGNED_KEY && "font-medium text-ink-muted")}>
            {p.name}
          </span>
          <StackBar done={p.done} onTrack={onTrackOf(p)} late={p.overdue} label={p.name} />
          <span className="text-right text-[1.5em] font-bold">{p.open}</span>
          <span className={p.overdue > 0 ? "text-right text-[1.35em] font-bold text-late" : "text-right text-[1.35em] text-ink-muted"}>
            {p.overdue}
          </span>
        </li>
      ))}
    </ul>
  ));
  return <Rotator title="Хүмүүс" template={TEMPLATE} labels={["дутуу", "хоцорсон"]} pages={pages} />;
}
