"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex h-screen items-center justify-center bg-surface px-4 font-sans text-ink">
      <div className="max-w-md rounded-[0.9em] bg-raised p-8 text-center ring-1 ring-hairline">
        <h1 className="text-lg font-bold">Kaneo-оос мэдээлэл татаж чадсангүй</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Хэдэн секундийн дараа «Дахин оролдох» товчийг дарна уу. Давтагдвал системийн админд мэдэгдээрэй.
        </p>
        <p className="mt-2 text-sm text-ink-muted">{error.digest ? `Алдааны код: ${error.digest}` : error.message}</p>
        <button onClick={reset} className="mt-5 min-h-11 rounded-full bg-brand px-5 text-sm font-bold text-white">
          Дахин оролдох
        </button>
      </div>
    </main>
  );
}
