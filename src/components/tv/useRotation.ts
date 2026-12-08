"use client";

import { useEffect, useState } from "react";
import { ROTATE_SECONDS } from "@/lib/timing";

/**
 * The page to show now and `go(i)` to jump to a page by hand: moves on every `seconds` when there are 2+ pages and
 * not `paused`; a jump restarts the countdown so the chosen page stays a full turn. Stays valid if the count shrinks.
 */
export function useRotation(count: number, seconds = ROTATE_SECONDS, paused = false) {
  const [index, setIndex] = useState(0);
  const [jumps, setJumps] = useState(0); // bumped on each manual jump to restart the timer

  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), seconds * 1000);
    return () => clearInterval(timer);
  }, [count, seconds, paused, jumps]);

  const go = (i: number) => {
    setIndex(((i % count) + count) % count);
    setJumps((n) => n + 1);
  };

  return [count > 0 ? index % count : 0, go] as const;
}
