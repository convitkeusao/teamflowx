import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AppDispatch, RootState } from "@/app/store";
import { queryErrorMessage } from "@/shared/api/base-api";
import {
  applyBoardMove,
  boardOrderReducer,
  emptyBoard,
  resolveTaskPosition,
  type BoardEntities,
  type TaskMove,
  type Insertion,
} from "./kanban-entities";
import { kanbanQuery } from "../api/kanban-query";

type MoveHistoryEntry = { forward: TaskMove; backward: TaskMove };
type Playback = { kind: "undo" | "redo"; entry: MoveHistoryEntry };
type BoardMoves = { pending: TaskMove[]; error: string; history: MoveHistoryEntry[]; redo: MoveHistoryEntry[] };
const emptyMoves: BoardMoves = { pending: [], error: "", history: [], redo: [] };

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

export function selectKanbanMoves(state: RootState, boardId: string) {
  return state.kanbanMoves[boardId] ?? emptyMoves;
}

export function queueTaskMove(boardId: string, taskId: string, destinationColumnId: string, insertion: Insertion) {
  return queueBoardMove(boardId, { kind: "task", taskId, destinationColumnId, ...insertion });
}

export function replayTaskMove(boardId: string, kind: Playback["kind"]) {
  return (dispatch: AppDispatch, getState: () => RootState) => {
    const board = selectKanbanMoves(getState(), boardId);
    const entry = (kind === "undo" ? board.history : board.redo).at(-1);
    if (!entry || board.pending.length) return;
    const move = kind === "undo" ? entry.backward : entry.forward;
    const data = kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState()).data;
    if (!data?.tasks.entities[move.taskId] || !data.columns.entities[move.destinationColumnId]) return;
    return dispatch(queueBoardMove(boardId, move, { kind, entry }));
  };
}

function historyEntry(board: BoardEntities, move: TaskMove, position: number): MoveHistoryEntry | undefined {
  const task = board.tasks.entities[move.taskId];
  if (!task) return;
  const source = board.taskIdsByColumn[task.columnId];
  const previous = source.indexOf(task.id);
  const destination = board.taskIdsByColumn[move.destinationColumnId].filter((id) => id !== task.id);
  return {
    forward: { ...move, position, beforeId: destination[position], afterId: destination[position - 1] },
    backward: {
      kind: "task", taskId: task.id, destinationColumnId: task.columnId,
      position: previous, beforeId: source[previous + 1], afterId: source[previous - 1],
    },
  };
}

function queueBoardMove(boardId: string, move: TaskMove, playback?: Playback) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const running = selectKanbanMoves(getState(), boardId).pending.length > 0;
    dispatch(moves.actions.added({ boardId, move }));
    if (running) return;

    const selectTasks = kanbanQuery.endpoints.getKanbanTasks.select(boardId);
    for (
      let next: TaskMove | undefined = move;
      next;
      [next] = selectKanbanMoves(getState(), boardId).pending
    ) {
      const current = next;
      const currentPlayback = playback;
      playback = undefined;
      const confirmed = selectTasks(getState()).data ?? emptyBoard;
      try {
        const position = resolveTaskPosition(confirmed, current);
        const saved = await dispatch(
          kanbanQuery.endpoints.moveKanbanTask.initiate(
            {
              taskId: current.taskId,
              destinationColumnId: current.destinationColumnId,
              position,
            },
            { track: false },
          ),
        ).unwrap();
        dispatch(
          kanbanQuery.util.updateQueryData(
            "getKanbanTasks",
            boardId,
            (draft) => boardOrderReducer(draft, applyBoardMove({ move: current, position: saved.position ?? position })),
          ),
        );
        dispatch(moves.actions.finished({
          boardId,
          playback: currentPlayback,
          entry: currentPlayback ? undefined : historyEntry(confirmed, current, saved.position ?? position),
        }));
      } catch (cause) {
        dispatch(
          moves.actions.finished({ boardId, error: queryErrorMessage(cause) }),
        );
      }
    }
    dispatch(
      kanbanQuery.util.invalidateTags([{ type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"]),
    );
  };
}
