import { isTaskOverdue, type BoardEntities, type BoardTask } from "@/features/board/store/kanban-entities";
import type { Member } from "../../projects/types/index";

export type ProjectBoard = {
  id: string;
  name: string;
  data?: BoardEntities;
};

export function summarizeProject(boards: ProjectBoard[], members: Member[], now: number) {
  const workload = new Map(members.map(({ userId, user }) => [
    userId, { id: userId, name: user.fullName, open: 0, completed: 0 },
  ]));
  const columnsByBoard = [];
  const overdue: Array<{ task: BoardTask; dueDate: string; boardName: string; columnName: string }> = [];
  let total = 0;
  let completed = 0;

  for (const board of boards) {
    const data = board.data;
    if (!data) continue;
    const columns = data.columns.ids.map((id) => {
      const column = data.columns.entities[id];
      const ids = data.taskIdsByColumn[id];
      for (const taskId of ids) {
        const task = data.tasks.entities[taskId];
        total += 1;
        if (task.isCompleted) completed += 1;
        if (task.dueDate && isTaskOverdue(task, now)) {
          overdue.push({ task, dueDate: task.dueDate, boardName: board.name, columnName: column.name });
        }

        const assigneeId = task.assigneeId ?? "unassigned";
        const row = workload.get(assigneeId) ?? {
          id: assigneeId,
          name: task.assignee?.fullName ?? (task.assigneeId ? "Thành viên cũ" : "Chưa phân công"),
          open: 0,
          completed: 0,
        };
        row[task.isCompleted ? "completed" : "open"] += 1;
        workload.set(assigneeId, row);
      }
      return { id, name: column.name, count: ids.length };
    });
    columnsByBoard.push({ id: board.id, name: board.name, columns });
  }

  overdue.sort((left, right) => Date.parse(left.dueDate) - Date.parse(right.dueDate));
  const rows = [...workload.values()].sort((left, right) =>
    right.open - left.open || right.completed - left.completed || left.name.localeCompare(right.name, "vi"),
  );

  return { total, completed, columnsByBoard, overdue, workload: rows };
}
