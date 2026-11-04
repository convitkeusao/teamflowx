import type { BoardPositions } from "./position.ts";

type DropTargetBoard = BoardPositions & { tasks: { entities: Record<string, unknown> } };

export function taskDropInsertion(
  board: DropTargetBoard,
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
