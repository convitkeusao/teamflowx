import { api } from "@/lib/http";
import type {
  BoardLabel,
  ChecklistItem,
  ColumnDivider,
  CommentItem,
  Task,
} from "../types/index";

import type { ActivityItem, TaskChecklist, TaskPage } from "../types/kanban-api.types";

export const boardPath = (boardId: string) => `/boards/${encodeURIComponent(boardId)}`;

export const taskPath = (id: string) => `/tasks/${encodeURIComponent(id)}`;

export const taskApi = {
  list: (boardId: string, query = "") =>
    api<TaskPage>(`/boards/${encodeURIComponent(boardId)}/tasks${query}`),
  get: (taskId: string) => api<Task>(`/tasks/${encodeURIComponent(taskId)}`),
  create: (
    boardId: string,
    data: {
      columnId: string;
      title: string;
      description?: string | null;
      priority?: "LOW" | "MEDIUM" | "HIGH";
      assigneeId?: string | null;
      dueDate?: string | null;
    },
  ) =>
    api<Task>(`/boards/${encodeURIComponent(boardId)}/tasks`, {
      method: "POST",
      body: data,
    }),
  update: (
    taskId: string,
    data: {
      title?: string;
      description?: string | null;
      priority?: "LOW" | "MEDIUM" | "HIGH";
      assigneeId?: string | null;
      dueDate?: string | null;
    },
  ) =>
    api<Task>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      body: data,
    }),
  move: (taskId: string, destinationColumnId: string, position: number) =>
    api<Task>(`/tasks/${encodeURIComponent(taskId)}/move`, {
      method: "PATCH",
      body: { destinationColumnId, position },
    }),
  setLabels: (taskId: string, labelIds: string[]) =>
    api<Task>(`/tasks/${encodeURIComponent(taskId)}/labels`, {
      method: "PUT",
      body: { labelIds },
    }),
  removeLabel: (taskId: string, labelId: string) =>
    api<{ message: string }>(
      `/tasks/${encodeURIComponent(taskId)}/labels/${encodeURIComponent(labelId)}`,
      { method: "DELETE" },
    ),
  remove: (taskId: string) =>
    api<{ message: string }>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
    }),
  comments: (taskId: string) =>
    api<{ items: CommentItem[]; meta: unknown }>(
      `/tasks/${encodeURIComponent(taskId)}/comments`,
    ),
  createComment: (taskId: string, content: string) =>
    api<CommentItem>(`/tasks/${encodeURIComponent(taskId)}/comments`, {
      method: "POST",
      body: { content },
    }),
  checklist: (taskId: string) =>
    api<TaskChecklist>(`/tasks/${encodeURIComponent(taskId)}/checklist`),
  createChecklistItem: (taskId: string, content: string) =>
    api<ChecklistItem>(`/tasks/${encodeURIComponent(taskId)}/checklist`, {
      method: "POST",
      body: { content },
    }),
};

export const labelApi = {
  list: (boardId: string) =>
    api<BoardLabel[]>(`/boards/${encodeURIComponent(boardId)}/labels`),
  create: (boardId: string, name: string, color?: string) =>
    api<BoardLabel>(`/boards/${encodeURIComponent(boardId)}/labels`, {
      method: "POST",
      body: { name, color },
    }),
  update: (labelId: string, data: { name?: string; color?: string }) =>
    api<BoardLabel>(`/labels/${encodeURIComponent(labelId)}`, {
      method: "PATCH",
      body: data,
    }),
  remove: (labelId: string) =>
    api<{ message: string }>(`/labels/${encodeURIComponent(labelId)}`, {
      method: "DELETE",
    }),
};

export const columnDividerApi = {
  create: (boardId: string, columnId: string, afterTaskId: string | null) =>
    api<ColumnDivider>(
      `${boardPath(boardId)}/columns/${encodeURIComponent(columnId)}/dividers`,
      { method: "POST", body: { afterTaskId } },
    ),
  remove: (boardId: string, columnId: string, dividerId: string) =>
    api<{ message: string }>(
      `${boardPath(boardId)}/columns/${encodeURIComponent(columnId)}/dividers/${encodeURIComponent(dividerId)}`,
      { method: "DELETE" },
    ),
};

export const activityApi = {
  board: (boardId: string, query = "") =>
    api<{
      items: ActivityItem[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    }>(`/boards/${encodeURIComponent(boardId)}/activities${query}`),
  task: (taskId: string, query = "") =>
    api<{
      items: ActivityItem[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    }>(`/tasks/${encodeURIComponent(taskId)}/activities${query}`),
};
