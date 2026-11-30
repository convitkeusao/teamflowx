import type { ApiEndpointBuilder } from "@/lib/base-api";
import type { ActivityItem, AssignedTask, TaskPage } from "../types/kanban-api.types";

export const workspaceEndpoints = (build: ApiEndpointBuilder) => ({
  getMyDueSoon: build.query<{ count: number }, void>({
    query: () => "/tasks/mine/due-soon",
    providesTags: ["MyTasks"],
  }),
  getMyTasks: build.query<{ items: AssignedTask[]; meta: TaskPage["meta"] }, number>({
    query: (page) => `/tasks/mine?page=${page}`,
    providesTags: ["MyTasks"],
  }),
  getProjectActivities: build.query<{ items: ActivityItem[]; meta: TaskPage["meta"] }, { projectId: string; page: number }>({
    query: ({ projectId, page }) => `/projects/${encodeURIComponent(projectId)}/activities?page=${page}`,
    providesTags: (_data, _error, { projectId }) => [{ type: "ProjectActivity", id: projectId }],
  }),
});
