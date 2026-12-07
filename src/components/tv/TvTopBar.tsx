import Link from "next/link";
import { LiveStatus } from "@/components/LiveStatus";
import { UfeBand } from "@/components/UfeBand";

const BUTTON = "flex h-[2.55em] items-center gap-[0.45em] rounded-[0.45em] px-[1em] text-[1.28em] font-semibold text-white transition-colors";

/**
 * The navy band: title, subtitle (what is filtered), the live dot, «Шинэчилсэн HH:mm», «× Бүгд рүү» back to the whole
 * workspace when something is filtered (`clearHref`), and the outlined link to the list view.
 */
export function TvTopBar({
  title = "Ажлын явц",
  updatedAt,
  subtitle,
  clearHref,
  listHref = "/tasks?tv=0",
}: {
  title?: string;
  updatedAt?: string;
  subtitle?: string;
  clearHref?: string;
  listHref?: string;
}) {
  return (
    <UfeBand title={title} subtitle={subtitle}>
      {updatedAt && (
        <div className="flex shrink-0 items-center gap-[1.39em]">
          <p className="flex items-center gap-[0.55em] text-[1.28em]">
            <LiveStatus />
            <span className="text-on-navy-muted">Шинэчилсэн {updatedAt}</span>
          </p>
          {clearHref && (
            <Link href={clearHref} className={`${BUTTON} bg-white/12 ring-1 ring-white/60 hover:bg-white/20`}>
              <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
              Бүгд рүү
            </Link>
          )}
          <Link href={listHref} className={`${BUTTON} ring-1 ring-white/35 hover:bg-white/10`}>
            <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            </svg>
            Жагсаалтаар харах
          </Link>
        </div>
      )}
    </UfeBand>
  );
}
