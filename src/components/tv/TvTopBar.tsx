import Link from "next/link";
import { LiveStatus } from "@/components/LiveStatus";

type Option = { key: string; name: string };

const SELECT =
  "mt-[0.3em] block w-full rounded-[0.4em] border border-hairline bg-surface px-[0.6em] py-[0.4em] text-[1em] font-medium text-ink [color-scheme:dark]";

/**
 * Title, the active filter (quiet text), «Шинэчилсэн HH:mm», the live dot. Nobody has a mouse at the
 * wall, so the filters live in a small menu in the corner (and in the URL: ?project=&assignee=).
 */
export function TvTopBar({
  updatedAt,
  projectName,
  personName,
  projects,
  assignees,
  project,
  assignee,
}: {
  updatedAt?: string;
  projectName?: string;
  personName?: string;
  projects?: Option[];
  assignees?: Option[];
  project?: string;
  assignee?: string;
}) {
  return (
    <header className="flex h-[2em] shrink-0 items-center justify-between gap-[1em]">
      <div className="flex min-w-0 items-baseline gap-[1.2em]">
        <h1 className="text-[1.9em] font-extrabold leading-none tracking-tight">Ажлын явц</h1>
        {(projectName || personName) && (
          <p className="flex min-w-0 items-baseline gap-[0.7em] text-[1.15em] font-medium text-ink-muted">
            <span>Шүүлтүүр</span>
            {projectName && <span className="truncate text-ink">{projectName}</span>}
            {personName && <span className="truncate text-ink">{personName}</span>}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-[1.2em] text-[1.15em] font-medium text-ink-muted">
        {updatedAt && <span>Шинэчилсэн {updatedAt}</span>}
        <LiveStatus quiet />
        {projects && assignees && (
          <details className="relative">
            <summary className="cursor-pointer list-none underline-offset-4 hover:text-ink hover:underline [&::-webkit-details-marker]:hidden">
              Шүүлтүүр
            </summary>
            <form
              method="get"
              action="/tasks"
              className="absolute right-0 top-full z-30 mt-[0.6em] grid w-[26em] gap-[0.8em] rounded-[0.6em] bg-raised p-[1em] text-ink shadow-lg"
            >
              <label className="block">
                Төсөл
                <select name="project" defaultValue={project ?? ""} className={SELECT}>
                  <option value="">Бүгд</option>
                  {projects.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                Хариуцагч
                <select name="assignee" defaultValue={assignee ?? ""} className={SELECT}>
                  <option value="">Бүгд</option>
                  {assignees.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-center justify-between gap-[1em]">
                <button type="submit" className="rounded-[0.4em] bg-open px-[1em] py-[0.35em] font-bold text-surface">
                  Шүүх
                </button>
                <span className="flex gap-[1em]">
                  {(project || assignee) && (
                    <Link href="/tasks" className="underline underline-offset-4">
                      Цэвэрлэх
                    </Link>
                  )}
                  <Link href="/tasks?tv=0" className="underline underline-offset-4">
                    Жагсаалтаар харах
                  </Link>
                </span>
              </div>
            </form>
          </details>
        )}
      </div>
    </header>
  );
}
