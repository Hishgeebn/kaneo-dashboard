import clsx from "clsx";
import type { OpenBoard } from "@/lib/dashboard";
import type { OpenRow } from "@/lib/open-requests";
import { Card } from "./Card";

/**
 * Selected-period open count and the current overdue backlog.
 * PRIVACY: public office TV, so rows carry no student name or code (see OpenRow).
 */
export function OpenRequests({ board, periodOpen }: { board: OpenBoard; periodOpen: number }) {
  const { overdue, rows, unlisted } = board;

  return (
    <Card className="px-[1.2em] py-[0.9em]">
      <div className="flex items-center gap-[3em] border-b border-slate-100 pb-[0.5em]">
        <Stat as="h2" label="Шийдвэрлээгүй хүсэлт" value={periodOpen} className="text-slate-800" />
        <Stat as="p" label="Хугацаа хэтэрсэн" value={overdue} className={overdue > 0 ? "text-amber-500" : "text-slate-400"} />
      </div>

      {rows.length > 0 ? (
        <div className="mt-[0.65em] min-h-0 flex-1 overflow-y-auto" role="region" aria-label="Хугацаа хэтэрсэн хүсэлтүүд" tabIndex={0}>
          <ul className="grid gap-[0.45em]">
            {rows.map((r) => <Row key={r.key} r={r} />)}
          </ul>
        </div>
      ) : overdue === 0 ? (
        <p className="flex flex-1 items-center justify-center text-[2em] text-slate-500">Хугацаа хэтэрсэн хүсэлт алга</p>
      ) : null}
      {unlisted > 0 && <p className="pt-[0.4em] text-[1.1em] text-slate-500">{unlisted} хугацаа хэтэрсэн хүсэлтийн дэлгэрэнгүй ирээгүй</p>}
    </Card>
  );
}

/** The meaning comes first and big, then the number. */
function Stat({ label, value, className, as: Label }: { label: string; value: number; className: string; as: "h2" | "p" }) {
  return (
    <div className="flex items-center gap-[0.5em]">
      <Label className="w-min text-balance text-[2.2em] font-semibold leading-[1.1] text-slate-700">{label}</Label>
      <span className={clsx("text-[5.5em] font-bold leading-none tabular-nums", className)}>{value}</span>
    </div>
  );
}

function Row({ r }: { r: OpenRow }) {
  const location = r.office ? "Алба: " + r.office : "Алба тодорхойгүй";
  const details = [
    r.waitingRole && "Хүлээж буй дүр: " + r.waitingRole,
    r.assignee && "Хариуцагч: " + r.assignee,
    !r.office && r.project && "Kaneo: " + r.project,
  ].filter(Boolean).join(" · ");
  const owner = details ? location + " · " + details : location;
  const type = r.number !== null ? `#${r.number} ${r.type}` : r.type;
  return (
    <li
      className="grid h-[4em] grid-cols-[1fr_10em_13em] items-center gap-x-[1em] border-b border-l-[0.3em] border-b-slate-100 border-l-amber-400 pl-[0.6em]"
    >
      <div className="min-w-0">
        <p className="min-w-0 truncate text-[1.45em] font-semibold leading-tight text-slate-800" title={type}>
          {r.number !== null && <span className="text-slate-400">#{r.number} </span>}
          {r.type}
        </p>
        <p className="min-w-0 truncate text-[1.1em] font-medium text-slate-700" title={owner}>
          {owner}
        </p>
      </div>
      <span className="max-w-full justify-self-start truncate rounded-full bg-blue-50 px-[0.7em] py-[0.15em] text-[1.1em] font-medium text-[#0B63F6]" title={r.status}>
        {r.status}
      </span>
      <div className="min-w-0 text-right">
        <p className="truncate text-[1.35em] font-bold leading-tight text-amber-500" title={r.dueText}>
          {r.dueText}
        </p>
        <p className="text-[1.05em] tabular-nums text-slate-400">{r.due}</p>
      </div>
    </li>
  );
}
