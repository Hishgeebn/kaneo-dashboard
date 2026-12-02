import clsx from "clsx";
import type { WeekOpen } from "@/lib/open-requests";
import { Card } from "./Card";

/** Bars of how many requests were still unresolved at the end of each week. Plain HTML/CSS. */
export function OpenWeeks({ weeks }: { weeks: WeekOpen[] | null }) {
  const max = Math.max(1, ...(weeks ?? []).map((w) => w.open));

  return (
    <Card className="px-[1.2em] py-[0.8em]">
      <div className="flex items-baseline justify-between gap-[1em]">
        <h2 className="text-[1.4em] font-semibold leading-tight text-slate-800">7 хоног бүрийн эцэст шийдвэрлээгүй байсан</h2>
        <p className="shrink-0 text-[1.1em] text-slate-500">сүүлийн 8 долоо хоног</p>
      </div>
      {weeks === null ? (
        <p className="flex min-h-0 flex-1 items-center justify-center text-[1.2em] text-slate-500">
          7 хоногийн мэдээлэл авч чадсангүй. Дараагийн шинэчлэлтээр дахин оролдоно.
        </p>
      ) : (
        <ol className="grid min-h-0 flex-1 gap-[0.8em]" style={{ gridTemplateColumns: `repeat(${weeks.length}, 1fr)` }}>
          {weeks.map((w) => (
            <li key={w.label} aria-label={`${w.label}: ${w.open} хүсэлт`} className="grid min-h-0 grid-rows-[auto_1fr_auto] justify-items-center">
              <span className={clsx("text-[1.6em] font-bold leading-tight tabular-nums", w.current ? "text-[#0B63F6]" : "text-slate-800")}>{w.open}</span>
              <div className="flex min-h-0 w-full items-end">
                <div
                  className={clsx("min-h-[0.15em] w-full rounded-t-[0.4em] bg-[#0B63F6]", !w.current && "opacity-40")}
                  style={{ height: `${(w.open / max) * 100}%` }}
                />
              </div>
              <span className={clsx("pt-[0.2em] text-[1.15em]", w.current ? "font-semibold text-slate-800" : "text-slate-500")}>{w.label}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
