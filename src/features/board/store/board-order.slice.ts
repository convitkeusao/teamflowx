import { createAction, createReducer } from "@reduxjs/toolkit";
import { emptyBoard } from "./board-entities.ts";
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
