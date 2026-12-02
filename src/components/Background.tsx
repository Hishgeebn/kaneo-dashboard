/** Soft glow and film grain behind the dashboard pages (parent must be `relative`). */
export function Background() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="noise absolute inset-0 opacity-[0.17]" />
      <div className="absolute -left-24 -top-24 size-80 rounded-full bg-blue-300/20 blur-3xl" />
      <div className="absolute -right-16 top-8 size-72 rounded-full bg-blue-200/15 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 size-72 rounded-full bg-blue-100/15 blur-3xl" />
    </div>
  );
}
