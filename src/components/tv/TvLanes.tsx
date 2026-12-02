import { paginate, type ProjectProgress } from "@/lib/tasks-progress";
import { ROW_HEIGHT, ROWS_PER_PAGE } from "./rows";
import { Rotator } from "./Rotator";
import { StackBar, onTrackOf } from "./StackBar";

/** name | bar | % done | late */
const TEMPLATE = "17em minmax(0, 1fr) 5em 5.2em";

/** «Албад»: one lane per project, in Kaneo's order. */
export function TvLanes({ rows }: { rows: ProjectProgress[] }) {
  const pages = paginate(rows, ROWS_PER_PAGE).map((page, i) => (
    <ul key={i}>
      {page.map((p) => (
        <li
          key={p.id}
          className="grid items-center border-b border-hairline last:border-b-0"
          style={{ gridTemplateColumns: TEMPLATE, columnGap: "1em", height: ROW_HEIGHT }}
        >
          <span title={p.name} className="truncate text-[1.35em] font-semibold">
            {p.name}
          </span>
          <StackBar done={p.done} onTrack={onTrackOf(p)} late={p.overdue} label={p.name} />
          <span className="text-right text-[1.5em] font-bold">{p.percent}%</span>
          <span className={p.overdue > 0 ? "text-right text-[1.35em] font-bold text-late" : "text-right text-[1.35em] text-ink-muted"}>
            {p.overdue}
          </span>
        </li>
      ))}
    </ul>
  ));
  return <Rotator title="Албад" template={TEMPLATE} labels={["дууссан", "хоцорсон"]} pages={pages} />;
}
