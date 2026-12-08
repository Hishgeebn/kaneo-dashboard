/**
 * The head of both TV boards («/», /tasks) in the original design's look (d9ba140): the white title and a light-blue
 * subtitle straight on the blue page gradient (no band), inside the 3.5 cm gaps. One slim row (title and subtitle
 * side by side, `children` on the right) so the cards get the height; its buttons stay ≥ 44 px at 1080p (2.1em × 1.28).
 */
export function UfeBand({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="flex h-[2.7em] shrink-0 items-center justify-between gap-[1.6em] text-white">
      <div className="flex min-w-0 items-baseline gap-[0.9em]">
        <h1 className="shrink-0 text-[1.74em] font-bold leading-none tracking-tight">{title}</h1>
        {subtitle && <p className="min-w-0 truncate text-[1.28em] font-medium leading-none text-home-on-dark-muted">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}
