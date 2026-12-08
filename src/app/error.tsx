"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="home-bg flex h-screen items-center justify-center px-4 font-home text-home-ink">
      <div className="max-w-md rounded-3xl bg-raised p-8 text-center shadow-home-card">
        <h1 className="text-lg font-bold">Kaneo-оос мэдээлэл татаж чадсангүй</h1>
        <p className="mt-2 text-sm text-home-muted">
          Хэдэн секундийн дараа «Дахин оролдох» товчийг дарна уу. Давтагдвал системийн админд мэдэгдээрэй.
        </p>
        <p className="mt-2 text-sm text-home-muted">{error.digest ? `Алдааны код: ${error.digest}` : error.message}</p>
        <button onClick={reset} className="mt-5 min-h-11 rounded-full bg-home-blue px-5 text-sm font-bold text-white">
          Дахин оролдох
        </button>
      </div>
    </main>
  );
}
