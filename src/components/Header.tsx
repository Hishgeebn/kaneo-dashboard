import Link from "next/link";
import clsx from "clsx";
import { PERIODS, SOURCES, type Dashboard, type PeriodKey, type SourceKey } from "@/lib/dashboard";
import { LiveStatus } from "./LiveStatus";
import { RefreshButton } from "./RefreshButton";
import { todaySplit } from "@/lib/today";

export function Header({ data }: { data: Dashboard }) {
  const { today, loaded } = data;
  const href = (period: PeriodKey, source: SourceKey) => `/?period=${period}&source=${source}`;

  return (
    <header className="flex items-stretch justify-between gap-[1.2em]">
      <div className="shrink-0 pt-[0.2em]">
        <h1 className="text-[1.9em] font-bold leading-tight tracking-tight text-white">
          Сургалтын албаны хүсэлтийн тойм
        </h1>
        <div className="mt-[0.4em] flex flex-wrap items-center gap-[0.5em] text-[1.1em]">
          <Switch
            label="Хугацаа"
            options={(Object.keys(PERIODS) as PeriodKey[]).map((key) => ({
              key,
              label: PERIODS[key].label,
              href: href(key, data.source),
              current: key === data.period,
            }))}
          />
          <Switch
            label="Хүсэлтийн эх сурвалж"
            options={(Object.keys(SOURCES) as SourceKey[]).map((key) => ({
              key,
              label: SOURCES[key],
              href: href(data.period, key),
              current: key === data.source,
            }))}
          />
        </div>
        <div className="mt-[0.4em] flex items-center gap-[0.8em] text-[1em] font-medium text-sky-100/90">
          <RefreshButton />
          <LiveStatus />
          <span>
            Kaneo-оос {loaded.fetchedAt}-д шинэчилсэн ·{" "}
            {loaded.projects.map((p) => `${p.name}: ${p.count}`).join(", ") || "төсөл олдсонгүй"}
            {loaded.chatbotAt && ` · Чатбот: ${loaded.chatbotAt}`}
          </span>
        </div>
        {loaded.chatbotProblem && (
          <p role="status" className="mt-[0.4em] inline-block rounded-full bg-amber-400/20 px-[0.8em] py-[0.15em] text-[1em] font-semibold text-amber-100 ring-1 ring-amber-300/40">
            {loaded.chatbotProblem === "denied"
              ? "Чатботын өгөгдөл тохируулаагүй/эрхгүй"
              : "Чатботын өгөгдөл авахад алдаа гарлаа"}{" "}
            — чатботын хүсэлтийг Kaneo-гийн картаар харуулж байна.
          </p>
        )}
      </div>

      {/* «Өнөөдөр»: fills the header width right of the title, so it reads as one long band. */}
      <div data-today className="relative flex min-w-0 max-w-[62em] flex-1 items-end justify-between gap-[3em] self-start rounded-3xl border border-white/20 bg-gradient-to-b from-[#3D86F8]/95 to-[#0B63F6]/95 px-[2em] py-[0.8em] shadow-xl shadow-blue-900/20 backdrop-blur-md">
        <div className="shrink-0">
          <div className="flex items-baseline gap-[0.6em]">
            <p className="text-[1.4em] font-semibold uppercase tracking-wider text-sky-50">Өнөөдөр</p>
            <p className="text-[1.1em] font-medium text-sky-100">{today.label}</p>
          </div>
          <div className="mt-[0.3em] flex items-end gap-[3em]">
            <Stat label="Ирсэн" value={today.arrived} />
            <Stat label="Шийдвэрлэсэн" value={today.staff + today.ai + today.chatbot} />
          </div>
        </div>
        {/* Today's decisions by type, as big numbers (a thin line separates them from the totals). */}
        <ul aria-label="Өнөөдрийн шийдвэр төрлөөр" className="flex items-end gap-[2.4em] border-l border-white/30 pl-[2.4em]">
          {todaySplit({ arrived: today.arrived, staff: today.staff, ai: today.ai, chatbot: loaded.chatbotAt ? today.chatbot : null }).map((r) => (
            <li key={r.label}>
              <p className="flex items-center gap-[0.4em] text-[1.2em] font-medium leading-tight text-sky-100">
                <span aria-hidden className="size-[0.7em] shrink-0 rounded-full" style={{ background: r.color, boxShadow: "0 0 0 1.5px #fff" }} />
                {r.label}
              </p>
              <p className="text-[3.2em] font-bold leading-none tabular-nums text-white">{r.value}</p>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[1.2em] font-medium leading-tight text-sky-100">{label}</p>
      <p className="text-[3.2em] font-bold leading-none tabular-nums text-white">{value}</p>
    </div>
  );
}

type Option = { key: string; label: string; href: string; current: boolean };

function Switch({ label, options }: { label: string; options: Option[] }) {
  return (
    <nav aria-label={label} className="inline-flex items-center gap-[0.2em] rounded-full bg-white p-[0.2em] shadow-sm">
      {options.map((o) => (
        <Link
          key={o.key}
          href={o.href}
          scroll={false}
          aria-current={o.current ? "page" : undefined}
          className={clsx(
            "rounded-full px-[0.9em] py-[0.35em] transition-colors",
            o.current
              ? "bg-[#0B63F6] font-semibold text-white shadow-sm"
              : "font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700",
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
