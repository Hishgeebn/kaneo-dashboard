import Link from "next/link";
import clsx from "clsx";

export type Segment = { key: string; label: string; href: string; active: boolean };

/** The mock's segmented control: plain links (the URL is the state) in one white pill, the active one UFE blue. */
export function Segmented({ label, items }: { label: string; items: Segment[] }) {
  return (
    <nav aria-label={label} className="flex gap-[0.12em] rounded-[0.7em] border border-hairline bg-raised p-[0.23em]">
      {items.map((s) => (
        <Link
          key={s.key}
          href={s.href}
          scroll={false}
          aria-current={s.active ? "page" : undefined}
          className={clsx(
            "flex h-[2.18em] items-center whitespace-nowrap rounded-[0.41em] px-[0.73em] text-[1.28em] font-bold transition-colors" /* 48px tall at 1080p */,
            s.active ? "bg-brand text-white" : "text-ink-muted hover:bg-surface hover:text-ink",
          )}
        >
          {s.label}
        </Link>
      ))}
    </nav>
  );
}
