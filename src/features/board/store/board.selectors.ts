import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import type { BoardEntities } from "./board-entities.ts";
import type { Lane } from "./columns.slice.ts";
import type { BoardTask } from "./cards.slice.ts";
import { applyBoardMove, boardOrderReducer } from "./board-order.slice.ts";
import type { BoardMove } from "../utils/position.ts";
import { emptyMoves } from "./board-moves.slice.ts";

export type KanbanLane = Lane & { tasks: BoardTask[]; taskCount: number };

export function selectKanbanMoves(state: RootState, boardId: string) {
  return state.kanbanMoves[boardId] ?? emptyMoves;
}

export const selectProjectedBoard = createSelector(
  [(board: BoardEntities) => board, (_board: BoardEntities, pending: BoardMove[]) => pending],
  (board, pending) => pending.reduce(
    (projected, move) => boardOrderReducer(projected, applyBoardMove({ move })),
    board,
  ),
);

export type BoardFilters = {
  search: string;
  assignee: string;
  label: string;
  deadline: "" | "overdue" | "today" | "upcoming" | "none";
};

export const emptyFilters: BoardFilters = { search: "", assignee: "", label: "", deadline: "" };

const normalizedTaskTitles = new WeakMap<BoardTask, string>();

function normalizeTaskSearch(value: string) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

function taskSearchTitle(task: BoardTask) {
  let title = normalizedTaskTitles.get(task);
  if (title === undefined) {
    title = normalizeTaskSearch(task.title);
    normalizedTaskTitles.set(task, title);
  }
  return title;
}

export function isTaskOverdue(task: Pick<BoardTask, "dueDate" | "isCompleted">, now: number) {
  return !task.isCompleted && task.dueDate !== null && Date.parse(task.dueDate) < now;
}

export const selectColumnOptions = createSelector(
  [(board: BoardEntities) => board.columns],
  ({ ids, entities }) => ids.map((id) => ({ id, name: entities[id].name })),
);

export const selectFilteredColumns = createSelector(
  [(board: BoardEntities) => board, (_board: BoardEntities, filters: BoardFilters) => filters,
    (_board: BoardEntities, _filters: BoardFilters, now: number) => now],
  (board, filters, now): KanbanLane[] => {
    const search = normalizeTaskSearch(filters.search.trim());
    const reference = /^r\s*-?\s*(\d+)$/.exec(search);
    const taskNumber = reference ? Number(reference[1]) : undefined;
    const hasFilters = Boolean(search || filters.assignee || filters.label || filters.deadline);
    const today = filters.deadline === "today" ? new Date(now) : null;
    today?.setHours(0, 0, 0, 0);
    const tomorrow = today ? new Date(today) : null;
    if (tomorrow) tomorrow.setDate(tomorrow.getDate() + 1);

    function matchesFilters(task: BoardTask) {
      if (filters.assignee === "unassigned" ? task.assigneeId !== null
        : filters.assignee && task.assigneeId !== filters.assignee) return false;
      if (filters.label && !task.labels.some(({ id: labelId }) => labelId === filters.label)) return false;
      if (search && !(taskNumber !== undefined && task.taskNumber === taskNumber)
        && !taskSearchTitle(task).includes(search)) return false;
      if (!filters.deadline) return true;
      if (filters.deadline === "none") return !task.dueDate;
      if (!task.dueDate) return false;
      if (filters.deadline === "overdue") return isTaskOverdue(task, now);
      const due = Date.parse(task.dueDate);
      if (today && tomorrow) return due >= today.getTime() && due < tomorrow.getTime();
      return !task.isCompleted && due >= now;
    }

    return board.columns.ids.map((id) => {
      const taskIds = board.taskIdsByColumn[id];
      const tasks: BoardTask[] = [];
      for (const taskId of taskIds) {
        const task = board.tasks.entities[taskId];
        if (!hasFilters || matchesFilters(task)) tasks.push(task);
      }
      return {
        ...board.columns.entities[id],
        taskCount: taskIds.length,
        tasks,
      };
    });
  },
);

export const selectListRows = createSelector(
  [(columns: KanbanLane[]) => columns],
  (columns) => columns.flatMap(({ name, tasks }) => tasks.map((task) => ({ task, columnName: name }))),
);
