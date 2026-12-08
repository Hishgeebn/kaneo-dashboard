import type { Dashboard } from "@/lib/dashboard";
import type { SplitPart } from "@/lib/home-charts";

/** Ring and dot colour per part: AI light blue, staff UFE blue, closed ones grey, open amber (needs attention). */
const TONE: Record<SplitPart["key"], { stroke: string; dot: string }> = {
  ai: { stroke: "stroke-home-ai", dot: "bg-home-ai" },
  person: { stroke: "stroke-home-blue", dot: "bg-home-blue" },
  lapsed: { stroke: "stroke-home-muted", dot: "bg-home-muted" },
  cancelled: { stroke: "stroke-home-grey", dot: "bg-home-grey" },
  open: { stroke: "stroke-home-warn", dot: "bg-home-warn" },
};

/**
 * «Хүсэлт хэрхэн шийдэгдсэн бэ?»: every request that reached the office by how it ended (requestSplit), as a ring with
 * the total in the middle (= «Ирсэн») and one row per part with its count. Rule refusals are named on their own line.
 * Look: the original white card (d9ba140).
 */
export function DecidedBy({ decided }: { decided: Dashboard["decided"] }) {
  return (
    <section aria-label="Хүсэлт хэрхэн шийдэгдсэн бэ?" className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.5em] bg-raised px-[1.62em] py-[1.39em] shadow-home-card">
      <h2 className="text-[1.74em] font-semibold">Хүсэлт хэрхэн шийдэгдсэн бэ?</h2>
      {!decided || decided.total === 0 ? (
        <p className="my-auto text-[1.75em] text-home-muted">Чатботын өгөгдөл алга</p>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 items-center gap-[2em]">
            <Ring parts={decided.parts} total={decided.total} />
            <ul className="flex min-w-0 flex-1 flex-col gap-[0.55em]">
              {decided.parts.map((p) => (
                <li key={p.key} className="flex items-baseline justify-between gap-[0.8em]">
                  <span className="flex min-w-0 items-center gap-[0.45em] text-[1.6em] leading-tight">
                    <span aria-hidden className={`size-[0.55em] shrink-0 rounded-full ${TONE[p.key].dot}`} />
                    <span className="truncate">{p.label}</span>
                  </span>
                  <b className="shrink-0 text-[2.2em] leading-none">{p.count}</b>
                </li>
              ))}
            </ul>
          </div>
          {decided.ruleRejected > 0 && (
            <p className="text-[1.45em] text-home-muted">Үүнээс гадна Azaa дүрмээр шууд {decided.ruleRejected} хүсэлт татгалзсан</p>
          )}
        </>
      )}
    </section>
  );
}

const R = 42; // ring radius in the 100×100 viewBox
const C = 2 * Math.PI * R;
const GAP = 1.2; // a thin white cut between parts

/** The parts as arcs clockwise from 12 o'clock, the total in the middle. */
function Ring({ parts, total }: { parts: SplitPart[]; total: number }) {
  const shown = parts.filter((p) => p.count > 0);
  // Where each arc starts: the lengths of the arcs before it.
  const starts = shown.map((_, i) => shown.slice(0, i).reduce((n, p) => n + (p.count / total) * C, 0));
  return (
    <div role="img" aria-label={`${total} хүсэлт: ${shown.map((p) => `${p.label} ${p.count}`).join(", ")}`} className="relative aspect-square h-full max-h-[15em] min-h-[8em] shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="13" className="stroke-home-line" />
        {shown.map((p, i) => (
          <circle
            key={p.key} cx="50" cy="50" r={R} fill="none" strokeWidth="13" className={TONE[p.key].stroke}
            strokeDasharray={`${Math.max((p.count / total) * C - (shown.length > 1 ? GAP : 0), 0.01)} ${C}`}
            strokeDashoffset={-starts[i]}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[3.6em] font-extrabold tracking-tight">{total}</span>
        <span className="mt-[0.3em] text-[1.45em] text-home-muted">хүсэлт</span>
      </div>
    </div>
  );
}
