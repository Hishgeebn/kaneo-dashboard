/**
 * The top of both TV boards, as in the design mock: a navy band that runs to the screen edges (through the 3.5 cm
 * gaps, it is only a background) with a slanted bottom edge, and the page title + subtitle on it, inside the gaps.
 * `children` go on the right. The page's <main> must be `relative isolate` so the band sits under the content.
 */
export function UfeBand({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <>
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-[calc(var(--spacing-tv-top)+6.04em)] bg-navy [clip-path:polygon(0_0,100%_0,100%_80%,0_100%)]"
      />
      <header className="flex h-[4.18em] shrink-0 items-center justify-between gap-[1.6em] text-white">
        <div className="min-w-0">
          <h1 className="truncate font-heading text-[2.3em] font-extrabold leading-[1.1] tracking-[-0.013em]">{title}</h1>
          {subtitle && <p className="mt-[0.18em] truncate text-[1.28em] text-on-navy-muted">{subtitle}</p>}
        </div>
        {children}
      </header>
    </>
  );
}
