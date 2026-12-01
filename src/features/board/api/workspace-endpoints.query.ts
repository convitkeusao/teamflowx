import type { ApiEndpointBuilder } from "@/lib/base-api";
import type { Page } from "@/types/api-contracts";
import type { ActivityItem, AssignedTask } from "../types/kanban-api.types";

export const workspaceEndpoints = (build: ApiEndpointBuilder) => ({
  getMyDueSoon: build.query<{ count: number }, void>({
    query: () => "/tasks/mine/due-soon",
    providesTags: ["MyTasks"],
  }),
  getMyTasks: build.query<Page<AssignedTask>, number>({
    query: (page) => `/tasks/mine?page=${page}`,
    providesTags: ["MyTasks"],
  }),
  getProjectActivities: build.query<Page<ActivityItem>, { projectId: string; page: number }>({
    query: ({ projectId, page }) => `/projects/${encodeURIComponent(projectId)}/activities?page=${page}`,
    providesTags: (_data, _error, { projectId }) => [{ type: "ProjectActivity", id: projectId }],
  }),
});
