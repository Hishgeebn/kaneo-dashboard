import Link from "next/link";
import { LiveStatus } from "@/components/LiveStatus";
import { UfeBand } from "@/components/UfeBand";

export const BUTTON = "flex h-[2.1em] items-center gap-[0.45em] rounded-full px-[1em] text-[1.28em] font-semibold text-white transition-colors";

/**
 * The board head on the gradient (UfeBand): title, subtitle (what is filtered), the live dot, «Шинэчилсэн HH:mm», «× Бүгд рүү» back to the whole
 * workspace when something is filtered (`clearHref`), and the white pill link to the list view.
 */
export function TvTopBar({
  title = "Ажлын явц",
  updatedAt,
  subtitle,
  clearHref,
  listHref = "/tasks?tv=0",
  children,
}: {
  title?: string;
  updatedAt?: string;
  subtitle?: string;
  clearHref?: string;
  listHref?: string;
  /** Extra controls (the Excel export) right before «Жагсаалтаар харах». */
  children?: React.ReactNode;
}) {
  return (
    <UfeBand title={title} subtitle={subtitle}>
      {updatedAt && (
        <div className="flex shrink-0 items-center gap-[1.39em]">
          <p className="flex items-center gap-[0.55em] text-[1.28em]">
            <LiveStatus />
            <span className="font-medium text-home-on-dark-muted">Шинэчилсэн {updatedAt}</span>
          </p>
          {clearHref && (
            <Link href={clearHref} className={`${BUTTON} bg-white/20 ring-1 ring-white/50 hover:bg-white/30`}>
              <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
              Бүгд рүү
            </Link>
          )}
          {children}
          <Link href={listHref} className={`${BUTTON} bg-white/10 ring-1 ring-white/25 hover:bg-white/20`}>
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
