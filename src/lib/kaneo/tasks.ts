import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "@/lib/env";
import type { ProgressMember, ProgressProject } from "@/lib/tasks-progress";
import { KANEO_REVALIDATE_SECONDS } from "@/lib/timing";
import { getAllBoards, getProjects, getWorkspaceMembers } from "./client";
import { KANEO_CACHE_TAG } from "./requests";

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
      })),
    })),
    members: members.map((m) => ({ id: m.id, name: m.name })),
    fetchedAt: new Date(),
  };
}
