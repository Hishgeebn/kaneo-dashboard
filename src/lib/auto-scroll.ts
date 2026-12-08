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

/** Where a hand-scrollable list stands: its scroll position and until when it waits (at an end, `performance.now()` ms). */
export type ScrollState = { top: number; holdUntil: number };

/**
 * The hand-scrollable list (`AutoScroll manual`) is paused while a mouse is over it, focus is inside (the status
 * select) or someone scrolled it by hand in the last `idleMs`.
 */
export function scrollPaused({ hovered, focused, now, userAt, idleMs }: { hovered: boolean; focused: boolean; now: number; userAt: number; idleMs: number }) {
  return hovered || focused || now - userAt < idleMs;
}

/**
 * One frame of the hand-scrollable list: never moves while `paused` or before `holdUntil`; otherwise slides down one
 * row per `secondsPerRow` (a long frame gap counts as at most 100 ms). At the bottom it waits `endMs`, then goes back
 * to the top and waits `endMs` there. A list that fits (`maxTop` ≤ 0) stays at the top.
 */
export function stepScroll(
  s: ScrollState,
  { now, dtMs, maxTop, rowPx, secondsPerRow, paused, endMs }: { now: number; dtMs: number; maxTop: number; rowPx: number; secondsPerRow: number; paused: boolean; endMs: number },
): ScrollState {
  if (maxTop <= 0) return { top: 0, holdUntil: s.holdUntil };
  if (paused || now < s.holdUntil || rowPx <= 0) return s;
  if (s.top >= maxTop) return { top: 0, holdUntil: now + endMs };
  const top = Math.min(maxTop, s.top + (Math.min(dtMs, 100) / 1000) * (rowPx / secondsPerRow));
  return { top, holdUntil: top >= maxTop ? now + endMs : s.holdUntil };
}
