export type Insertion = { position: number; beforeId?: string; afterId?: string };
export type TaskMove = Insertion & { kind: "task"; taskId: string; destinationColumnId: string };
export type ColumnMove = Insertion & { kind: "column"; columnId: string };
export type BoardMove = TaskMove | ColumnMove;

export type BoardPositions = { taskIdsByColumn: Record<string, string[]> };

export function resolveInsertion(ids: string[], move: Insertion) {
  const before = move.beforeId === undefined ? -1 : ids.indexOf(move.beforeId);
  if (before >= 0) return before;
  const after = move.afterId === undefined ? -1 : ids.indexOf(move.afterId);
  return after >= 0 ? after + 1 : Math.max(0, Math.min(move.position, ids.length));
}

export function resolveTaskPosition(board: BoardPositions, move: TaskMove) {
  return resolveInsertion(
    (board.taskIdsByColumn[move.destinationColumnId] ?? []).filter((id) => id !== move.taskId),
    move,
  );
}
