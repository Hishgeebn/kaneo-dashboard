"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * The element's font size in px (1em there). Recharts wants pixel sizes for axis widths and tick text,
 * so on the TV page, where 1em follows the screen size, they are computed from this.
 */
export function useEm(ref: RefObject<HTMLElement | null>) {
  const [em, setEm] = useState(16);
  useEffect(() => {
    const read = () => {
      if (ref.current) setEm(parseFloat(getComputedStyle(ref.current).fontSize) || 16);
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [ref]);
  return em;
}
