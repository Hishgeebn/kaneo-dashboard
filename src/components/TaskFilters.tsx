"use client";

import Link from "next/link";

type Option = { key: string; name: string };

const BOX = "flex h-14 min-w-0 flex-col justify-center rounded-[10px] border border-home-line bg-raised px-3 focus-within:border-home-blue focus-within:ring-2 focus-within:ring-home-blue/30";
const SELECT = "w-full min-w-0 cursor-pointer truncate bg-transparent text-[15px] font-bold text-home-ink focus:outline-none";

/**
 * Project and person filters: a plain GET form, so the choice goes into the URL as ?project=…&assignee=… (the link
 * can be shared). Choosing an option applies it at once; without JavaScript the «Шүүх» button does. A chosen system
 * (`?system=`, set from the «Системүүд» card) is kept as a hidden field and named above the clear link.
 */
export function TaskFilters({
  projects,
  assignees,
  project,
  assignee,
  system = "",
  systemName,
  desktop = false,
}: {
  projects: Option[];
  assignees: Option[];
  project: string;
  assignee: string;
  /** The chosen `?system=` value ("" = all) and its label. */
  system?: string;
  systemName?: string;
  /** Keep the list view (?tv=0) when the filter is applied or cleared. */
  desktop?: boolean;
}) {
  const submit = (e: React.ChangeEvent<HTMLSelectElement>) => e.currentTarget.form?.requestSubmit();
  return (
    <form method="get" action="/tasks" className="flex flex-col gap-2">
      {desktop && <input type="hidden" name="tv" value="0" />}
      {system && <input type="hidden" name="system" value={system} />}
      <div className="grid grid-cols-2 gap-2">
        <label className={BOX}>
          <span className="text-[0.875rem] font-semibold text-home-muted">Төсөл</span>
          <select name="project" defaultValue={project} onChange={submit} className={SELECT}>
            <option value="">Бүгд</option>
            {projects.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className={BOX}>
          <span className="text-[0.875rem] font-semibold text-home-muted">Хүн</span>
          <select name="assignee" defaultValue={assignee} onChange={submit} className={SELECT}>
            <option value="">Бүгд</option>
            {assignees.map((a) => (
              <option key={a.key} value={a.key}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <noscript>
        <button type="submit" className="min-h-11 w-full rounded-[10px] bg-home-blue px-5 text-sm font-semibold text-white">
          Шүүх
        </button>
      </noscript>
      {systemName && (
        <p className="text-sm text-home-on-dark-muted">
          Систем: <b className="text-white">{systemName}</b>
        </p>
      )}
      {(project || assignee || system) && (
        <Link href={desktop ? "/tasks?tv=0" : "/tasks"} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-white underline underline-offset-4 hover:underline">
          Шүүлтүүр цэвэрлэх
        </Link>
      )}
    </form>
  );
}
