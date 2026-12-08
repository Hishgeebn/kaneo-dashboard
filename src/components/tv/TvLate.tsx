import type { TaskItem } from "@/lib/tasks-progress";

/**
 * «Хамгийн их хоцорсон»: the most late open tasks (most days first): title over «Хэн · Алба», days on the right. Two
 * lines because the card is narrow: on one line the title would keep only ~9 letters. The days column is reserved.
 * Each row is 1/6 of the card (the page passes 6 tasks), so 2 late tasks do not stretch over the whole card.
 */
export function TvLate({ tasks }: { tasks: TaskItem[] }) {
  return (
    <section aria-label="Хамгийн их хоцорсон" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.5em] bg-raised shadow-home-card">
      <h2 className="flex h-[3.25em] shrink-0 items-center border-b border-home-line px-[1.39em]">
        <span className="text-[1.39em] font-bold">Хамгийн их хоцорсон</span>
      </h2>
      {tasks.length === 0 ? (
        <p className="flex flex-1 items-center justify-center text-[1.4em] font-semibold text-done">Хоцорсон ажил алга</p>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col">
          {tasks.map((t) => (
            <li key={t.id} className="flex h-1/6 min-h-0 shrink-0 items-center gap-[0.81em] border-b border-home-line px-[1.39em] last:border-b-0">
              <div className="min-w-0 flex-1 leading-[1.2]">
                <p title={t.title} className="truncate text-[1.39em] font-semibold">
                  {t.title}
                </p>
                <p className="truncate text-[1.28em] text-home-muted">
                  {t.assigneeName} · {t.projectName}
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap text-[1.39em] font-bold text-late">{t.daysLate} хоног</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
