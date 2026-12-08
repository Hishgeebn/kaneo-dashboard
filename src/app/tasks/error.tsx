"use client";

import Link from "next/link";
import { TvShell } from "@/components/tv/TvShell";
import { UfeBand } from "@/components/UfeBand";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <TvShell min>
      <UfeBand title="Ажлын явц" />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <h2 className="text-[2.6em] font-bold leading-tight text-white">Ажлын мэдээлэл татаж чадсангүй</h2>
        <p className="mt-[0.5em] max-w-[34em] text-[1.5em] font-medium leading-snug text-home-on-dark-muted">
          Kaneo-той холбогдож чадсангүй. Хэдэн секундийн дараа «Дахин оролдох» товчийг дарна уу. Давтагдвал системийн
          админд мэдэгдээрэй.
        </p>
        {error.digest && <p className="mt-[0.5em] text-[1.15em] text-home-on-dark-muted">Алдааны код: {error.digest}</p>}
        <div className="mt-[1.2em] flex items-center gap-[1.5em] text-[1.4em]">
          <button onClick={reset} className="min-h-11 rounded-full bg-home-blue px-[1.2em] font-bold text-white">
            Дахин оролдох
          </button>
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4">
            Хүсэлтийн тойм руу
          </Link>
        </div>
      </div>
    </TvShell>
  );
}
