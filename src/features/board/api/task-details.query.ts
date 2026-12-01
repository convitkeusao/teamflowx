import type { ApiEndpointBuilder } from "@/lib/base-api";
import type { Page } from "@/types/api-contracts";
import type { Task } from "../types/index";
import type { GitHubPullRequest, TaskUpdate } from "../types/kanban-api.types";
import { boardPath, taskPath } from "./kanban-api";

import { optimisticallyUpdateTask } from "./kanban-query";

export const taskDetailsEndpoints = (build: ApiEndpointBuilder) => ({
  getTaskGitHubPullRequest: build.query<GitHubPullRequest | null, { taskId: string; url: string }>({
    query: ({ taskId }) => `${taskPath(taskId)}/github`,
  }),
  getTaskDetails: build.query<Task, string>({
    query: taskPath,
    providesTags: (_data, _error, id) => [{ type: "TaskDetails", id }],
  }),
  getArchivedTasks: build.query<Page<Task>, { boardId: string; page: number; search: string }>({
    query: ({ boardId, page, search }) => `${boardPath(boardId)}/tasks/archived?${new URLSearchParams({ page: String(page), search })}`,
    providesTags: (_data, _error, { boardId }) => [{ type: "KanbanTasks", id: boardId }],
  }),
  setTaskArchived: build.mutation<{ archivedAt: string | null }, { taskId: string; boardId: string; archive: boolean }>({
    query: ({ taskId, archive }) => ({ url: `${taskPath(taskId)}/${archive ? "archive" : "restore"}`, method: "PATCH" }),
    invalidatesTags: (_data, error, { taskId, boardId }) =>
      error ? [] : [{ type: "TaskDetails", id: taskId }, { type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"],
  }),
  deleteArchivedTask: build.mutation<{ message: string }, { taskId: string; boardId: string }>({
    query: ({ taskId }) => ({ url: taskPath(taskId), method: "DELETE" }),
    invalidatesTags: (_data, error, { boardId }) =>
      error ? [] : [{ type: "KanbanTasks", id: boardId }, "ProjectActivity"],
  }),
  setTaskCover: build.mutation<{ cover: string | null }, { taskId: string; boardId: string; cover: string | null; thumbnail?: string }>({
    query: ({ taskId, cover, thumbnail }) => ({ url: `${taskPath(taskId)}/cover`, method: "PATCH", body: { cover, thumbnail } }),
    invalidatesTags: (data, _error, { taskId, boardId }) => data
      ? [{ type: "TaskDetails", id: taskId }, { type: "KanbanTasks", id: boardId }, "ProjectActivity"]
      : [],
  }),
  updateTaskDetails: build.mutation<Task, {
    taskId: string; boardId: string; changes: TaskUpdate; requireTaskReview?: boolean;
  }>({
    query: ({ taskId, changes }) => ({
      url: taskPath(taskId),
      method: "PATCH",
      body: changes,
    }),
    async onQueryStarted(args, { dispatch, queryFulfilled }) {
      await dispatch(optimisticallyUpdateTask(args, queryFulfilled));
    },
  }),
  setTaskDetailLabels: build.mutation<Task, { taskId: string; boardId: string; labelIds: string[] }>({
    query: ({ taskId, labelIds }) => ({
      url: `${taskPath(taskId)}/labels`,
      method: "PUT",
      body: { labelIds },
    }),
    invalidatesTags: (_data, error, { taskId, boardId }) =>
      error ? [] : [{ type: "TaskDetails", id: taskId }, { type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"],
  }),
});
