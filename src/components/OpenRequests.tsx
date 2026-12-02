import clsx from "clsx";
import type { OpenBoard } from "@/lib/dashboard";
import type { OpenRow } from "@/lib/open-requests";
import { paginate } from "@/lib/tasks-progress";
import { Card } from "./Card";
import { PageCycle } from "./PageCycle";

/** TV screen: no scrolling, so the list is cut into pages that rotate. */
const ROWS_PER_PAGE = 8;

/**
 * Requests that are not done yet: the goal of the home page is to see what is NOT resolved, big.
 * PRIVACY: public office TV, so rows carry no student name or code (see OpenRow).
 */
export function OpenRequests({ board }: { board: OpenBoard }) {
  const { total, overdue, rows, unlisted } = board;
  const pages = paginate(rows, ROWS_PER_PAGE).map((page, i) => (
    <ul key={i} className="h-full">
      {page.map((r) => (
        <Row key={r.key} r={r} />
      ))}
    </ul>
  ));

  return (
    <Card className="px-[1.2em] py-[0.9em]">
      <div className="flex items-end justify-between gap-[1em] border-b border-slate-100 pb-[0.5em]">
        <h2 className="text-[1.8em] font-semibold leading-tight text-slate-800">Шийдвэрлээгүй хүсэлт</h2>
        <div className="flex shrink-0 items-end gap-[1.5em]">
          <Stat value={total} label="нийт" className="text-slate-800" />
          <Stat value={overdue} label="хугацаа хэтэрсэн" className={overdue > 0 ? "text-amber-500" : "text-slate-400"} />
        </div>
      </div>

      {total === 0 ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[0.4em] text-[2em] text-slate-500">
          <svg className="size-[2em] text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <path d="M22 4 12 14.01l-3-3" />
          </svg>
          <p>Шийдвэрлээгүй хүсэлт алга</p>
        </div>
      ) : (
        <>
          {rows.length === 0 && <p className="py-[1em] text-center text-[2em] text-slate-500">Хугацаа хэтэрсэн хүсэлт алга</p>}
          <PageCycle pages={rows.length === 0 ? [] : pages} />
          {unlisted > 0 && <p className="pt-[0.4em] text-[1.1em] text-slate-500">Чатботын {unlisted} хүсэлт хугацаандаа явж байна</p>}
        </>
      )}
    </Card>
  );
}

function Stat({ value, label, className }: { value: number; label: string; className: string }) {
  return (
    <p className="flex flex-col items-end">
      <span className={clsx("text-[5.5em] font-bold leading-none tabular-nums", className)}>{value}</span>
      <span className="text-[1.2em] text-slate-500">{label}</span>
    </p>
  );
}

function Row({ r }: { r: OpenRow }) {
  const owner = r.assignee ? `Хариуцагч: ${r.assignee}` : r.office ? `Алба: ${r.office}` : "Хариуцагчгүй";
  const type = r.number !== null ? `#${r.number} ${r.type}` : r.type;
  return (
    <li
      className={clsx(
        "grid h-[4em] grid-cols-[1fr_10em_13em] items-center gap-x-[1em] border-b border-l-[0.3em] border-b-slate-100 pl-[0.6em]",
        r.overdue ? "border-l-amber-400" : "border-l-transparent",
      )}
    >
      <div className="min-w-0">
        <p className="min-w-0 truncate text-[1.45em] font-semibold leading-tight text-slate-800" title={type}>
          {r.number !== null && <span className="text-slate-400">#{r.number} </span>}
          {r.type}
        </p>
        <p className="min-w-0 truncate text-[1.1em] text-slate-500" title={owner}>
          {owner}
        </p>
      </div>
      <span className="max-w-full justify-self-start truncate rounded-full bg-blue-50 px-[0.7em] py-[0.15em] text-[1.1em] font-medium text-[#0B63F6]" title={r.status}>
        {r.status}
      </span>
      <div className="min-w-0 text-right">
        <p className={clsx("truncate text-[1.35em] font-bold leading-tight", r.overdue ? "text-amber-500" : "text-slate-600")} title={r.dueText}>
          {r.dueText}
        </p>
        {r.due && <p className="text-[1.05em] tabular-nums text-slate-400">{r.due}</p>}
      </div>
    </li>
  );
}
