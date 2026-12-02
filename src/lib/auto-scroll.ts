// Pure maths for the auto-scrolling list. No `@/` imports, so `npm test` can load it with plain Node.

/** The list needs to scroll only when it is taller than its window (1px of rounding is ignored). */
export const needsScroll = (copyPx: number, viewPx: number) => copyPx > viewPx + 1;

/**
 * New scroll offset after `dtMs`: one row per `secondsPerRow`, wrapping at the copy height. A long
 * gap (a hidden tab, a slow frame) counts as at most 100 ms, so the list never jumps.
 */
export function nextOffset(offset: number, dtMs: number, rowPx: number, copyPx: number, secondsPerRow: number) {
  if (copyPx <= 0 || rowPx <= 0) return 0;
  return (offset + (Math.min(dtMs, 100) / 1000) * (rowPx / secondsPerRow)) % copyPx;
}

/** Reduced-motion mode: jump a whole window of rows, back to the top after the last one. */
export function nextPage(offset: number, viewPx: number, rowPx: number, copyPx: number) {
  if (rowPx <= 0) return 0;
  const step = Math.max(1, Math.floor(viewPx / rowPx)) * rowPx;
  return offset + step >= copyPx ? 0 : offset + step;
}
