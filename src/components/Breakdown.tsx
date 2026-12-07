import type { Dashboard } from "@/lib/dashboard";

/**
 * Two cards side by side: the top request types (bars) and the top rejection reasons. Rows are counted to fit the
 * TV card (4 types, 3 reasons); a type name is one line with «…», a reason at most two lines.
 */
export function Breakdown({ data }: { data: Dashboard }) {
  const types = data.topTypes.slice(0, 4);
  const reasons = data.rejectReasons.slice(0, 3);
  const max = Math.max(1, ...types.map((t) => t.value));

  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 gap-[1.39em]">
      <section className="flex min-h-0 min-w-0 flex-col gap-[0.7em] overflow-hidden border border-hairline bg-raised px-[1.39em] py-[1.16em]">
        <h2 className="font-heading text-[1.39em] font-bold">Хамгийн их ирсэн</h2>
        {types.length === 0 ? (
          <Empty />
        ) : (
          <ul className="flex flex-col gap-[0.6em]">
            {types.map((t) => (
              <li key={t.label} className="flex flex-col gap-[0.23em]">
                <div className="flex items-baseline justify-between gap-[0.7em]">
                  <span title={t.label} className="min-w-0 truncate text-[1.28em] leading-tight">
                    {t.label}
                  </span>
                  <b className="shrink-0 font-heading text-[1.39em] leading-tight">{t.value}</b>
                </div>
                <div aria-hidden className="h-[0.35em] bg-track">
                  <div className="h-full bg-brand" style={{ width: `${(t.value / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex min-h-0 min-w-0 flex-col gap-[0.8em] overflow-hidden border border-hairline bg-raised px-[1.39em] py-[1.16em]">
        <h2 className="font-heading text-[1.39em] font-bold">Дүрмээр татгалзсан шалтгаан</h2>
        {reasons.length === 0 ? (
          <Empty />
        ) : (
          <ul className="flex flex-col gap-[0.8em]">
            {reasons.map((r) => (
              <li key={r.label} className="flex items-center justify-between gap-[0.7em]">
                <span title={r.label} className="line-clamp-2 min-w-0 text-[1.28em] leading-[1.2]">
                  {r.label}
                </span>
                <b className="shrink-0 font-heading text-[1.62em] leading-none text-late">{r.value}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const Empty = () => <p className="text-[1.28em] text-ink-muted">Мэдээлэл алга</p>;
