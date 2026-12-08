export const boardPath = (boardId: string) => `/boards/${encodeURIComponent(boardId)}`;

export const taskPath = (id: string) => `/tasks/${encodeURIComponent(id)}`;
