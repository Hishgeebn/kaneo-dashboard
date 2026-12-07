export default function Loading() {
  return (
    <main className="flex h-screen items-center justify-center bg-surface font-sans text-ink">
      <p role="status" className="animate-pulse text-[max(16px,1.6vw)] font-semibold text-ink-muted">
        Kaneo-оос мэдээлэл татаж байна…
      </p>
    </main>
  );
}
