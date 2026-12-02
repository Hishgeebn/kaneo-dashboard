"use client";

import { useEffect, useState } from "react";
import { ROTATE_SECONDS } from "@/lib/timing";

/** The page to show now: moves on every `seconds` when there are 2+ pages; stays valid if the count shrinks. */
export function useRotation(count: number, seconds = ROTATE_SECONDS) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (count < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), seconds * 1000);
    return () => clearInterval(timer);
  }, [count, seconds]);

  return count > 0 ? index % count : 0;
}
