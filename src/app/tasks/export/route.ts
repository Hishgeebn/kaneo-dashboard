import { connection } from "next/server";
import { env } from "@/lib/env";
import { getSubtaskParents, getWorkspaceTasks } from "@/lib/kaneo/tasks";
import { assigneeOptions, exportRows, filterTasks, isMonth, systemOptions, toTaskItems } from "@/lib/tasks-progress";
import { xlsx, XLSX_TYPE } from "@/lib/xlsx";

const text = (body: string, status: number) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/**
 * «Excel татах»: /tasks/export?month=YYYY-MM&project=&assignee=&system= → .xlsx of the matching tasks (parents and
 * subtasks each a row). `month` = created in that Ulaanbaatar month, empty = all; unknown project/person/system are
 * ignored, like on /tasks. Read-only.
 */
export async function GET(request: Request) {
  if (!env.KANEO_TASKS_WORKSPACE_ID) return text("Ажлын явц тохируулаагүй байна", 503);
  const params = new URL(request.url).searchParams;
  const month = params.get("month") ?? "";
  if (month && !isMonth(month)) return text("Сар буруу байна (YYYY-MM)", 400);

  const { projects, members } = await getWorkspaceTasks();
  await connection(); // overdue depends on the current time
  const all = toTaskItems(projects, members, new Date());
  const projectId = projects.find((p) => p.id === params.get("project"))?.id ?? "";
  const assignee = assigneeOptions(members, all).find((a) => a.key === params.get("assignee"))?.key ?? "";
  const system = systemOptions(all).find((s) => s.key === params.get("system"))?.key ?? "";
  const parentOf = await getSubtaskParents(all.map((t) => t.id).sort());

  const body = xlsx(exportRows(filterTasks(all, { projectId, assignee, system, month }), all, parentOf));
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="ajliin-yavts-${month || "buh"}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
