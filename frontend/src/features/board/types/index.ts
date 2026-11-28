import type { ColumnStatus } from "../utils/column-status";

export type Task = {
  id: string;
  taskNumber?: number;
  columnId: string;
  title: string;
  description: string | null;
  cover?: string | null;
  coverThumbnail?: string | null;
  githubPullRequestUrl: string | null;
  isCompleted: boolean;
  reviewPending?: boolean;
  isBlocked?: boolean;
  archivedAt?: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  assigneeId: string | null;
  position: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  assignee: { id: string; fullName: string; avatarUrl: string | null } | null;
  column: { id: string; boardId: string; name: string; position: number };
  labels: { id: string; name: string; color: string }[];
};

export type Column = {
  id: string;
  name: string;
  position: number;
  status?: ColumnStatus | null;
  tasks?: Task[];
  dividers?: ColumnDivider[];
};

export type ColumnDivider = {
  id: string;
  columnId: string;
  afterTaskId: string | null;
  createdAt: string;
};

export type BoardLabel = {
  id: string;
  boardId: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
};

export type TaskDraft = {
  id?: string;
  columnId: string;
  title: string;
  description: string;
  dueAt: string;
  assigneeIds: string[];
};

export type CommentItem = {
  id: string;
  taskId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: { id: string; fullName: string; avatarUrl: string | null } | null;
};

export type ChecklistItem = {
  id: string;
  taskId: string;
  content: string;
  isCompleted: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
};

