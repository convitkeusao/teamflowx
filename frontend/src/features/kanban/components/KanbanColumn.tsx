import { useDndContext, useDraggable } from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, ChevronRight, Circle, CircleAlert, CircleCheck, CircleDashed, CircleDot, GitPullRequest, Minus, MoreVertical, Pencil, Trash2, X } from "lucide-react";
import { Fragment, memo, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/shared/components/ui/button";
import { useConfirmation } from "@/shared/components/ui/confirmation-dialog";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { queryErrorMessage } from "@/shared/api/base-api";
import { useNotification } from "@/shared/notifications/useNotification";
import { useCreateColumnDividerMutation, useDeleteColumnDividerMutation, useDeleteKanbanColumnMutation, useUpdateKanbanColumnMutation } from "../api/kanban-query";
import type { BoardTask, KanbanLane } from "../state/kanban-entities";
import { getColumnStatus, type ColumnStatus } from "../state/column-status";
import type { ColumnDivider } from "../types";
import KanbanTaskCard from "./KanbanTaskCard";

const columnStatusStyles = {
  backlog: { Icon: CircleDashed, icon: "text-status-backlog", title: "text-status-backlog-foreground", surface: "bg-status-backlog-muted" },
  todo: { Icon: Circle, icon: "text-status-todo", title: "text-status-todo-foreground", surface: "bg-status-todo-muted" },
  progress: { Icon: CircleDot, icon: "text-status-progress", title: "text-status-progress-foreground", surface: "bg-status-progress-muted" },
  review: { Icon: GitPullRequest, icon: "text-status-review", title: "text-status-review-foreground", surface: "bg-status-review-muted" },
  done: { Icon: CircleCheck, icon: "text-status-done", title: "text-status-done-foreground", surface: "bg-status-done-muted" },
  warning: { Icon: CircleAlert, icon: "text-status-warning", title: "text-status-warning-foreground", surface: "bg-status-warning-muted" },
  overdue: { Icon: CircleAlert, icon: "text-status-overdue", title: "text-status-overdue-foreground", surface: "bg-status-overdue-muted" },
} satisfies Record<ColumnStatus, {
  Icon: typeof CircleDashed;
  icon: string;
  title: string;
  surface: string;
}>;

const columnSurface =
  "flex w-[min(18rem,86vw)] shrink-0 flex-col gap-2 border bg-card p-3 shadow-xs";
const taskList =
  "grid min-w-0 grid-cols-1 items-start gap-2";
const menuSurface = "z-50 min-w-40 rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md";
const menuItem = "flex cursor-default items-center gap-2 rounded px-2 py-1.5 outline-none data-[highlighted]:bg-accent";

const statusOptions = [
  { value: "backlog", label: "Tồn đọng" },
  { value: "todo", label: "Cần làm" },
  { value: "progress", label: "Đang làm" },
  { value: "review", label: "Chờ duyệt" },
  { value: "done", label: "Hoàn thành" },
  { value: "warning", label: "Bị chặn" },
  { value: "overdue", label: "Quá hạn" },
] as const;

function ColumnHeading({ column, status }: { column: KanbanLane; status: ColumnStatus }) {
  const { title, surface } = columnStatusStyles[status];
  return (
    <>
      <span className={`min-w-0 flex-1 break-words font-semibold ${title}`}>
        {column.name}
      </span>
      {column.tasks.length > 0 && (
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${surface} ${title}`}>
          {column.tasks.length}
        </span>
      )}
    </>
  );
}

function DraggableDivider({ divider, disabled, onDelete }: {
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

const SortableTask = memo(function SortableTask({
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

export default function KanbanColumn({
  boardId,
  column,
  now,
  canEdit,
  disabled,
  canReorder,
  showReorderHandle,
  children,
  onOpenTask,
}: {
  boardId: string;
  column: KanbanLane;
  now: number;
  canEdit: boolean;
  disabled: boolean;
  canReorder: boolean;
  showReorderHandle: boolean;
  children: ReactNode;
  onOpenTask: (id: string) => void;
}) {
  const { active, over } = useDndContext();
  const confirm = useConfirmation();
  const notify = useNotification();
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const selectedAction = useRef<"rename" | "delete" | null>(null);
  const renameInput = useRef<HTMLInputElement>(null);
  const renameInputId = useId();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [deleteColumn, columnDeletion] = useDeleteKanbanColumnMutation();
  const [updateColumn, columnUpdate] = useUpdateKanbanColumnMutation();
  const [createDivider, dividerCreation] = useCreateColumnDividerMutation();
  const [deleteDivider, dividerDeletion] = useDeleteColumnDividerMutation();
  const dividerBusy = disabled || Boolean(active) || dividerCreation.isLoading || dividerDeletion.isLoading;
  const dividerError = dividerDeletion.error ?? dividerCreation.error;
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
    data: { kind: "column", columnId: column.id, name: column.name },
    disabled: { draggable: !canReorder || columnDeletion.isLoading, droppable: false },
  });
  const { tasks, dividers } = column;
  const taskIds = useMemo(() => tasks.map(({ id }) => id), [tasks]);
  const { dividersByTask, trailingDividers } = useMemo(() => {
    const visibleIds = new Set(taskIds);
    const dividersByTask = new Map<string | null, ColumnDivider[]>();
    const trailingDividers: ColumnDivider[] = [];
    for (const divider of dividers) {
      if (divider.afterTaskId !== null && !visibleIds.has(divider.afterTaskId)) {
        trailingDividers.push(divider);
      } else {
        const entries = dividersByTask.get(divider.afterTaskId) ?? [];
        entries.push(divider);
        dividersByTask.set(divider.afterTaskId, entries);
      }
    }
    return { dividersByTask, trailingDividers };
  }, [dividers, taskIds]);

  async function confirmDeleteColumn() {
    if (active || columnDeletion.isLoading) return;
    if (column.taskCount > 0) {
      notify("Hãy chuyển các công việc sang cột khác trước khi xóa cột này.", "error");
      return;
    }

    const confirmed = await confirm({
      title: `Xóa cột “${column.name}”?`,
      description: "Cột trống này sẽ bị xóa khỏi bảng Kanban.",
      actionLabel: "Xóa cột",
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await deleteColumn({ boardId, columnId: column.id }).unwrap();
      notify("Đã xóa cột.", "success");
    } catch (cause) {
      notify(queryErrorMessage(cause), "error");
    }
  }

  function renderDivider(divider: ColumnDivider) {
    if (!canEdit) return <hr key={divider.id} className="col-span-full my-1 w-full border-0 border-t-2 border-border" />;

    return (
      <DraggableDivider
        key={divider.id}
        divider={divider}
        disabled={dividerBusy && active?.id !== divider.id}
        onDelete={() => {
          dividerCreation.reset();
          void deleteDivider({ boardId, columnId: column.id, dividerId: divider.id });
        }}
      />
    );
  }
  const activeDrop = !isDragging && over?.data.current?.columnId === column.id;
  const status = getColumnStatus(column.name, column.status);
  const { Icon: StatusIcon, icon: statusColor, surface: statusSurface } = columnStatusStyles[status];
  const statusLabel = statusOptions.find(({ value }) => value === status)?.label;

  function changeStatus(value: string) {
    const status = statusOptions.find((option) => option.value === value)?.value ?? null;
    if (status === (column.status ?? null)) return;
    void updateColumn({ boardId, columnId: column.id, changes: { status } }).unwrap().catch((cause) => {
      notify(queryErrorMessage(cause), "error");
    });
  }

  async function renameColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = nameDraft?.trim();
    if (!name || name === column.name || columnUpdate.isLoading) return;
    const result = await updateColumn({ boardId, columnId: column.id, changes: { name } });
    if (result.data) setNameDraft(null);
  }

  return (
    <section
      ref={setNodeRef}
      aria-label={column.name}
      data-kanban-column={column.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${columnSurface} relative motion-reduce:transition-none! ${activeDrop ? "border-primary/60 ring-2 ring-primary/20" : "border-border"} ${isDragging ? "z-10 cursor-grabbing ring-2 ring-primary/40 shadow-lg" : ""}`}
    >
      <div className="flex min-w-0 shrink-0 items-center gap-1 border-b border-border pb-2">
        <span className={`grid size-6 shrink-0 place-items-center rounded-full ${statusSurface} ${statusColor}`} title={statusLabel}>
          <StatusIcon className="size-3.5" aria-hidden="true" />
        </span>
        <h2 aria-label={column.name} className="min-w-0 flex-1">
          {showReorderHandle ? (
            <button
              ref={setActivatorNodeRef}
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Đổi vị trí cột ${column.name}`}
              className="flex min-h-9 w-full min-w-0 touch-none cursor-grab items-center gap-2 rounded-md px-1 text-left text-sm select-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing active:bg-accent aria-disabled:cursor-default"
            >
              <ColumnHeading column={column} status={status} />
            </button>
          ) : (
            <span className="flex min-h-9 items-center gap-2 px-1 text-sm"><ColumnHeading column={column} status={status} /></span>
          )}
        </h2>
        {canEdit && (
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger asChild>
              <Button
                ref={menuTrigger}
                type="button"
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={`Tùy chọn cột ${column.name}`}
                title="Tùy chọn cột"
                disabled={disabled || Boolean(active) || columnUpdate.isLoading || columnDeletion.isLoading}
              >
                <MoreVertical aria-hidden="true" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className={menuSurface}
                onCloseAutoFocus={(event) => {
                  const action = selectedAction.current;
                  if (!action) return;
                  selectedAction.current = null;
                  event.preventDefault();
                  menuTrigger.current?.focus();
                  if (action === "rename") {
                    columnUpdate.reset();
                    setNameDraft(column.name);
                  } else {
                    void confirmDeleteColumn();
                  }
                }}
              >
                <DropdownMenu.Item className={menuItem} onSelect={() => { selectedAction.current = "rename"; }}>
                  <Pencil className="size-4" aria-hidden="true" /> Đổi tên cột
                </DropdownMenu.Item>
                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger className={`${menuItem} data-[state=open]:bg-accent`}>
                    Đổi trạng thái <ChevronRight className="ml-auto size-4" aria-hidden="true" />
                  </DropdownMenu.SubTrigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.SubContent sideOffset={4} className={menuSurface}>
                      <DropdownMenu.RadioGroup value={column.status ?? "auto"} onValueChange={changeStatus}>
                        <DropdownMenu.RadioItem value="auto" className={menuItem}>
                          <span className="w-4"><DropdownMenu.ItemIndicator><Check className="size-4" /></DropdownMenu.ItemIndicator></span>
                          Theo tên cột
                        </DropdownMenu.RadioItem>
                        {statusOptions.map(({ value, label }) => {
                          const { Icon, icon } = columnStatusStyles[value];
                          return (
                            <DropdownMenu.RadioItem key={value} value={value} className={menuItem}>
                              <span className="w-4"><DropdownMenu.ItemIndicator><Check className="size-4" /></DropdownMenu.ItemIndicator></span>
                              <Icon className={`size-4 ${icon}`} aria-hidden="true" /> {label}
                            </DropdownMenu.RadioItem>
                          );
                        })}
                      </DropdownMenu.RadioGroup>
                    </DropdownMenu.SubContent>
                  </DropdownMenu.Portal>
                </DropdownMenu.Sub>
                <DropdownMenu.Item className={menuItem} disabled={dividerBusy} onSelect={() => {
                  dividerDeletion.reset();
                  void createDivider({ boardId, columnId: column.id, afterTaskId: taskIds.at(-1) ?? null });
                }}>
                  <Minus className="size-4" aria-hidden="true" /> Thêm ngăn cách
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
                <DropdownMenu.Item className={`${menuItem} text-destructive`} onSelect={() => { selectedAction.current = "delete"; }}>
                  <Trash2 className="size-4" aria-hidden="true" /> Xóa cột
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
      {canEdit && nameDraft !== null && (
        <Dialog open onOpenChange={(open) => { if (!open && !columnUpdate.isLoading) setNameDraft(null); }}>
          <DialogContent
            aria-describedby={undefined}
            showCloseButton={false}
            portalContainer={menuTrigger.current?.closest("main")}
            onOpenAutoFocus={(event) => { event.preventDefault(); renameInput.current?.focus(); renameInput.current?.select(); }}
            onCloseAutoFocus={(event) => { event.preventDefault(); menuTrigger.current?.focus(); }}
          >
            <DialogTitle>Đổi tên cột</DialogTitle>
            <form className="grid gap-3" onSubmit={renameColumn}>
              <label htmlFor={renameInputId} className="font-medium">Tên cột</label>
              <Input id={renameInputId} ref={renameInput} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} maxLength={100} required readOnly={columnUpdate.isLoading} />
              {columnUpdate.error && <p role="alert" className="text-destructive">{queryErrorMessage(columnUpdate.error)}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={columnUpdate.isLoading} onClick={() => setNameDraft(null)}>Hủy</Button>
                <Button type="submit" disabled={columnUpdate.isLoading || !nameDraft.trim() || nameDraft.trim() === column.name}>
                  {columnUpdate.isLoading ? "Đang lưu…" : "Lưu tên"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
      {tasks.length > 0 || dividers.length > 0 ? (
        <SortableContext
          items={taskIds}
          strategy={rectSortingStrategy}
        >
          <div className={taskList}>
            {dividersByTask.get(null)?.map(renderDivider)}
            {tasks.map((task) => (
              <Fragment key={task.id}>
                <SortableTask task={task} disabled={disabled} now={task.dueDate && !task.isCompleted ? now : 0} onOpenTask={onOpenTask} />
                {dividersByTask.get(task.id)?.map(renderDivider)}
              </Fragment>
            ))}
            {trailingDividers.map(renderDivider)}
          </div>
        </SortableContext>
      ) : (
        <p className="grid min-h-16 place-items-center border border-dashed border-border px-2 text-center text-xs text-muted-foreground">
          {column.taskCount > 0 ? "Không có công việc phù hợp" : "Chưa có công việc"}
        </p>
      )}
      {children}
      {dividerError && <p role="alert" className="text-xs text-destructive">{queryErrorMessage(dividerError)}</p>}
    </section>
  );
}
