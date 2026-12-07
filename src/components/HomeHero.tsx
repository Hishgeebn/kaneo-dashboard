import clsx from "clsx";
import { PERIODS, type Dashboard, type PeriodKey } from "@/lib/dashboard";
import { Corner } from "./Card";

/**
 * The period's four numbers as cards: label, number, and a one-line caption under it. All four count the same
 * requests: Зөвшөөрсөн + Татгалзсан = the decisions in «Хэн шийдсэн бэ?»; Татгалзсан splits into rule refusals
 * (Azaa AI, at once) and staff ones. Columns are as wide as their caption needs (`auto`).
 */
export function HomeHero({ kpi, period }: { kpi: Dashboard["kpi"]; period: PeriodKey }) {
  const split = kpi.ruleRejected !== null && kpi.ruleRejected >= 0 ? `дүрмээр ${kpi.ruleRejected} · ажилтан ${kpi.staffRejected}` : undefined;
  return (
    <section aria-label="Үндсэн тоо" className="grid shrink-0 grid-cols-[repeat(4,minmax(0,auto))] gap-[0.93em]">
      <Tile label="Ирсэн" caption={`сүүлийн ${PERIODS[period].label}`} corner>
        {kpi.arrived}
      </Tile>
      <Tile label="Зөвшөөрсөн" tone="text-done">
        {kpi.approved}
      </Tile>
      <Tile label="Татгалзсан" tone="text-late" caption={split}>
        {kpi.rejected}
      </Tile>
      <Tile label="Цуцалсан" tone="text-ink-muted">
        {kpi.cancelled ?? "—"}
      </Tile>
    </section>
  );
}

function Tile({
  label,
  tone,
  caption,
  captionTone,
  corner = false,
  children,
}: {
  label: string;
  tone?: string;
  caption?: string;
  captionTone?: string;
  corner?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-w-0 flex-col gap-[0.46em] border border-hairline bg-raised px-[1.1em] py-[1.16em]">
      {corner && <Corner className="border-l-[1.28em] border-t-[1.28em]" />}
      <p className="truncate text-[1.28em] font-medium text-ink-muted">{label}</p>
      <p className={clsx("whitespace-nowrap font-heading text-[3.25em] font-bold leading-none tracking-[-0.018em]", tone)}>{children}</p>
      <p title={caption} className={clsx("h-[1.25em] truncate text-[1.16em] leading-[1.25]", captionTone ?? "text-ink-muted")}>
        {caption}
      </p>
    </div>
  );
}
