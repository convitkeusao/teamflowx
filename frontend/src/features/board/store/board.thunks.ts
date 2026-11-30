import type { AppDispatch, RootState } from "@/app/store";
import { queryErrorMessage } from "@/lib/base-api";
import { kanbanQuery } from "../api/kanban-query";
import { emptyBoard, type BoardEntities } from "./board-entities.ts";
import { applyBoardMove, boardOrderReducer } from "./board-order.slice.ts";
import { resolveTaskPosition, type Insertion, type TaskMove } from "../utils/position.ts";
import { moveActions, type MoveHistoryEntry, type Playback } from "./board-moves.slice.ts";
import { selectKanbanMoves } from "./board.selectors.ts";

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
    dispatch(moveActions.added({ boardId, move }));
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
        dispatch(moveActions.finished({
          boardId,
          playback: currentPlayback,
          entry: currentPlayback ? undefined : historyEntry(confirmed, current, saved.position ?? position),
        }));
      } catch (cause) {
        dispatch(
          moveActions.finished({ boardId, error: queryErrorMessage(cause) }),
        );
      }
    }
    dispatch(
      kanbanQuery.util.invalidateTags([{ type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"]),
    );
  };
}
