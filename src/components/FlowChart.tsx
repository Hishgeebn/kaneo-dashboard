import clsx from "clsx";
import { peakIndex, type FlowBucket } from "@/lib/home-charts";

/**
 * Arrived vs decided (resolved + rejected) per day, or per week for 6 months, from the chatbot's `daily[]`, as plain
 * bars (the mock's chart). The busiest bucket gets a dark label with its numbers; it is kept inside the card.
 */
export function FlowChart({ flow, weekly }: { flow: FlowBucket[] | null; weekly: boolean }) {
  const n = flow?.length ?? 0;
  const max = Math.max(1, ...(flow ?? []).map((b) => Math.max(b.arrived, b.decided)));
  const peak = flow ? peakIndex(flow) : -1;
  const ticks = n <= 8 ? null : [...new Set([0, Math.round((n - 1) / 4), Math.round((n - 1) / 2), Math.round((3 * (n - 1)) / 4), n - 1])];
  const p = peak >= 0 && flow ? flow[peak] : null;

  return (
    <section className="flex h-[12.76em] shrink-0 flex-col gap-[0.46em] border border-hairline bg-raised px-[1.39em] py-[1.04em]">
      <div className="flex items-center justify-between gap-[1em]">
        <h2 className="font-heading text-[1.39em] font-bold">{weekly ? "7 хоног бүр" : "Өдөр бүр"}</h2>
        <ul className="flex shrink-0 items-center gap-[1.16em] text-[1.28em] text-ink-muted">
          <li className="flex items-center gap-[0.36em]">
            <span aria-hidden className="size-[0.73em] bg-arrived" />
            ирсэн
          </li>
          <li className="flex items-center gap-[0.36em]">
            <span aria-hidden className="size-[0.73em] bg-done" />
            шийдсэн
          </li>
        </ul>
      </div>
      {!flow || n === 0 ? (
        <p className="flex min-h-0 flex-1 items-center justify-center text-[1.3em] text-ink-muted">Чатботын өдрийн мэдээлэл алга</p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`${weekly ? "7 хоног" : "Өдөр"} бүр ирсэн ба шийдсэн хүсэлт${p ? `. Хамгийн их: ${p.label}, ${p.arrived} ирсэн, ${p.decided} шийдсэн` : ""}`}
            className="relative flex min-h-0 flex-1 items-end gap-[0.35em] border-b border-rule pt-[1.9em]"
          >
            {flow.map((b, i) => (
              <div key={b.label} className="flex h-full min-w-0 flex-1 items-end justify-center gap-[0.12em]">
                <span className="w-[40%] max-w-[0.6em] bg-arrived" style={{ height: `max(0.12em, ${(b.arrived / max) * 100}%)` }} />
                <span className="w-[40%] max-w-[0.6em] bg-done" style={{ height: `max(0.12em, ${(b.decided / max) * 100}%)` }} />
                {i === peak && p && (
                  <span
                    className={clsx(
                      "absolute top-0 whitespace-nowrap bg-ink px-[0.4em] py-[0.05em] text-[1.16em] font-bold text-white",
                      // stays inside the card when the peak is near an edge
                      i < n * 0.2 ? "left-0" : i > n * 0.8 ? "right-0" : "-translate-x-1/2",
                    )}
                    style={i >= n * 0.2 && i <= n * 0.8 ? { left: `${((i + 0.5) / n) * 100}%` } : undefined}
                  >
                    {p.label} · {p.arrived} ирсэн / {p.decided} шийдсэн
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between gap-[0.35em] text-[1.16em] text-ink-muted">
            {ticks
              ? ticks.map((i) => <span key={i}>{flow[i].label}</span>)
              : flow.map((b) => (
                  <span key={b.label} className="min-w-0 flex-1 truncate text-center">
                    {b.label}
                  </span>
                ))}
          </div>
        </>
      )}
    </section>
  );
}
