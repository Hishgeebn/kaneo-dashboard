import { PERIODS, type Dashboard, type PeriodKey } from "@/lib/dashboard";
import { LiveStatus } from "./LiveStatus";
import { RefreshButton } from "./RefreshButton";
import { Segmented } from "./Segmented";
import { UfeBand } from "./UfeBand";

/** The navy band (title, live dot, load times, «Шинэчлэх»), then the «Өнөөдөр» counts and the period switch. */
export function HomeTopBar({ data }: { data: Dashboard }) {
  const { today, loaded } = data;

  return (
    <>
      <UfeBand title="Сургалтын албаны хүсэлтийн тойм" subtitle="Azaa чатботоор ирсэн хүсэлт">
        <div className="flex shrink-0 items-center gap-[1.16em]">
          <p className="flex items-center gap-[0.55em] text-[1.28em]">
            <LiveStatus />
            <span className="text-on-navy-muted">
              Kaneo {loaded.fetchedAt}
              {loaded.chatbotAt && ` · Чатбот ${loaded.chatbotAt}`}
            </span>
          </p>
          <RefreshButton />
        </div>
      </UfeBand>

      <div className="mt-[2.78em] flex h-[3.25em] shrink-0 items-center justify-between gap-[1.4em]">
        <p className="flex min-w-0 items-center gap-[0.82em] whitespace-nowrap text-[1.28em]">
          <span className="bg-ink px-[0.55em] py-[0.27em] font-heading font-bold text-neon">Өнөөдөр</span>
          <span>
            <Num>{today.arrived}</Num> ирсэн
          </span>
          <Dot />
          <span>
            <Num className="text-done">{today.resolved}</Num> зөвшөөрсөн
          </span>
          <Dot />
          <span>
            <Num className="text-late">{today.rejected}</Num> татгалзсан
          </span>
        </p>
        {loaded.chatbotProblem ? (
          <p role="status" className="min-w-0 truncate text-[1.16em] font-semibold text-amber">
            {loaded.chatbotProblem === "denied" ? "Чатботын өгөгдөл тохируулаагүй/эрхгүй" : "Чатботын өгөгдөл авахад алдаа гарлаа"} — тоонуудыг
            Kaneo-гийн картаар харуулж байна.
          </p>
        ) : (
          loaded.chatbotMismatch && (
            <p role="status" title={loaded.chatbotMismatch} className="min-w-0 truncate text-[1.16em] font-semibold text-amber">
              {loaded.chatbotMismatch}
            </p>
          )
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

const Num = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <b className={`font-heading text-[1.18em] ${className ?? ""}`}>{children}</b>
);
const Dot = () => (
  <span aria-hidden className="text-arrived">
    ·
  </span>
);
