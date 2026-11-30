import { createAction, createReducer } from "@reduxjs/toolkit";
import { emptyBoard, type BoardEntities } from "./board-entities.ts";
import { columnsAdapter } from "./columns.slice.ts";
import { tasksAdapter } from "./cards.slice.ts";

import { resolveInsertion, resolveTaskPosition, type BoardMove } from "../utils/position.ts";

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

export function applyRealtimeTaskMove(board: BoardEntities, event: Record<string, unknown> & { taskId?: string }): BoardEntities | undefined {
  const { taskId, oldPosition, newPosition } = event;
  const from = event.fromColumnId ?? event.columnId;
  const to = event.toColumnId ?? event.columnId;
  if (!taskId || typeof from !== "string" || typeof to !== "string"
    || typeof oldPosition !== "number" || !Number.isSafeInteger(oldPosition)
    || typeof newPosition !== "number" || !Number.isSafeInteger(newPosition) || newPosition < 0) return;
  const task = board.tasks.entities[taskId];
  const source = board.taskIdsByColumn[from];
  const destination = board.taskIdsByColumn[to];
  if (!task || !source || !destination) return;
  if (task.columnId === to && destination[newPosition] === taskId && task.position === newPosition) return board;
  if (task.columnId !== from || task.position !== oldPosition || !source.includes(taskId)
    || newPosition >= destination.length + (from === to ? 0 : 1)) return;
  return boardOrderReducer(board, applyBoardMove({
    move: { kind: "task", taskId, destinationColumnId: to, position: newPosition },
    position: newPosition,
  }));
}
