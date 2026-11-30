import { useEffect, useState, type FormEvent } from "react";
import { useEventCallback } from "@/hooks/use-event-callback";
import { useSelector } from "react-redux";
import { useAppDispatch } from "@/app/hooks";
import type { RootState } from "@/app/store";
import {
  useCreateKanbanTaskMutation,
  useGetKanbanLabelsQuery,
  useGetKanbanTasksQuery,
} from "../api/kanban-query";
import { queryErrorMessage } from "@/lib/base-api";
import { useNotification } from "@/app/providers/useNotification";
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

export function useKanban(boardId: string, groupId: string) {
  useBoardRealtime(boardId, groupId);
  const tasks = useGetKanbanTasksQuery(boardId);
  const labels = useGetKanbanLabelsQuery(boardId);
  const [saveTask, taskMutation] = useCreateKanbanTaskMutation();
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

  const notify = useNotification();

  const runMutation = async (
    operation: () => Promise<unknown>,
    successMessage: string,
  ) => {
    try {
      await operation();
      notify(successMessage, "success");
      return true;
    } catch (cause) {
      notify(queryErrorMessage(cause), "error");
      return false;
    }
  };

  const createTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!taskColumnId || !taskTitle.trim()) return false;
    const saved = await runMutation(
      () =>
        saveTask({
          boardId,
          columnId: taskColumnId,
          title: taskTitle.trim(),
        }).unwrap(),
      "Đã tạo công việc.",
    );
    if (saved) setTaskTitle("");
    return saved;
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
    busy: taskMutation.isLoading,
    savingTaskMoves: moves.pending.length > 0,
    error:
      moves.error ||
      (tasks.error || labels.error
        ? queryErrorMessage(tasks.error ?? labels.error)
        : ""),
  };
}
