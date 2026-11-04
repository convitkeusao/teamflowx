import { useDraggable } from "@dnd-kit/core";
import { X } from "lucide-react";
import type { ColumnDivider } from "../types/index";

export default function DraggableDivider({ divider, disabled, onDelete }: {
  divider: ColumnDivider;
  disabled: boolean;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: divider.id,
    data: { kind: "divider", columnId: divider.columnId, afterTaskId: divider.afterTaskId, name: "đường ngăn cách" },
    disabled,
  });

  return (
    <div ref={setNodeRef} className={`group/divider relative col-span-full flex min-h-6 min-w-0 items-center ${isDragging ? "opacity-30" : ""}`}>
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Di chuyển đường ngăn cách"
        disabled={disabled}
        className="flex min-h-6 min-w-0 flex-1 cursor-grab touch-none items-center rounded-sm focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing disabled:cursor-default"
      >
        <span className="h-0.5 w-full bg-border group-hover/divider:bg-ring/60" />
      </button>
      <button
        type="button"
        aria-label="Xóa đường ngăn cách"
        title="Xóa đường ngăn cách"
        disabled={disabled || isDragging}
        onClick={onDelete}
        className="absolute right-0 grid size-5 place-items-center rounded-sm bg-card text-destructive opacity-0 group-hover/divider:opacity-100 group-focus-within/divider:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
