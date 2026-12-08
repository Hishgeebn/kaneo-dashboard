import { BOX, SELECT } from "./field-classes";
import { BUTTON } from "./tv/TvTopBar";

const DownloadIcon = () => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
  </svg>
);

/**
 * «Excel татах»: a plain GET form to /tasks/export (no client JS), so the browser downloads the .xlsx. It sends the
 * page's filter (project / person / system, only when set) and the chosen «Сар» (tasks created that month; «Бүх
 * хугацаа» = all). `tv`: em-sized pills for the TV band; otherwise the list view's select box and blue button.
 */
export function ExportForm({
  months,
  project,
  assignee,
  system,
  tv = false,
}: {
  months: { key: string; name: string }[];
  project: string;
  assignee: string;
  system: string;
  tv?: boolean;
}) {
  return (
    <form method="get" action="/tasks/export" className={tv ? "flex shrink-0 items-center gap-[0.55em]" : "flex gap-2"}>
      {project && <input type="hidden" name="project" value={project} />}
      {assignee && <input type="hidden" name="assignee" value={assignee} />}
      {system && <input type="hidden" name="system" value={system} />}
      <label className={tv ? "flex items-center gap-[0.45em] text-[1.28em] font-medium text-home-on-dark-muted" : `${BOX} flex-1`}>
        <span className={tv ? undefined : "text-[0.875rem] font-semibold text-home-muted"}>Сар</span>
        <select
          name="month"
          defaultValue=""
          className={tv ? "h-[2.1em] cursor-pointer rounded-full bg-raised px-[0.8em] font-semibold text-home-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-white" : SELECT}
        >
          <option value="">Бүх хугацаа</option>
          {months.map((m) => (
            <option key={m.key} value={m.key}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className={
          tv
            ? `${BUTTON} cursor-pointer bg-white/10 ring-1 ring-white/25 hover:bg-white/20`
            : "inline-flex h-14 shrink-0 cursor-pointer items-center gap-2 rounded-[10px] bg-home-blue px-5 text-sm font-semibold text-white"
        }
      >
        <DownloadIcon />
        Excel татах
      </button>
    </form>
  );
}
