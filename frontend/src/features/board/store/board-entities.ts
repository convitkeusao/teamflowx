import type { TaskPage } from "../types/kanban-api.types";
import { columnsAdapter, type Lane } from "./columns.slice.ts";
import { tasksAdapter, type BoardTask } from "./cards.slice.ts";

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
