/**
 * The page texture of both boards («/», /tasks) from the original design (d9ba140): noise and three soft glows over
 * the `.home-bg` gradient. Decoration only; the parent must be `relative isolate` so this sits under the content.
 */
export function BoardBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="noise absolute inset-0 opacity-[0.17]" />
      <div className="absolute -left-[6em] -top-[6em] size-[20em] rounded-full bg-home-glow-1/20 blur-3xl" />
      <div className="absolute -right-[4em] top-[2em] size-[18em] rounded-full bg-home-glow-2/15 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 size-[18em] rounded-full bg-home-glow-3/15 blur-3xl" />
    </div>
  );
}
