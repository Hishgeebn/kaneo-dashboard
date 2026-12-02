import { getDashboard, PERIODS, SOURCES, type PeriodKey, type SourceKey } from "@/lib/dashboard";
import { Header } from "@/components/Header";
import { KpiGrid } from "@/components/KpiGrid";
import { Breakdown } from "@/components/Breakdown";
import { OpenRequests } from "@/components/OpenRequests";
import { OpenWeeks } from "@/components/OpenWeeks";
import { Background } from "@/components/Background";

export default async function Page({ searchParams }: PageProps<"/">) {
  const { period, source } = await searchParams;
  const data = await getDashboard(isPeriod(period) ? period : "1m", isSource(source) ? source : "all");

  return (
    <main className="home-tv relative h-screen overflow-hidden bg-[linear-gradient(180deg,#1A2C6E_0%,#0E1E52_38%,#0A1740_60%,#24398A_78%,#5C7BC8_92%,#AFC2E9_100%)] font-sans">
      <Background />
      <div className="relative z-10 flex h-full flex-col gap-[0.6em] px-tv-side py-[0.7em]">
        <div className="px-[1.2em] pb-[0.2em] pt-[0.3em]">
          <Header data={data} />
        </div>
        <section className="grid min-h-0 flex-1 grid-cols-[62fr_38fr] gap-[0.6em] [&>*]:min-w-0">
          <div className="grid min-h-0 grid-rows-[1fr_14em] gap-[0.6em]">
            <OpenRequests board={data.open} />
            <OpenWeeks weeks={data.openWeeks} />
          </div>
          <div className="grid min-h-0 grid-rows-[1fr_1.15fr] gap-[0.6em]">
            <KpiGrid kpi={data.kpi} />
            <Breakdown data={data} />
          </div>
        </section>
      </div>
    </main>
  );
}

function isPeriod(value: unknown): value is PeriodKey {
  return typeof value === "string" && value in PERIODS;
}

function isSource(value: unknown): value is SourceKey {
  return typeof value === "string" && value in SOURCES;
}
