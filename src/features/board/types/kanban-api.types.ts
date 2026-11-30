import type { ChecklistItem, Column, CommentItem, Task } from "./index";

export type BoardColumn = Column & {
  boardId: string;
  createdAt: string;
  updatedAt: string;
};

export type TaskPage = {
  items: (BoardColumn & { tasks: Task[]; dividers?: unknown })[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type TaskChecklist = {
  items: ChecklistItem[];
  totalItems: number;
  completedItems: number;
  progress: number;
};

export type ActivityItem = {
  id: string;
  boardId: string;
  board: { id: string; name: string };
  taskId: string | null;
  action: string;
  metadata: unknown;
  createdAt: string;
  actor: { id: string; fullName: string; avatarUrl: string | null } | null;
  task: { id: string; title: string } | null;
};

export type TaskMove = {
  taskId: string;
  destinationColumnId: string;
  position: number;
};

export type TaskUpdate = Partial<Pick<Task, "title" | "description" | "priority" | "assigneeId" | "dueDate" | "isCompleted" | "isBlocked" | "githubPullRequestUrl">> & {
  reviewAction?: "approve" | "request_changes";
};
export type GitHubPullRequest = {
  number: number;
  title: string;
  status: "draft" | "open" | "merged" | "closed";
  updatedAt: string | null;
};
export type TaskCommentsPage = { items: CommentItem[]; meta: TaskPage["meta"] };
export type AssignedTask = Task & { project: { id: string; name: string }; boardName: string };
