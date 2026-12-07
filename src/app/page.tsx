import { getDashboard, PERIODS, type PeriodKey } from "@/lib/dashboard";
import { HomeTopBar } from "@/components/HomeTopBar";
import { HomeHero } from "@/components/HomeHero";
import { OpenRequests } from "@/components/OpenRequests";
import { FlowChart } from "@/components/FlowChart";
import { DecidedBy } from "@/components/DecidedBy";
import { Breakdown } from "@/components/Breakdown";

/** The chatbot's student requests on the office TV: ?period=7d|1m|6m. */
export default async function Page({ searchParams }: PageProps<"/">) {
  const { period } = await searchParams;
  const data = await getDashboard(isPeriod(period) ? period : "1m");

  return (
    <main className="home-tv relative isolate h-screen overflow-hidden bg-surface text-ink font-sans tabular-nums">
      <div className="flex h-full flex-col px-tv-side py-tv-top">
        <HomeTopBar data={data} />
        <section className="mt-[1.39em] grid min-h-0 flex-1 grid-cols-[1040fr_744fr] gap-[1.39em] [&>*]:min-w-0">
          <div className="flex min-h-0 flex-col gap-[1.39em]">
            <HomeHero kpi={data.kpi} period={data.period} />
            <OpenRequests board={data.open} />
          </div>
          <div className="flex min-h-0 flex-col gap-[1.39em]">
            <DecidedBy decided={data.decided} />
            <FlowChart flow={data.flow} weekly={data.period === "6m"} />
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
