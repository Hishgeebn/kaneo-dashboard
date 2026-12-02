import type { Metadata } from "next";
import { connection } from "next/server";
import { format } from "date-fns";
import { tz } from "@date-fns/tz";
import { env } from "@/lib/env";
import { getWorkspaceTasks } from "@/lib/kaneo/tasks";
import { assigneeOptions, buildTaskProgress, lateTasks, toTaskItems } from "@/lib/tasks-progress";
import { AssigneeCards } from "@/components/AssigneeCards";
import { Card } from "@/components/Card";
import { ProjectProgress } from "@/components/ProjectProgress";
import { TaskFilters } from "@/components/TaskFilters";
import { TaskSummary } from "@/components/TaskSummary";
import { TasksHeader } from "@/components/TasksHeader";
import { TvHero } from "@/components/tv/TvHero";
import { TvLanes } from "@/components/tv/TvLanes";
import { TvLate } from "@/components/tv/TvLate";
import { TvPeople } from "@/components/tv/TvPeople";
import { TvShell } from "@/components/tv/TvShell";
import { TvTopBar } from "@/components/tv/TvTopBar";
import { TasksShell } from "./TasksShell";

export const metadata: Metadata = {
  title: "Ажлын явц",
  description: "Kaneo-гийн төсөл болон хүн бүрийн ажлын явц",
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * «Ажлын явц»: ?project=<id>&assignee=<user id | none>.
 * The default is the TV view (one screen, no scrolling, pages rotate); ?tv=0 is the list view for a desktop or phone.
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
  const options = assigneeOptions(members, toTaskItems(projects, members, now));
  const project = projects.find((p) => p.id === first(params.project));
  const person = options.find((a) => a.key === first(params.assignee));
  const projectId = project?.id ?? "";
  const assignee = person?.key ?? "";

  const progress = buildTaskProgress(projects, members, now, { projectId, assignee });
  const empty = progress.summary.total === 0;
  const emptyText =
    projectId || assignee
      ? "Сонгосон шүүлтүүрт таарах ажил олдсонгүй. Шүүлтүүрийг цэвэрлэж бүх ажлыг харна уу."
      : "Энэ ажлын талбарт одоогоор ажил алга байна.";

  if (!desktop) {
    const projectOptions = projects.map((p) => ({ key: p.id, name: p.name }));
    return (
      <TvShell>
        <TvTopBar
          updatedAt={updatedAt}
          projectName={project?.name}
          personName={person?.name}
          projects={projectOptions}
          assignees={options}
          project={projectId}
          assignee={assignee}
        />
        {empty ? (
          <TvMessage title="Task алга">{emptyText}</TvMessage>
        ) : (
          <>
            <TvHero summary={progress.summary} />
            <div className="grid min-h-0 flex-1 grid-cols-[58fr_42fr] gap-x-[3em] [&>*]:min-w-0">
              <TvLanes rows={progress.byProject} />
              <TvPeople people={progress.byAssignee} />
            </div>
            <TvLate tasks={lateTasks(progress.byAssignee.flatMap((p) => p.openTasks), 6)} />
          </>
        )}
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
        desktop
      />
      {empty ? (
        <Message title="Task алга">{emptyText}</Message>
      ) : (
        <>
          <TaskSummary summary={progress.summary} />
          <ProjectProgress rows={progress.byProject} />
          <AssigneeCards people={progress.byAssignee} now={now} />
        </>
      )}
    </TasksShell>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-6 text-center">
      <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{children}</p>
    </Card>
  );
}

/** Empty / not-set-up message at TV size. */
function TvMessage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
      <h2 className="text-[3em] font-extrabold leading-tight">{title}</h2>
      <p className="mt-[0.5em] max-w-[34em] text-[1.5em] font-medium leading-snug text-ink-muted">{children}</p>
    </div>
  );
}
