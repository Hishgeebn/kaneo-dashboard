import { BoardBackground } from "@/components/BoardBackground";

/**
 * Page frame of /tasks?tv=0 (desktop or phone) in the boards' look (d9ba140): the dark blue of the boards' gradient (a long page, so text
 * on it never lands on the gradient's light end), white rounded cards,
 * the title on the gradient (TasksHeader); one column that also fits a 360px phone.
 */
export function TasksShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate min-h-screen bg-home-bg-2 overflow-x-hidden font-home text-home-ink">
      <BoardBackground />
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-6 pt-[18px] sm:px-6">{children}</div>
    </main>
  );
}
