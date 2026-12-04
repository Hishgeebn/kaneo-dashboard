import type { Dashboard } from "@/lib/dashboard";
import { Card } from "./Card";

const aiColor = "#1464F4";
const staffColor = "#E3EAF8";
const ringTrack = "#D4DEEF";
const percent = new Intl.NumberFormat("mn-MN", { style: "percent" });

export function AzaaResolutionCard({ kpi }: { kpi: Dashboard["kpi"] }) {
  const { aiBreakdownComplete, aiResolved, staffResolved, resolved } = kpi;
  const aiShare = aiBreakdownComplete && resolved > 0 ? aiResolved / resolved : null;
  const staffShare = aiShare !== null && staffResolved !== null ? staffResolved / resolved : null;
  const aiPercent = aiShare === null ? "—" : percent.format(aiShare);
  const counts = [
    { label: "Azaa AI", value: aiBreakdownComplete ? aiResolved : aiResolved > 0 ? "≥ " + aiResolved : "—", color: aiColor },
    { label: "Ажилтан", value: staffResolved ?? "—", color: staffColor },
    { label: "Нийт шийдвэрлэсэн", value: resolved },
  ];

  return (
    <Card className="px-[1.5em] py-[1.1em] text-[#17233D]">
      <h2 className="text-[1.65em] font-semibold leading-tight">Azaa AI-ийн шийдвэрлэлт</h2>
      <div className="mt-[0.65em] flex min-h-0 flex-1 items-center gap-[1.6em]">
        <figure
          className="group relative grid w-[30%] shrink-0 place-items-center self-stretch rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1464F4]"
          aria-label={aiShare === null ? "Azaa AI-ийн задаргаа дутуу" : "Azaa AI · " + aiPercent}
          aria-describedby={aiShare === null ? undefined : "azaa-resolution-tooltip"}
          tabIndex={aiShare === null ? undefined : 0}
        >
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" fill="none" strokeWidth="11">
            <circle cx="50" cy="50" r="43" stroke={ringTrack} />
            <g transform="rotate(-90 50 50)">
              <DonutArc color={staffColor} share={staffShare ?? 0} start={aiShare ?? 0} />
              <DonutArc color={aiColor} share={aiShare ?? 0} rounded />
            </g>
          </svg>
          <span aria-hidden="true" className="absolute text-[3.05em] font-bold leading-none tracking-[-0.06em] tabular-nums">{aiPercent}</span>
          {aiShare !== null && (
            <div
              id="azaa-resolution-tooltip"
              role="tooltip"
              className="pointer-events-none invisible absolute bottom-full left-0 z-20 mb-[0.4em] whitespace-nowrap rounded-xl bg-[#17233D] px-[0.7em] py-[0.4em] text-[1.1em] text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100 motion-reduce:transition-none"
            >
              <p>Azaa AI · {aiResolved} хүсэлт · {aiPercent}</p>
              {staffShare !== null && <p>Ажилтан · {staffResolved} хүсэлт · {percent.format(staffShare)}</p>}
            </div>
          )}
        </figure>
        <div className="min-w-0 flex-1 rounded-2xl border border-[#E3EAF8] bg-[#F7F9FD] px-[1.1em] py-[0.75em]">
          <dl className="flex flex-col gap-[0.6em]">
            {counts.map(({ label, value, color }) => (
              <div key={label} className={color ? "flex items-center justify-between gap-[0.7em]" : "mt-[0.12em] flex items-center justify-between gap-[0.7em] border-t border-[#E3EAF8] pt-[0.5em]"}>
                <dt className="flex min-w-0 items-center gap-[0.4em] text-[1.6em] font-medium leading-tight">
                  {color && <span aria-hidden="true" className="size-[0.62em] shrink-0 rounded-full" style={{ backgroundColor: color }} />}
                  {label}
                </dt>
                <dd className="text-[2.2em] font-bold leading-none tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {!aiBreakdownComplete && <p className="mt-[0.45em] text-[1.08em] leading-tight text-slate-500">AI задаргаа дутуу</p>}
        </div>
      </div>
    </Card>
  );
}

function DonutArc({ color, share, start = 0, rounded = false }: { color: string; share: number; start?: number; rounded?: boolean }) {
  return (
    <circle
      cx="50"
      cy="50"
      r="43"
      pathLength="100"
      stroke={color}
      strokeLinecap={rounded && share > 0 && share < 1 ? "round" : "butt"}
      className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
      style={{ strokeDasharray: `${share * 100} 100`, strokeDashoffset: -start * 100 }}
    />
  );
}
