import Link from "next/link";
import { filterHref } from "@/lib/tasks-progress";
import { Segmented } from "../Segmented";
import { PersonMenu } from "./PersonMenu";

/**
 * The TV filter row (the design mock): «Төсөл» chips in ONE row (Бүгд + every project; they shrink and end in «…»
 * rather than wrap) and the «Хүн» menu with every person; a «×» next to it drops the chosen person. Every choice is a
 * link that keeps the other filters (and the system), so the URL is the state.
 */
export function TvFilterBar({
  projects,
  people,
  stack,
  project,
  assignee,
  system,
}: {
  projects: { id: string; name: string }[];
  /** Every person for the menu, «Хариуцагчгүй» last (`assigneeOptions`). */
  people: { key: string; name: string }[];
  stack: { key: string; name: string }[];
  project: string;
  assignee: string;
  system: string;
}) {
  const chips = [{ id: "", name: "Бүгд" }, ...projects].map((p) => ({
    key: p.id || "all",
    label: p.name,
    href: filterHref({ project: p.id, assignee, system }),
    active: p.id === project,
  }));
  return (
    <div className="mt-[0.93em] flex h-[3.5em] shrink-0 items-center gap-[1.39em]">
      <div className="flex min-w-0 flex-1 items-center gap-[0.81em]">
        <span className="shrink-0 text-[1.28em] font-bold text-home-on-dark-muted">Төсөл</span>
        <Segmented label="Төсөл сонгох" items={chips} compact />
      </div>
      <span aria-hidden className="h-[2.3em] w-px shrink-0 bg-white/30" />
      <div className="flex shrink-0 items-center gap-[0.81em]">
        <span className="text-[1.28em] font-bold text-home-on-dark-muted">Хүн</span>
        <PersonMenu
          all={filterHref({ project, system })}
          people={people.map((p) => ({ ...p, href: filterHref({ project, assignee: p.key, system }) }))}
          stack={stack}
          selected={assignee}
        />
        {assignee && (
          <Link
            href={filterHref({ project, system })}
            aria-label="Хүний шүүлтүүр цэвэрлэх"
            title="Хүний шүүлтүүр цэвэрлэх"
            className="flex size-[3.25em] shrink-0 items-center justify-center rounded-full bg-raised shadow-home-card hover:bg-home-soft"
          >
            <svg className="size-[1.3em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </Link>
        )}
      </div>
    </div>
  );
}
