import { useEffect, useState, type FormEvent } from "react";
import { useEventCallback } from "@/hooks/use-event-callback";
import { useSelector } from "react-redux";
import { useAppDispatch } from "@/app/hooks";
import type { RootState } from "@/app/store";
import {
  cacheCreatedTask,
  kanbanQuery,
  useGetKanbanLabelsQuery,
  useGetKanbanTasksQuery,
} from "../api/kanban-query";
import { queryErrorMessage } from "@/lib/base-api";
import { taskDraftActions, type NewTaskDraft } from "../store/task-drafts.slice";
import { useBoardRealtime } from "./use-board-realtime";
import {
  queueTaskMove,
  replayTaskMove,
  selectKanbanMoves,
} from "../store/kanban-moves";
import {
  emptyBoard,
  emptyFilters,
  selectColumnOptions,
  selectFilteredColumns,
  selectProjectedBoard,
  taskDropInsertion,
  type BoardFilters,
} from "../store/kanban-entities";

const noDrafts: NewTaskDraft[] = [];
const taskSavesByBoard = new Map<string, Promise<void>>();

export function useKanban(boardId: string, groupId: string) {
  useBoardRealtime(boardId, groupId);
  const tasks = useGetKanbanTasksQuery(boardId);
  const labels = useGetKanbanLabelsQuery(boardId);
  const dispatch = useAppDispatch();
  const moves = useSelector((state: RootState) =>
    selectKanbanMoves(state, boardId),
  );
  const [filters, setFilters] = useState<BoardFilters>(emptyFilters);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);
  const projected = selectProjectedBoard(tasks.currentData ?? emptyBoard, moves.pending);
  const boardColumns = selectFilteredColumns(projected, filters, filters.deadline ? now : 0);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskColumnId, setTaskColumnId] = useState("");

  const drafts = useSelector((state: RootState) => state.kanbanTaskDrafts[boardId] ?? noDrafts);

  function saveDraft(draft: NewTaskDraft) {
    return dispatch((send, getState) => {
      const current = getState().kanbanTaskDrafts[boardId]?.find(({ id }) => id === draft.id);
      if (current && !current.error) return;
      send(taskDraftActions.started({ boardId, draft }));
      const previous = taskSavesByBoard.get(boardId) ?? Promise.resolve();
      const save = previous.then(async () => {
        try {
          const task = await send(kanbanQuery.endpoints.createKanbanTask.initiate({
            boardId, clientRequestId: draft.id, columnId: draft.columnId, title: draft.title,
          }, { track: false })).unwrap();
          const cached = await send(cacheCreatedTask(boardId, task));
          send(kanbanQuery.util.invalidateTags([
            { type: "ProjectActivity", id: groupId },
            ...(cached ? [] : [{ type: "KanbanTasks" as const, id: boardId }]),
          ]));
          send(taskDraftActions.removed({ boardId, id: draft.id }));
        } catch (error) {
          send(taskDraftActions.failed({ boardId, id: draft.id, error: queryErrorMessage(error) }));
        }
      }).finally(() => {
        if (taskSavesByBoard.get(boardId) === save) taskSavesByBoard.delete(boardId);
      });
      taskSavesByBoard.set(boardId, save);
      return save;
    });
  }

  const createTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!taskColumnId || !title) return false;
    void saveDraft({ id: crypto.randomUUID(), columnId: taskColumnId, title });
    return true;
  };

  const moveTask = useEventCallback((
    taskId: string,
    destinationColumnId: string,
    targetTaskId?: string,
    edge?: "before" | "after",
  ) => {
    const insertion = taskDropInsertion(projected, taskId, destinationColumnId, targetTaskId, edge);
    if (insertion) return dispatch(queueTaskMove(boardId, taskId, destinationColumnId, insertion));
  });

  return {
    boardLabels: labels.currentData ?? [],
    boardColumns,
    columnOptions: selectColumnOptions(projected),
    filters,
    now,
    changeFilters: (next: BoardFilters) => {
      if (next.deadline !== filters.deadline) setNow(Date.now());
      setFilters(next);
    },
    createTask,
    moveTask,
    canUndo: moves.history.length > 0,
    canRedo: moves.redo.length > 0,
    undoMove: () => dispatch(replayTaskMove(boardId, "undo")),
    redoMove: () => dispatch(replayTaskMove(boardId, "redo")),
    taskColumnId,
    taskTitle,
    setTaskColumnId,
    setTaskTitle,
    loading: tasks.isFetching && tasks.currentData === undefined,
    labelsLoading: labels.isFetching && labels.currentData === undefined,
    unavailable: tasks.isError && tasks.currentData === undefined,
    retryTasks: () => void tasks.refetch(),
    drafts,
    busy: drafts.some((draft) => !draft.error),
    saveDraft,
    discardDraft: (id: string) => dispatch(taskDraftActions.removed({ boardId, id })),
    savingTaskMoves: moves.pending.length > 0,
    error:
      moves.error ||
      (tasks.error || labels.error
        ? queryErrorMessage(tasks.error ?? labels.error)
        : ""),
  };
}
