"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { setTaskStatus } from "@/lib/kaneo/client";
import { getWorkspaceTasks, KANEO_CACHE_TAG } from "@/lib/kaneo/tasks";
import { broadcast } from "@/lib/live";
import { canMoveTask } from "@/lib/tasks-progress";

export type StatusChange = { ok: boolean; message: string } | null;

const input = z.object({ taskId: z.string().min(1).max(64), status: z.string().min(1).max(64) });

/**
 * «Ажлын явц»: moves a task of KANEO_TASKS_WORKSPACE_ID to another column of its own project.
 * No login, by the owner's decision: anyone who can open /tasks can do it, and Kaneo records the change under
 * the API token's user. Refused for tasks outside that workspace, excluded projects and foreign columns.
 */
export async function changeTaskStatus(taskId: string, _prev: StatusChange, formData: FormData): Promise<StatusChange> {
  const parsed = input.safeParse({ taskId, status: formData.get("status") });
  if (!parsed.success) return { ok: false, message: "Энэ ажлын төлвийг эндээс өөрчлөх боломжгүй" };
  const { status } = parsed.data;
  taskId = parsed.data.taskId;

  let projects;
  try {
    ({ projects } = await getWorkspaceTasks());
  } catch {
    return { ok: false, message: "Kaneo-оос ажлын жагсаалт авч чадсангүй. Дахин оролдоно уу" };
  }
  const check = canMoveTask(projects, taskId, status);
  if (!check.ok) return { ok: false, message: "Энэ ажлын төлвийг эндээс өөрчлөх боломжгүй" };

  const result = await setTaskStatus(taskId, status);
  if (!result.ok) return { ok: false, message: "Kaneo төлөв өөрчлөхийг зөвшөөрсөнгүй. Дахин оролдоно уу" };

  console.info(`[tasks] status changed: task ${taskId} in project ${check.projectId}: ${check.from} → ${status}`);
  updateTag(KANEO_CACHE_TAG);
  broadcast("change", { at: new Date().toISOString() });
  return { ok: true, message: "Хадгалсан" };
}
