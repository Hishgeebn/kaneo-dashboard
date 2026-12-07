import type { TaskItem } from "@/lib/tasks-progress";
import { Card } from "./Card";

/** «Хамгийн их хоцорсон» on the list view: the most late open tasks; long titles wrap, the days stay on the right. */
export function LateList({ tasks }: { tasks: TaskItem[] }) {
  return (
    <Card className="p-0">
      <h2 className="flex h-12 items-center border-b border-hairline px-4 font-heading text-base font-bold">Хамгийн их хоцорсон</h2>
      {tasks.length === 0 ? (
        <p className="px-4 py-3 text-[15px] font-semibold text-done">Хоцорсон ажил алга</p>
      ) : (
        <ul>
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-2.5 border-b border-divider px-4 py-2.5 last:border-b-0">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="break-words text-[15px] font-bold leading-snug">{t.title}</span>
                <span className="text-[0.875rem] text-ink-muted">
                  {t.assigneeName} · {t.projectName}
                </span>
              </div>
              <span className="shrink-0 whitespace-nowrap font-heading text-[0.875rem] font-bold text-late">{t.daysLate} хоног</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
