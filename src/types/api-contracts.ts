export type ProjectRole = "OWNER" | "MEMBER" | "VIEWER";
export type KanbanTemplate = "blank" | "personal" | "software" | "content" | "operations";

export type Page<T> = {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
