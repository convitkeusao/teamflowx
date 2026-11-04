import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { memo } from "react";
import type { BoardTask } from "../store/kanban-entities";
import KanbanTaskCard from "./KanbanTaskCard";

export default memo(function SortableTask({
  task,
  disabled,
  now,
  onOpenTask,
}: {
  task: BoardTask;
  disabled: boolean;
  now: number;
  onOpenTask: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    isDragging,
    isOver,
    transform,
    transition,
  } = useSortable({
    id: task.id,
    data: { kind: "task", columnId: task.columnId, name: task.title },
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      data-kanban-task-drop={task.id}
      style={{
        transform: isDragging ? undefined : CSS.Transform.toString(transform),
        transition,
      }}
      {...(disabled ? {} : {
        ...attributes,
        ...listeners,
        role: "group",
        "aria-label": `Di chuyển ${task.title}`,
      })}
      className={`min-w-0 touch-pan-y rounded-sm select-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring motion-reduce:transition-none! ${disabled ? "" : "cursor-grab active:cursor-grabbing active:ring-1 active:ring-ring/40"} ${isDragging ? "opacity-30" : isOver ? "ring-2 ring-primary/65" : ""}`}
    >
      <KanbanTaskCard task={task} now={now} onOpen={onOpenTask} />
    </div>
  );
});
