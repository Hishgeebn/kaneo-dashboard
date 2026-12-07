import clsx from "clsx";
import type { OpenBoard } from "@/lib/dashboard";
import { unlistedText, type OpenRow } from "@/lib/open-requests";
import { AutoScroll } from "./AutoScroll";
import { Corner } from "./Card";

/**
 * Requests that are not done yet: the goal of the home page is to see what is NOT resolved, big.
 * PRIVACY: public office TV, so rows carry no student name or code (see OpenRow).
 */
export function OpenRequests({ board }: { board: OpenBoard }) {
  const { total, overdue, rows, unlisted } = board;
  const note = unlistedText(unlisted);

  return (
    <section className="relative flex min-h-0 flex-1 flex-col border border-hairline bg-raised">
      <Corner />
      <div className="flex h-[4.41em] shrink-0 items-center justify-between gap-[1em] border-b border-hairline px-[1.62em]">
        <Stat as="h2" label="Шийдвэрлээгүй" value={total} />
        {overdue > 0 ? (
          <p className="mr-[1.1em] flex shrink-0 items-center gap-[0.45em] rounded-full bg-late-soft px-[0.73em] py-[0.36em] text-[1.28em] font-bold text-late">
            <span aria-hidden className="size-[0.55em] rounded-full bg-late" />
            {overdue} хугацаа хэтэрсэн
          </p>
        ) : (
          total > 0 && <p className="mr-[1.1em] text-[1.28em] font-semibold text-done">Хугацаа хэтэрсэн алга</p>
        )}
      </div>

      {total === 0 ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[0.4em] text-[1.8em] font-semibold text-ink-muted">
          <svg className="size-[2em] text-done" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <path d="M22 4 12 14.01l-3-3" />
          </svg>
          <p>Шийдвэрлээгүй хүсэлт алга</p>
        </div>
      ) : rows.length === 0 ? (
        <p className="flex min-h-0 flex-1 items-center justify-center text-[1.6em] text-ink-muted">Жагсаалтад харуулах хүсэлт алга</p>
      ) : (
        <AutoScroll>
          {rows.map((r) => (
            <Row key={r.key} r={r} />
          ))}
        </AutoScroll>
      )}
      {total > 0 && note && <p className="shrink-0 truncate border-t border-hairline px-[1.4em] py-[0.35em] text-[1.16em] text-ink-muted">{note}</p>}
    </section>
  );
}

/** The meaning comes first, then the number. */
function Stat({ label, value, as: Label }: { label: string; value: number; as: "h2" | "p" }) {
  return (
    <div className="flex min-w-0 items-baseline gap-[0.93em]">
      <Label className="truncate font-heading text-[1.39em] font-bold">{label}</Label>
      <span className="font-heading text-[1.74em] font-extrabold leading-none text-open tabular-nums">{value}</span>
      {/* the backlog right now, whatever period the tiles above count */}
      <span className="text-[1.28em] text-ink-muted">одоо</span>
    </div>
  );
}

/** Status colour, always with the words: late red, due within 72 h amber, otherwise blue; no due date grey. */
function tone(r: OpenRow) {
  if (r.overdue) return { text: "text-late", dot: "bg-late" };
  if (r.soon) return { text: "text-amber", dot: "bg-amber" };
  if (r.due) return { text: "text-open", dot: "bg-open" };
  return { text: "text-ink-muted", dot: "bg-arrived" };
}

function Row({ r }: { r: OpenRow }) {
  const owner = r.assignee ?? r.office ?? "Хариуцагчгүй";
  const sub = r.number === null ? owner : `${owner} · ${r.status}`;
  const t = tone(r);
  return (
    <li className="flex h-[4.87em] items-center gap-[1.28em] border-b border-divider px-[1.62em]">
      <span className="w-[4.2em] shrink-0 truncate bg-subtle py-[0.4em] text-center font-heading text-[1.16em] font-bold">
        {r.number === null ? "Чатбот" : `#${r.number}`}
      </span>
      <div className="min-w-0 flex-1">
        <p title={r.type} className="truncate text-[1.39em] font-bold leading-tight">
          {r.type}
        </p>
        <p title={sub} className="mt-[0.18em] truncate text-[1.28em] leading-tight text-ink-muted">
          {sub}
        </p>
      </div>
      <div className="flex w-[17.4em] shrink-0 flex-col items-end gap-[0.23em]">
        <p className={clsx("flex max-w-full items-center gap-[0.42em] text-[1.39em] font-bold leading-tight", t.text)}>
          <span aria-hidden className={clsx("size-[0.5em] shrink-0 rounded-full", t.dot)} />
          <span className="truncate">{r.dueText}</span>
        </p>
        {r.due && <p className="text-[1.28em] leading-tight text-ink-muted">Дуусах {r.due}</p>}
      </div>
    </li>
  );
}
