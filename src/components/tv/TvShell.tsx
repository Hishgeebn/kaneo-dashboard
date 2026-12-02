/**
 * Full-screen frame of the TV board: one flat dark surface. Everything inside is sized in `em`, and
 * 1em is the smaller of 1% of the width and 1.78% of the height, so 1920×1080 and 3840×2160 look
 * the same and the page never scrolls. Pass `min` to keep text readable on small screens (loading /
 * error). Colours come only from the tokens in globals.css (surface, ink, done, open, late …).
 */
export function TvShell({ children, min = false }: { children: React.ReactNode; min?: boolean }) {
  return (
    <main
      style={{ fontSize: min ? "max(16px, min(1vw, 1.7778vh))" : "min(1vw, 1.7778vh)" }}
      className="h-screen w-full overflow-hidden bg-surface font-sans tabular-nums text-ink"
    >
      <div className="flex h-full min-h-0 flex-col gap-[0.7em] px-tv-side py-[0.8em]">{children}</div>
    </main>
  );
}
