import Link from "next/link";
import { Card } from "./Card";

type Option = { key: string; name: string };

const SELECT =
  "mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-[#0B63F6] focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/30";

/**
 * Project and person filters. A plain GET form (works without JavaScript): the choice goes into
 * the URL as ?project=…&assignee=…, so the link can be shared.
 */
export function TaskFilters({
  projects,
  assignees,
  project,
  assignee,
  desktop = false,
}: {
  projects: Option[];
  assignees: Option[];
  project: string;
  assignee: string;
  /** Keep the list view (?tv=0) when the filter is applied or cleared. */
  desktop?: boolean;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <form method="get" action="/tasks" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        {desktop && <input type="hidden" name="tv" value="0" />}
        <label className="block text-sm font-semibold text-slate-700">
          Төсөл
          <select name="project" defaultValue={project} className={SELECT}>
            <option value="">Бүгд</option>
            {projects.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Хариуцагч
          <select name="assignee" defaultValue={assignee} className={SELECT}>
            <option value="">Бүгд</option>
            {assignees.map((a) => (
              <option key={a.key} value={a.key}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="min-h-11 flex-1 rounded-full bg-[#0B63F6] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0A56D6] sm:flex-none"
          >
            Шүүх
          </button>
          {(project || assignee) && (
            <Link
              href={desktop ? "/tasks?tv=0" : "/tasks"}
              className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Цэвэрлэх
            </Link>
          )}
        </div>
      </form>
    </Card>
  );
}
