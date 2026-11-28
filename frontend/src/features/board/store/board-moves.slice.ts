import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { TaskMove } from "./board-order.slice.ts";

export type MoveHistoryEntry = { forward: TaskMove; backward: TaskMove };
export type Playback = { kind: "undo" | "redo"; entry: MoveHistoryEntry };
type BoardMoves = { pending: TaskMove[]; error: string; history: MoveHistoryEntry[]; redo: MoveHistoryEntry[] };
export const emptyMoves: BoardMoves = { pending: [], error: "", history: [], redo: [] };

const moves = createSlice({
  name: "kanbanMoves",
  initialState: {} as Record<string, BoardMoves>,
  reducers: {
    added(
      state,
      { payload }: PayloadAction<{ boardId: string; move: TaskMove }>,
    ) {
      const board = (state[payload.boardId] ??= { pending: [], error: "", history: [], redo: [] });
      if (!board.pending.length) board.error = "";
      board.pending.push(payload.move);
    },
    finished(
      state,
      { payload }: PayloadAction<{ boardId: string; error?: string; entry?: MoveHistoryEntry; playback?: Playback }>,
    ) {
      const board = state[payload.boardId];
      if (!board) return;
      board.pending.shift();
      if (payload.error) board.error = payload.error;
      if (payload.playback?.kind === "undo") {
        board.history.pop();
        board.redo.push(payload.playback.entry);
      } else if (payload.playback?.kind === "redo") {
        board.redo.pop();
        board.history.push(payload.playback.entry);
      } else if (payload.entry) {
        board.history.push(payload.entry);
        if (board.history.length > 50) board.history.shift();
        board.redo = [];
      }
      if (!board.pending.length && !board.error && !board.history.length && !board.redo.length) delete state[payload.boardId];
    },
  },
});

export const kanbanMovesReducer = moves.reducer;


export const moveActions = moves.actions;
