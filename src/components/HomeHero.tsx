import clsx from "clsx";
import { PERIODS, type Dashboard, type PeriodKey } from "@/lib/dashboard";
import { heroTiles } from "@/lib/home-charts";

/**
 * The four numbers as cards: label, number, and a one-line caption under it. They add up (see heroTiles): Ирсэн =
 * Зөвшөөрсөн + Татгалзсан (staff refusals + cancellations) + Шийдвэрлээгүй (the open list's total, now). Rule refusals
 * are left out (see homeTiles). Columns are as wide as their caption needs (`auto`). Look: the original KPI tiles (d9ba140),
 * a round status-coloured icon top right.
 */
export function HomeHero({ kpi, open, period }: { kpi: Dashboard["kpi"]; open: number; period: PeriodKey }) {
  const t = heroTiles(kpi, open);
  return (
    <section aria-label="Үндсэн тоо" className="grid shrink-0 grid-cols-[repeat(4,minmax(0,auto))] gap-[0.93em]">
      <Tile label="Ирсэн" caption={`сүүлийн ${PERIODS[period].label}`} icon={ARRIVED} iconTone="bg-home-blue-soft text-home-blue">
        {t.arrived}
      </Tile>
      <Tile label="Зөвшөөрсөн" tone="text-done" icon={APPROVED} iconTone="bg-home-green-soft text-done">
        {t.approved}
      </Tile>
      <Tile label="Татгалзсан" tone="text-late" icon={REJECTED} iconTone="bg-late-soft text-late">
        {t.rejected}
      </Tile>
      <Tile label="Шийдвэрлээгүй" tone="text-amber" caption="одоо" icon={OPEN} iconTone="bg-home-amber-soft text-amber">
        {t.open}
      </Tile>
    </section>
  );
}

const icon = (paths: React.ReactNode) => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
);
const ARRIVED = icon(<><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>);
const APPROVED = icon(<><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4 12 14.01l-3-3" /></>);
const REJECTED = icon(<><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6M9 9l6 6" /></>);
const OPEN = icon(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>);

function Tile({
  label,
  tone,
  caption,
  icon,
  iconTone,
  children,
}: {
  label: string;
  tone?: string;
  caption?: string;
  icon: React.ReactNode;
  iconTone: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-[0.46em] rounded-[1.5em] bg-raised px-[1.25em] py-[1.16em] shadow-home-card">
      <div className="flex items-center justify-between gap-[0.6em]">
        <p className="truncate text-[1.28em] font-medium text-home-muted">{label}</p>
        <span className={clsx("flex size-[2.25em] shrink-0 items-center justify-center rounded-full text-[1.1em]", iconTone)}>{icon}</span>
      </div>
      <p className={clsx("whitespace-nowrap text-[3.25em] font-bold leading-none tracking-[-0.018em]", tone ?? "text-home-ink")}>{children}</p>
      <p title={caption} className="h-[1.25em] truncate text-[1.16em] leading-[1.25] text-home-muted">
        {caption}
      </p>
    </div>
  );
}
