import Link from "next/link";
import clsx from "clsx";

export type Segment = { key: string; label: string; href: string; active: boolean };

/**
 * The mock's segmented control: plain links (the URL is the state) in one white pill, the active one UFE blue.
 * Always one row: when the choices do not fit, the inactive ones shrink and end in «…» (full name on hover).
 * `compact` (the /tasks project chips, many choices) uses slightly smaller text and padding.
 */
export function Segmented({ label, items, compact = false }: { label: string; items: Segment[]; compact?: boolean }) {
  return (
    <nav aria-label={label} className="flex min-w-0 gap-[0.12em] overflow-hidden rounded-full bg-raised p-[0.23em] shadow-home-card">
      {items.map((s) => (
        <Link
          key={s.key}
          href={s.href}
          scroll={false}
          title={s.label}
          aria-current={s.active ? "page" : undefined}
          className={clsx(
            "flex min-w-[2.2em] items-center whitespace-nowrap rounded-full font-semibold transition-colors",
            compact ? "h-[2.55em] px-[0.55em] text-[1.1em]" : "h-[2.18em] px-[0.73em] text-[1.28em]" /* both 48px tall at 1080p */,
            s.active ? "shrink-0 bg-home-blue text-white" : "shrink text-home-muted hover:bg-home-line hover:text-home-ink",
          )}
        >
          <span className="truncate">{s.label}</span>
        </Link>
      ))}
    </nav>
  );
}
