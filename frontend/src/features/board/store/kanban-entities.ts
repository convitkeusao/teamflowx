import { createAction, createEntityAdapter, createReducer, createSelector } from "@reduxjs/toolkit";
import type { BoardColumn, TaskPage } from "../types/kanban-api.types";
import type { ColumnDivider, Task } from "../types/index";

export type BoardTask = Omit<Task, "column">;
type Lane = Omit<BoardColumn, "tasks" | "dividers"> & { dividers: ColumnDivider[] };
export type KanbanLane = Lane & { tasks: BoardTask[]; taskCount: number };

const columnsAdapter = createEntityAdapter<Lane>({
  sortComparer: (left, right) => left.position - right.position,
});
const tasksAdapter = createEntityAdapter<BoardTask>();

export function normalizeBoard(page: TaskPage) {
  const columns: Lane[] = [];
  const tasks: BoardTask[] = [];
  const loadedTaskIds = new Set<string>();
  const taskIdsByColumn: Record<string, string[]> = {};
  for (const { tasks: entries, dividers, ...column } of page.items) {
    columns.push({ ...column, dividers: dividers ?? [] });
    taskIdsByColumn[column.id] = [...entries]
      .sort((left, right) => left.position - right.position)
      .filter(({ id }) => {
        if (loadedTaskIds.has(id)) return false;
        loadedTaskIds.add(id);
        return true;
      })
      .map(({ column: _column, ...task }) => {
        tasks.push(task);
        return task.id;
      });
  }
  return {
    columns: columnsAdapter.setAll(columnsAdapter.getInitialState(), columns),
    tasks: tasksAdapter.setAll(tasksAdapter.getInitialState(), tasks),
    taskIdsByColumn,
  };
}

export type BoardEntities = ReturnType<typeof normalizeBoard>;
export const emptyBoard = normalizeBoard({ items: [], meta: { page: 1, limit: 100, total: 0, totalPages: 0 } });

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

function normalizeTaskSearch(value: string) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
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
        && !normalizeTaskSearch(task.title).includes(search)) return false;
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
      const tasks = taskIds.map((taskId) => board.tasks.entities[taskId]);
      return {
        ...board.columns.entities[id],
        taskCount: taskIds.length,
        tasks: hasFilters ? tasks.filter(matchesFilters) : tasks,
      };
    });
  },
);

export const selectListRows = createSelector(
  [(columns: KanbanLane[]) => columns],
  (columns) => columns.flatMap(({ name, tasks }) => tasks.map((task) => ({ task, columnName: name }))),
);
