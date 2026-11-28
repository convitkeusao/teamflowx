import { createAction, createReducer } from "@reduxjs/toolkit";
import { emptyBoard, type BoardEntities } from "./board-entities.ts";
import { columnsAdapter } from "./columns.slice.ts";
import { tasksAdapter } from "./cards.slice.ts";

export type Insertion = { position: number; beforeId?: string; afterId?: string };
export type TaskMove = Insertion & { kind: "task"; taskId: string; destinationColumnId: string };
export type ColumnMove = Insertion & { kind: "column"; columnId: string };
export type BoardMove = TaskMove | ColumnMove;

export function taskDropInsertion(
  board: BoardEntities,
  taskId: string,
  destinationId: string,
  targetTaskId?: string,
  edge?: "before" | "after",
) {
  const order = board.taskIdsByColumn[destinationId];
  const task = board.tasks.entities[taskId];
  if (!order || !task || taskId === targetTaskId) return;
  const sourceIndex = order.indexOf(taskId);
  const targetIndex = targetTaskId === undefined ? order.length : order.indexOf(targetTaskId);
  if (targetIndex < 0) return;
  const afterTarget = targetTaskId !== undefined && (edge
    ? edge === "after"
    : sourceIndex >= 0 && sourceIndex < targetIndex);
  const boundary = targetIndex + Number(afterTarget);
  const position = boundary - Number(sourceIndex >= 0 && sourceIndex < boundary);
  if (sourceIndex === position) return;
  const idAt = (index: number) => order[index + Number(sourceIndex >= 0 && sourceIndex <= index)];
  return { position, beforeId: idAt(position), afterId: idAt(position - 1) };
}

function resolveInsertion(ids: string[], move: Insertion) {
  const before = move.beforeId === undefined ? -1 : ids.indexOf(move.beforeId);
  if (before >= 0) return before;
  const after = move.afterId === undefined ? -1 : ids.indexOf(move.afterId);
  return after >= 0 ? after + 1 : Math.max(0, Math.min(move.position, ids.length));
}

export function resolveTaskPosition(board: BoardEntities, move: TaskMove) {
  return resolveInsertion(
    (board.taskIdsByColumn[move.destinationColumnId] ?? []).filter((id) => id !== move.taskId),
    move,
  );
}

export const applyBoardMove = createAction<{ move: BoardMove; position?: number }>("kanban/applyBoardMove");

export const boardOrderReducer = createReducer(emptyBoard, (builder) => {
  builder.addCase(applyBoardMove, (board, { payload: { move, position } }) => {
    if (move.kind === "column") {
      if (!board.columns.entities[move.columnId]) return;
      const order = board.columns.ids.filter((id) => id !== move.columnId);
      order.splice(resolveInsertion(order, move), 0, move.columnId);
      columnsAdapter.updateMany(board.columns, order.flatMap((id, index) =>
        board.columns.entities[id].position === index ? [] : [{ id, changes: { position: index } }],
      ));
      return;
    }

    const task = board.tasks.entities[move.taskId];
    const destinationId = move.destinationColumnId;
    if (!task || !board.columns.entities[destinationId]) return;
    const sourceId = task.columnId;
    const targetPosition = position ?? resolveTaskPosition(board, move);
    const source = board.taskIdsByColumn[sourceId].filter((id) => id !== task.id);
    const destination = sourceId === destinationId ? source : [...board.taskIdsByColumn[destinationId]];
    destination.splice(targetPosition, 0, task.id);
    board.taskIdsByColumn[sourceId] = source;
    board.taskIdsByColumn[destinationId] = destination;
    const affected = sourceId === destinationId ? [destinationId] : [sourceId, destinationId];
    tasksAdapter.updateMany(board.tasks, affected.flatMap((columnId) =>
      board.taskIdsByColumn[columnId].flatMap((id, index) => {
        const entry = board.tasks.entities[id];
        return entry.columnId === columnId && entry.position === index
          ? []
          : [{ id, changes: { columnId, position: index } }];
      }),
    ));
  });
});
