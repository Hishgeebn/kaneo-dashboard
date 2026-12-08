import Link from "next/link";
import clsx from "clsx";
import { groupSubtasks, nestSubtasks, withSections, type AssigneeProgress, type Section, type TaskItem } from "@/lib/tasks-progress";
import { AutoScroll } from "../AutoScroll";
import { TaskGroupRows } from "../TaskRow";
import { Avatar } from "./Avatar";
import { StackBar, onTrackOf } from "./StackBar";

const SECTIONS: Record<Section, { label: string; text: string; bg: string }> = {
  late: { label: "Хоцорсон", text: "text-late", bg: "bg-late" },
  open: { label: "Хийгдэж буй", text: "text-home-blue", bg: "bg-home-blue" },
  todo: { label: "Хийх", text: "text-home-muted", bg: "bg-home-muted" },
  done: { label: "Дууссан", text: "text-done", bg: "bg-done" },
};

/**
 * One person (`?assignee=`) or one system (`?system=`, then `system` is set; with a person too, that person's tasks in
 * the system): left, a card with the %, bar and counts; right, every task (TaskRow) in sections «Хоцорсон · 4»,
 * «Хийгдэж буй», «Хийх», «Дууссан» (`withSections`); a parent's subtasks are folded under it behind its «2/5 дэд ажил»
 * button (`groupSubtasks`, TaskGroupRows). The pill
 * of a row moves the task to another column of its project. ONE list that scrolls (AutoScroll manual): slowly by
 * itself on the TV, and by hand (wheel, touch, scrollbar); the section heads stick to the top.
 */
export function TvPersonTasks({
  person,
  all,
  parentOf,
  columnsByProject,
  now,
  system,
}: {
  person: AssigneeProgress;
  /** Every task of the workspace: a parent's «2/5 дэд ажил» counts all its subtasks, not only these. */
  all: TaskItem[];
  parentOf: Record<string, string>;
  columnsByProject: Record<string, { id: string; name: string }[]>;
  now: Date;
  /** System mode: the system's name, the chosen person's name (if any) and the «Бүгд рүү» link. */
  system?: { name: string; personName?: string; clearHref: string };
}) {
  const tasks = [...person.openTasks, ...person.doneTasks];
  const rows = nestSubtasks(tasks, all, parentOf);
  const sectioned = withSections(rows);
  // The card counts what each section lists (a parent's subtasks count where the parent is), like the heads.
  const counts: Record<Section, number> = { late: 0, open: 0, todo: 0, done: 0 };
  for (const item of sectioned) if ("head" in item) counts[item.head] = item.count;
  // The pill column fits the longest column name of the workspace, so no name is ever cut (1.28 = the select's text size).
  const longest = Math.max(8, ...Object.values(columnsByProject).flatMap((cols) => cols.map((c) => c.name.length)));
  const selectWidth = `calc(${longest} * 1.28ch + 3em)`;
  const who = system !== undefined && !system.personName;
  const items = groupSubtasks(sectioned).map((item) =>
    "head" in item ? (
      // the head stays on top while its rows scroll under it
      <li key={`head-${item.head}`} className="sticky top-0 z-10 flex h-[2.78em] items-center gap-[0.6em] border-b border-home-line bg-home-soft px-[1.62em]">
        <span aria-hidden className={clsx("size-[0.6em] rounded-full", SECTIONS[item.head].bg)} />
        <span className="text-[1.28em] font-bold">
          {SECTIONS[item.head].label} <span className={SECTIONS[item.head].text}>· {item.count}</span>
        </span>
      </li>
    ) : (
      <TaskGroupRows key={item.row.task.id} group={item} columnsByProject={columnsByProject} now={now} who={who} tv selectWidth={selectWidth} />
    ),
  );
  const offices = [...new Set(tasks.map((t) => t.projectName))];

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[24.36em_minmax(0,1fr)] gap-[1.39em]">
      <PersonCard
        person={person}
        title={system ? system.name : person.name}
        subtitle={[system?.personName, offices.join(" · ")].filter(Boolean).join(" · ")}
        avatar={!system}
        clear={system ? { href: system.clearHref, label: "Бүгд рүү" } : { href: "/tasks", label: "Шүүлтүүр цэвэрлэх" }}
        counts={counts}
      />
      {rows.length === 0 ? (
        <section className="flex min-h-0 items-center justify-center rounded-[1.5em] bg-raised shadow-home-card">
          <p className="text-[1.6em] font-semibold text-home-muted">{system ? "Энэ системд ажил алга" : "Энэ хүнд ажил алга"}</p>
        </section>
      ) : (
        <section aria-label="Ажлууд" className="flex min-h-0 flex-col overflow-hidden rounded-[1.5em] bg-raised shadow-home-card">
          <AutoScroll manual>{items}</AutoScroll>
        </section>
      )}
    </div>
  );
}

function PersonCard({
  person,
  title,
  subtitle,
  avatar,
  clear,
  counts,
}: {
  person: AssigneeProgress;
  counts: Record<Section, number>;
  title: string;
  subtitle: string;
  avatar: boolean;
  clear: { href: string; label: string };
}) {
  const list = (Object.keys(SECTIONS) as Section[]).map((key) => ({ label: SECTIONS[key].label, n: counts[key], text: SECTIONS[key].text }));
  return (
    <section data-grow="true" aria-label={title} className="relative flex min-h-0 flex-col gap-[1.16em] rounded-[1.5em] bg-raised shadow-home-card p-[1.62em]">
      <div className="flex min-w-0 items-center gap-[1.04em]">
        {avatar && <Avatar personKey={person.key} name={person.name} size="lg" />}
        <div className="min-w-0">
          <h2 title={title} className="truncate text-[1.74em] font-bold leading-tight">
            {title}
          </h2>
          <p title={subtitle} className="truncate text-[1.28em] text-home-muted">
            {subtitle}
          </p>
        </div>
      </div>
      <p className="flex items-end gap-[0.7em]">
        <span className="text-[5.57em] font-extrabold leading-[0.85] tracking-[-0.03em]">{person.percent}%</span>
        <span className="flex flex-col pb-[0.1em] text-[1.39em] leading-tight">
          <b className="text-done">дууссан</b>
          <span>{person.total} ажлаас</span>
        </span>
      </p>
      <StackBar done={person.done} onTrack={onTrackOf(person)} late={person.overdue} label={title} className="h-[1.16em] gap-[0.17em]" />
      <dl className="flex flex-col gap-[0.4em]">
        {list.map((c) => (
          <div key={c.label} className="flex items-baseline justify-between gap-[1em]">
            <dt className="text-[1.39em]">{c.label}</dt>
            <dd className={clsx("text-[1.62em] font-bold", c.text)}>{c.n}</dd>
          </div>
        ))}
      </dl>
      <Link
        href={clear.href}
        className="mt-auto flex h-[3.25em] shrink-0 items-center justify-center gap-[0.58em] rounded-full bg-home-line hover:bg-home-blue-soft"
      >
        <svg className="size-[1.1em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
        <span className="text-[1.28em] font-semibold">{clear.label}</span>
      </Link>
    </section>
  );
}
