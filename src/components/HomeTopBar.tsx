import { PERIODS, type Dashboard, type PeriodKey } from "@/lib/dashboard";
import { LiveStatus } from "./LiveStatus";
import { RefreshButton } from "./RefreshButton";
import { Segmented } from "./Segmented";
import { UfeBand } from "./UfeBand";

/**
 * The home head in the original design's look (d9ba140), shared with /tasks (UfeBand, Segmented): white title on the
 * blue gradient, live dot, load times, «Шинэчлэх»; then the «Өнөөдөр» counts in the blue box and the period switch.
 */
export function HomeTopBar({ data }: { data: Dashboard }) {
  const { today, loaded } = data;

  return (
    <>
      <UfeBand title="Сургалтын албаны хүсэлтийн тойм" subtitle="Azaa чатботоор ирсэн хүсэлт">
        <div className="flex shrink-0 items-center gap-[1.16em]">
          <p className="flex items-center gap-[0.55em] text-[1.28em]">
            <LiveStatus />
            <span className="font-medium text-home-on-dark-muted">
              Kaneo {loaded.fetchedAt}
              {loaded.chatbotAt && ` · Чатбот ${loaded.chatbotAt}`}
            </span>
          </p>
          <RefreshButton round />
        </div>
      </UfeBand>

      <div className="mt-[0.93em] flex h-[3.25em] shrink-0 items-center justify-between gap-[1.4em]">
        <p className="flex h-full min-w-0 items-center gap-[0.82em] whitespace-nowrap rounded-[0.9em] bg-home-blue px-[0.9em] text-[1.28em] text-white shadow-home-card">
          <span className="font-semibold uppercase tracking-wider">Өнөөдөр</span>
          <span aria-hidden className="h-[1.2em] w-px bg-white/30" />
          <span>
            <Num>{today.arrived}</Num> ирсэн
          </span>
          <Dot />
          <span>
            <Num dot="bg-home-done-on-dark">{today.resolved}</Num> зөвшөөрсөн
          </span>
          <Dot />
          <span>
            <Num dot="bg-home-late-on-dark">{today.rejected}</Num> татгалзсан
          </span>
        </p>
        {loaded.chatbotProblem ? (
          <Warning>
            {loaded.chatbotProblem === "denied" ? "Чатботын өгөгдөл тохируулаагүй/эрхгүй" : "Чатботын өгөгдөл авахад алдаа гарлаа"} — тоонуудыг
            Kaneo-гийн картаар харуулж байна.
          </Warning>
        ) : (
          loaded.chatbotMismatch && <Warning title={loaded.chatbotMismatch}>{loaded.chatbotMismatch}</Warning>
        )}
        <Segmented
          label="Хугацаа"
          items={(Object.keys(PERIODS) as PeriodKey[]).map((key) => ({
            key,
            label: PERIODS[key].label,
            href: `/?period=${key}`,
            active: key === data.period,
          }))}
        />
      </div>
    </>
  );
}

/** A count; `dot` = the old pie legend's status dot with a white ring. */
const Num = ({ dot, children }: { dot?: string; children: React.ReactNode }) => (
  <b className="inline-flex items-center gap-[0.35em] text-[1.18em]">
    {dot && <span aria-hidden className={`size-[0.45em] rounded-full ring-[0.1em] ring-white ${dot}`} />}
    {children}
  </b>
);
const Dot = () => (
  <span aria-hidden className="text-white/50">
    ·
  </span>
);
const Warning = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <p
    role="status"
    title={title}
    className="min-w-0 truncate rounded-full bg-home-warn/20 px-[0.9em] py-[0.25em] text-[1.16em] font-semibold text-home-warn-text ring-1 ring-home-warn/40"
  >
    {children}
  </p>
);
