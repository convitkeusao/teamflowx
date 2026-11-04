import { api } from "@/lib/http";
import type { Board } from "../types/board";

export const boardApi = {
  list: (groupId: string) =>
    api<Board[]>(`/projects/${encodeURIComponent(groupId)}/boards`),
  get: (boardId: string) =>
    api<Board>(`/boards/${encodeURIComponent(boardId)}`),
  update: (
    boardId: string,
    data: { name?: string; description?: string | null },
  ) =>
    api<Board>(`/boards/${encodeURIComponent(boardId)}`, {
      method: "PATCH",
      body: data,
    }),
  remove: (boardId: string) =>
    api<{ message: string }>(`/boards/${encodeURIComponent(boardId)}`, {
      method: "DELETE",
    }),
};
