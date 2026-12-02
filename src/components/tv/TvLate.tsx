import type { TaskItem } from "@/lib/tasks-progress";

/** «What is late right now?»: the only place late tasks are listed (the most late first). */
export function TvLate({ tasks }: { tasks: TaskItem[] }) {
  return (
    <section aria-label="Хоцорсон ажил" className="flex h-[7.4em] shrink-0 items-center gap-[2em] rounded-[0.6em] bg-raised px-[1.2em]">
      <h2 className="w-[8em] shrink-0 text-[1.5em] font-bold leading-tight">Хоцорсон ажил</h2>
      {tasks.length === 0 ? (
        <p className="text-[1.5em] font-semibold text-done">Хоцорсон ажил алга</p>
      ) : (
        <ul className="grid min-w-0 flex-1 grid-cols-3 grid-rows-2 gap-x-[2em] gap-y-[0.5em]">
          {tasks.map((t) => (
            <li key={t.id} className="min-w-0 leading-tight">
              <div className="flex items-baseline justify-between gap-[0.8em]">
                <p title={t.title} className="truncate text-[1.3em] font-semibold">
                  {t.title}
                </p>
                <span className="shrink-0 text-[1.3em] font-bold text-late">{t.daysLate} хоног</span>
              </div>
              <div className="flex gap-[1em] text-[1.15em] text-ink-muted">
                <span className="min-w-0 truncate">{t.assigneeName}</span>
                <span className="min-w-0 truncate">{t.projectName}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
