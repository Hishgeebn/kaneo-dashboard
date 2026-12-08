import { BoardBackground } from "@/components/BoardBackground";

/**
 * Full-screen frame of the TV board, the same look as «/» (d9ba140): the blue gradient with its noise and glows
 * (BoardBackground), Gilroy, white rounded cards; TvTopBar → UfeBand on top. Everything
 * inside is sized in `em`, and 1em is the smaller of 0.94% of the width and 1.6% of the height (the space inside the
 * tv-side/tv-top gaps, see dashboard.css), so 1920×1080 and 3840×2160 look the same and the page never scrolls. Pass
 * `min` to keep text readable on small screens (loading / error). `relative isolate` keeps the background under the
 * content. Colours come only from the tokens in dashboard.css.
 */
export function TvShell({ children, min = false }: { children: React.ReactNode; min?: boolean }) {
  return (
    <main
      style={{ fontSize: min ? "max(16px, min(0.94vw, 1.5965vh))" : "min(0.94vw, 1.5965vh)" }}
      className="home-bg relative isolate h-screen w-full overflow-hidden font-home tabular-nums text-home-ink"
    >
      <BoardBackground />
      <div className="flex h-full min-h-0 flex-col px-tv-side py-tv-top">{children}</div>
    </main>
  );
}
