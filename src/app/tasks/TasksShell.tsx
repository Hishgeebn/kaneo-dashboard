/** Page frame of /tasks: the dashboard's blue background; one column that also fits a 360px phone. */
export function TasksShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#1A2C6E_0%,#0E1E52_38%,#0A1740_60%,#24398A_78%,#5C7BC8_92%,#AFC2E9_100%)] font-sans">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-3 py-5 sm:px-6 sm:py-8">{children}</div>
    </main>
  );
}
