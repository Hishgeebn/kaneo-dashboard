import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "@/lib/env";
import { subtaskParents, type ProgressMember, type ProgressProject } from "@/lib/tasks-progress";
import { KANEO_REVALIDATE_SECONDS, RELATIONS_REVALIDATE_SECONDS } from "@/lib/timing";
import { getAllBoards, getProjects, getTaskRelations, getWorkspaceMembers } from "./client";
import { KANEO_CACHE_TAG } from "./requests";

export { KANEO_CACHE_TAG };

/** Tag on the cached subtask links. Not the `kaneo` tag: «Шинэчлэх» and webhooks would redo one call per task. */
export const RELATIONS_CACHE_TAG = "kaneo-relations";

/**
 * Every task of every (non-archived, non-excluded) project in KANEO_TASKS_WORKSPACE_ID, with each
 * board's columns (`isFinal` decides "done") and the workspace members (to name assignees).
 * Cached like getStudentRequests: Kaneo is called at most once per KANEO_REVALIDATE_SECONDS, and the
 * «Шинэчлэх» button drops it through the same tag.
 */
export async function getWorkspaceTasks(): Promise<{
  projects: ProgressProject[];
  members: ProgressMember[];
  fetchedAt: Date;
}> {
  "use cache";
  cacheLife({ stale: 30, revalidate: KANEO_REVALIDATE_SECONDS, expire: 24 * 3600 });
  cacheTag(KANEO_CACHE_TAG);

  const workspaceId = env.KANEO_TASKS_WORKSPACE_ID;
  const [allProjects, members] = await Promise.all([getProjects(workspaceId), getWorkspaceMembers(workspaceId)]);
  const projects = allProjects.filter((p) => !env.excludeProjects.some((word) => p.name.toLowerCase().includes(word)));
  const boards = await getAllBoards(projects.map((p) => p.id));

  return {
    projects: projects.map((p, i) => ({
      id: p.id,
      name: p.name,
      columns: boards[i].columnList,
      tasks: boards[i].tasks.map((t) => ({
        id: t.id,
        title: t.title,
        number: t.number,
        status: t.status,
        userId: t.userId,
        assigneeName: t.assigneeName,
        dueDate: t.dueDate,
        createdAt: t.createdAt,
        labels: t.labels.map((l) => l.name),
      })),
    })),
    members: members.map((m) => ({ id: m.id, name: m.name })),
    fetchedAt: new Date(),
  };
}

/**
 * child task id → parent task id for the given tasks (Kaneo has no bulk relation route: one call per task, at most
 * 8 at a time). Cached RELATIONS_REVALIDATE_SECONDS under RELATIONS_CACHE_TAG. If Kaneo fails, `{}`: the page
 * still renders, just without nesting.
 */
export async function getSubtaskParents(taskIds: string[]): Promise<Record<string, string>> {
  try {
    return await loadSubtaskParents(taskIds);
  } catch (error) {
    console.warn("Kaneo: subtask links not loaded, showing tasks flat", error);
    return {};
  }
}

// Throws instead of returning `{}`, so a failure is not cached for 5 minutes.
async function loadSubtaskParents(taskIds: string[]) {
  "use cache";
  cacheLife({ stale: 60, revalidate: RELATIONS_REVALIDATE_SECONDS, expire: 24 * 3600 });
  cacheTag(RELATIONS_CACHE_TAG);
  return subtaskParents((await getTaskRelations(taskIds)).flat());
}
