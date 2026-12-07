/**
 * Page frame of /tasks?tv=0 (desktop or phone): the light page with square white cards under a navy band with a
 * slanted edge (drawn by TasksHeader); one column that also fits a 360px phone. `relative isolate` keeps the band
 * under the content.
 */
export function TasksShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate min-h-screen overflow-x-hidden bg-surface font-sans text-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-6 pt-[18px] sm:px-6">{children}</div>
    </main>
  );
}
