import type { Metadata } from "next";
import { connection } from "next/server";
import { format } from "date-fns";
import { tz } from "@date-fns/tz";
import { env } from "@/lib/env";
import { getSubtaskParents, getWorkspaceTasks } from "@/lib/kaneo/tasks";
import {
  taskGroup,
  tasksOfSystem,
  assigneeOptions,
  buildTaskProgress,
  filterHref,
  lateTasks,
  monthOptions,
  NO_SYSTEM_KEY,
  systemOptions,
  toTaskItems,
  unassignedLast,
  UNASSIGNED_KEY,
} from "@/lib/tasks-progress";
import Link from "next/link";
import { AssigneeCards } from "@/components/AssigneeCards";
import { LateList } from "@/components/LateList";
import { PeopleSummary } from "@/components/PeopleSummary";
import { Card } from "@/components/Card";
import { ExportForm } from "@/components/ExportForm";
import { ProjectProgress } from "@/components/ProjectProgress";
import { TaskFilters } from "@/components/TaskFilters";
import { TaskSummary } from "@/components/TaskSummary";
import { TasksHeader } from "@/components/TasksHeader";
import { TvFilterBar } from "@/components/tv/TvFilterBar";
import { TvHero } from "@/components/tv/TvHero";
import { TvLanes } from "@/components/tv/TvLanes";
import { TvLate } from "@/components/tv/TvLate";
import { TvPeople } from "@/components/tv/TvPeople";
import { TvPersonTasks } from "@/components/tv/TvPersonTasks";
import { TvShell } from "@/components/tv/TvShell";
import { TvSystems } from "@/components/tv/TvSystems";
import { TvTopBar } from "@/components/tv/TvTopBar";
import { TasksShell } from "./TasksShell";

export const metadata: Metadata = {
  title: "Ажлын явц",
  description: "Kaneo-гийн төсөл болон хүн бүрийн ажлын явц",
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * «Ажлын явц»: ?project=<id>&assignee=<user id | none>&system=<Kaneo label name | none>.
 * The default is the TV view (one screen, no scrolling, pages rotate; a chosen person gets their own task list);
 * ?tv=0 is the list view for a desktop or phone.
 */
export default async function Page({ searchParams }: PageProps<"/tasks">) {
  const params = await searchParams;
  const desktop = first(params.tv) === "0";

  if (!env.KANEO_TASKS_WORKSPACE_ID) {
    const title = "Ажлын явц тохируулаагүй байна";
    const text = "Серверийн тохиргоонд ажлын талбарын дугаарыг (KANEO_TASKS_WORKSPACE_ID) оруулаад дахин ачаална уу.";
    return desktop ? (
      <TasksShell>
        <TasksHeader />
        <Message title={title}>{text}</Message>
      </TasksShell>
    ) : (
      <TvShell>
        <TvTopBar />
        <TvMessage title={title}>{text}</TvMessage>
      </TvShell>
    );
  }

  const { projects, members, fetchedAt } = await getWorkspaceTasks();
  await connection(); // overdue depends on the current time, so run it per request
  const now = new Date();
  const updatedAt = format(fetchedAt, "HH:mm", { in: tz("Asia/Ulaanbaatar") });

  // Only values that exist are used; anything else (an old or mistyped link) means «Бүгд».
  const all = toTaskItems(projects, members, now);
  const options = assigneeOptions(members, all);
  const project = projects.find((p) => p.id === first(params.project));
  const person = options.find((a) => a.key === first(params.assignee));
  const chosenSystem = systemOptions(all).find((s) => s.key === first(params.system));
  const projectId = project?.id ?? "";
  const assignee = person?.key ?? "";
  const system = chosenSystem?.key ?? "";
  const months = monthOptions(all);

  const progress = buildTaskProgress(projects, members, now, { projectId, assignee, system });
  // Subtask links only change nesting and the «2/5 дууссан» counts; totals never depend on them.
  const parentOf = await getSubtaskParents(all.map((t) => t.id).sort());
  const columnsByProject = Object.fromEntries(projects.map((p) => [p.id, p.columns.map(({ id, name }) => ({ id, name }))]));
  const empty = progress.summary.total === 0;
  const late = lateTasks(progress.byAssignee.flatMap((p) => p.openTasks), 6);
  // ?system=: that system's tasks (within the chosen project and person), shown as one list.
  const systemTasks = chosenSystem
    ? taskGroup(chosenSystem.key, chosenSystem.name, tasksOfSystem(all.filter((t) => !projectId || t.projectId === projectId), chosenSystem.key, assignee))
    : null;
  const emptyText =
    projectId || assignee || system
      ? "Сонгосон шүүлтүүрт таарах ажил олдсонгүй. Шүүлтүүрийг цэвэрлэж бүх ажлыг харна уу."
      : "Энэ ажлын талбарт одоогоор ажил алга байна.";

  if (!desktop) {
    // The filter row (project chips, person menu), the rows of «Албад» / «Хүмүүс» and the «Системүүд» tiles are links; the head
    // names what is chosen.
    const named = unassignedLast(progress.byAssignee).filter((p) => p.key !== UNASSIGNED_KEY); // people with tasks, as in «Хүмүүс»
    const one = assignee ? progress.byAssignee.find((p) => p.key === assignee) : undefined;
    const chosen = [
      project?.name,
      person?.name,
      chosenSystem && (system === NO_SYSTEM_KEY ? chosenSystem.name : `Систем: ${chosenSystem.name}`),
    ].filter(Boolean);
    const subtitle = chosen.length > 0 ? `Шүүлтүүр: ${chosen.join(" · ")}` : `UFE-ийн бүх төсөл · ${projects.length} алба · ${named.length} хүн`;
    return (
      <TvShell>
        <TvTopBar
          updatedAt={updatedAt}
          subtitle={subtitle}
          clearHref={system ? "/tasks" : undefined}
          listHref={filterHref({ project: projectId, assignee, system, tv: "0" })}
        >
          <ExportForm tv months={months} project={projectId} assignee={assignee} system={system} />
        </TvTopBar>
        <TvFilterBar
          projects={projects.map(({ id, name }) => ({ id, name }))}
          people={options}
          stack={named.slice(0, 3)}
          project={projectId}
          assignee={assignee}
          system={system}
        />
        <div className="mt-[1.62em] flex min-h-0 flex-1 flex-col">
          {systemTasks && chosenSystem ? (
            // A system shows its own tasks (only the chosen person's, if one is chosen), like a person does.
            <TvPersonTasks
              person={systemTasks}
              all={all}
              parentOf={parentOf}
              columnsByProject={columnsByProject}
              now={now}
              system={{ name: chosenSystem.name, personName: person?.name, clearHref: "/tasks" }}
            />
          ) : empty ? (
            <TvMessage title="Ажил алга">{emptyText}</TvMessage>
          ) : one ? (
            <TvPersonTasks person={one} all={all} parentOf={parentOf} columnsByProject={columnsByProject} now={now} />
          ) : (
            // «Системүүд» is the strip under «Албад» and «Хүмүүс», as tall as its tiles need (every system at once).
            <div className="grid min-h-0 flex-1 grid-cols-[520fr_580fr_660fr] grid-rows-[minmax(0,1fr)_auto] gap-[1.39em] [&>*]:min-w-0">
              <div className="row-span-2 flex min-h-0 flex-col gap-[1.39em]">
                <TvHero summary={progress.summary} />
                <TvLate tasks={late} />
              </div>
              <TvLanes projects={progress.byProject} system={system} />
              <TvPeople people={progress.byAssignee} project={projectId} system={system} />
              <TvSystems systems={progress.bySystem} project={projectId} system={system} className="col-span-2" />
            </div>
          )}
        </div>
      </TvShell>
    );
  }

  return (
    <TasksShell>
      <TasksHeader updatedAt={updatedAt} />
      <TaskFilters
        projects={projects.map((p) => ({ key: p.id, name: p.name }))}
        assignees={options}
        project={projectId}
        assignee={assignee}
        system={system}
        systemName={chosenSystem?.name}
        desktop
      />
      <ExportForm months={months} project={projectId} assignee={assignee} system={system} />
      {systemTasks && chosenSystem ? (
        systemTasks.total === 0 ? (
          <Message title="Энэ системд ажил алга">Шүүлтүүрийг цэвэрлээд бүх ажлыг харна уу.</Message>
        ) : (
          <AssigneeCards people={[systemTasks]} now={now} all={all} parentOf={parentOf} columnsByProject={columnsByProject} system />
        )
      ) : empty ? (
        <Message title="Ажил алга">{emptyText}</Message>
      ) : (
        <>
          <TaskSummary summary={progress.summary} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ProjectProgress rows={progress.byProject} />
            <ProjectProgress
              title="Системүүд"
              keepOrder
              rows={progress.bySystem.map((s) => ({ ...s, id: s.key, href: filterHref({ project: projectId, system: s.key, tv: "0" }) }))}
            />
            <PeopleSummary people={progress.byAssignee} project={projectId} system={system} />
          </div>
          <LateList tasks={late} />
          <AssigneeCards people={progress.byAssignee} now={now} all={all} parentOf={parentOf} columnsByProject={columnsByProject} />
        </>
      )}
      <nav aria-label="Хуудас" className="flex flex-wrap justify-center gap-2 self-center rounded-full bg-raised px-2 shadow-home-card">
        <Link href="/" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-home-blue underline-offset-4 hover:underline">
          Хүсэлтийн тойм
        </Link>
        <Link href="/tasks" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-home-blue underline-offset-4 hover:underline">
          Дэлгэцийн харагдац
        </Link>
      </nav>
    </TasksShell>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-6 text-center">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-home-muted">{children}</p>
    </Card>
  );
}

/** Empty / not-set-up message at TV size. */
function TvMessage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
      <h2 className="text-[3em] font-bold leading-tight text-white">{title}</h2>
      <p className="mt-[0.5em] max-w-[34em] text-[1.5em] font-medium leading-snug text-home-on-dark-muted">{children}</p>
    </div>
  );
}
