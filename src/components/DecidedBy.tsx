import type { Dashboard } from "@/lib/dashboard";
import type { SplitPart } from "@/lib/home-charts";

/** Bar and dot colour per part: AI light blue, staff UFE blue, closed ones grey, open amber (needs attention). */
const TONE: Record<SplitPart["key"], string> = {
  ai: "bg-home-ai",
  person: "bg-home-blue",
  lapsed: "bg-home-muted",
  cancelled: "bg-home-grey",
  open: "bg-home-warn",
  // the rest of the open, paler: not the office's to decide one by one
  groups: "bg-home-warn/55",
  approved: "bg-home-done-on-dark",
  student: "bg-home-warn/25",
};

/**
 * «Хүсэлт хэрхэн шийдэгдсэн бэ?» as two groups, each with its own total, bar and legend (requestSplit): what the period
 * decided or cancelled, and what waits now. They are different populations (older arrivals decided now, open of any
 * age), so they are never one ring or one sum (хэрэглэгчийн шийдвэр, 2026-12-21). `period` is the dative («1 сард»).
 * Rule refusals are named on their own line. Look: the original white card (d9ba140); bars as on /tasks (StackBar).
 */
export function DecidedBy({ decided, period }: { decided: Dashboard["decided"]; period: string }) {
  return (
    <section aria-label="Хүсэлт хэрхэн шийдэгдсэн бэ?" className="relative flex min-h-0 flex-1 flex-col gap-[0.6em] overflow-hidden rounded-[1.5em] bg-raised px-[1.62em] py-[1.39em] shadow-home-card">
      <h2 className="text-[1.74em] font-semibold">Хүсэлт хэрхэн шийдэгдсэн бэ?</h2>
      {!decided || decided.total === 0 ? (
        <p className="my-auto text-[1.75em] text-home-muted">Чатботын өгөгдөл алга</p>
      ) : (
        <>
          <Group title={`Сүүлийн ${period} шийдэгдсэн`} total={decided.closed} parts={decided.parts.filter((p) => p.group === "closed")} />
          <Group title="Одоо хүлээгдэж буй" total={decided.open} parts={decided.parts.filter((p) => p.group === "open")} />
          {decided.ruleRejected > 0 && (
            <p className="mt-auto text-[1.2em] leading-tight text-home-muted">Үүнээс гадна Azaa дүрмээр шууд {decided.ruleRejected} хүсэлт татгалзсан</p>
          )}
        </>
      )}
    </section>
  );
}

/** «Title total», one bar of the parts (each its share of this group only), then the parts two to a row. */
function Group({ title, total, parts }: { title: string; total: number; parts: SplitPart[] }) {
  const shown = parts.filter((p) => p.count > 0);
  return (
    <div className="flex flex-col gap-[0.35em]">
      <h3 className="flex items-baseline gap-[0.5em]">
        <span className="text-[1.5em] font-semibold leading-tight">{title}</span>
        <span className="text-[2.3em] font-extrabold leading-none tabular-nums">{total}</span>
      </h3>
      <div role="img" aria-label={`${title} ${total}: ${shown.map((p) => `${p.label} ${p.count}`).join(", ")}`} className="flex h-[1em] gap-[0.15em] overflow-hidden rounded-full bg-home-line">
        {shown.map((p) => (
          <span key={p.key} className={TONE[p.key]} style={{ flex: `${p.count} 1 0` }} />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-[1.6em] gap-y-[0.15em]">
        {parts.map((p) => (
          <li key={p.key} className="flex items-baseline justify-between gap-[0.6em]">
            <span className="flex min-w-0 items-center gap-[0.45em] text-[1.3em] leading-tight">
              <span aria-hidden className={`size-[0.55em] shrink-0 rounded-full ${TONE[p.key]}`} />
              <span className="truncate">{p.label}</span>
            </span>
            <b className="shrink-0 text-[1.5em] leading-tight">{p.count}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
