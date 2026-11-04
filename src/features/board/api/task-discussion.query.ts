import type { ApiEndpointBuilder } from "@/lib/base-api";
import type { ChecklistItem, CommentItem } from "../types/index";
import type { TaskChecklist, TaskCommentsPage } from "../types/kanban-api.types";
import { taskPath } from "./kanban-api";

const checklistItemPath = (id: string) => `/checklist/${encodeURIComponent(id)}`;
const checklistTag = (taskId: string) => ({ type: "TaskChecklist" as const, id: taskId });

export const taskDiscussionEndpoints = (build: ApiEndpointBuilder) => ({
  getTaskChecklist: build.query<TaskChecklist, string>({
    query: (taskId) => `${taskPath(taskId)}/checklist`,
    providesTags: (_data, _error, taskId) => [checklistTag(taskId)],
  }),
  addChecklistItem: build.mutation<ChecklistItem, { taskId: string; content: string }>({
    query: ({ taskId, content }) => ({
      url: `${taskPath(taskId)}/checklist`,
      method: "POST",
      body: { content },
    }),
    invalidatesTags: (_data, error, { taskId }) => error ? [] : [checklistTag(taskId), "ProjectActivity"],
  }),
  updateChecklistItem: build.mutation<ChecklistItem, {
    taskId: string;
    itemId: string;
    changes: Partial<Pick<ChecklistItem, "content" | "isCompleted">>;
  }>({
    query: ({ itemId, changes }) => ({
      url: checklistItemPath(itemId),
      method: "PATCH",
      body: changes,
    }),
    invalidatesTags: (_data, error, { taskId }) => error ? [] : [checklistTag(taskId), "ProjectActivity"],
  }),
  deleteChecklistItem: build.mutation<{ message: string }, { taskId: string; itemId: string }>({
    query: ({ itemId }) => ({ url: checklistItemPath(itemId), method: "DELETE" }),
    invalidatesTags: (_data, error, { taskId }) => error ? [] : [checklistTag(taskId), "ProjectActivity"],
  }),
  getTaskComments: build.query<TaskCommentsPage, { taskId: string; page: number }>({
    query: ({ taskId, page }) => `${taskPath(taskId)}/comments?page=${page}`,
    providesTags: (_data, _error, { taskId }) => [{ type: "TaskComments", id: taskId }],
  }),
  addTaskComment: build.mutation<CommentItem, { taskId: string; content: string }>({
    query: ({ taskId, content }) => ({
      url: `${taskPath(taskId)}/comments`,
      method: "POST",
      body: { content },
    }),
    invalidatesTags: (_data, error, { taskId }) =>
      error ? [] : [{ type: "TaskComments", id: taskId }, "ProjectActivity"],
  }),
});
