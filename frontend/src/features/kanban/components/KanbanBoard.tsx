import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
  type Announcements,
  type DropAnimation,
} from "@dnd-kit/core";
import { arrayMove, horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { NotificationBox } from "@/shared/components/ui/notification-box";
import { useNotification } from "@/shared/notifications/useNotification";
import ActivityGridBackground from "@/shared/components/ui/activity-grid-background";
import { Archive, Check, Columns3, List, LoaderCircle, Lock, LockOpen, MoreHorizontal, Plus, Redo2, Undo2, X } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useKanban } from "../hooks/useKanban";
import type { BoardTask } from "../state/kanban-entities";
import { useKanbanView } from "../state/kanban-view";
import { useGetGroupMembersQuery } from "@/features/groups/api/groups-query";
import { useSetBoardColumnsLockedMutation } from "@/features/boards/api/boards-query";
import { queryErrorMessage } from "@/shared/api/base-api";
import { useCreateKanbanColumnMutation, useMoveColumnDividerMutation, useReorderKanbanColumnsMutation, useSetTaskArchivedMutation } from "../api/kanban-query";
import KanbanColumn from "./KanbanColumn";
import KanbanTaskCard from "./KanbanTaskCard";
import TaskDetailsDialog from "./TaskDetailsDialog";
import KanbanFilters from "./KanbanFilters";
import KanbanList from "./KanbanList";
import ArchivedTasks from "./ArchivedTasks";
import ArchiveLane from "./ArchiveLane";

const boardMenuItem = "flex cursor-default items-center gap-2 px-2 py-1.5 outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent";

const detectCollisions: CollisionDetection = (args) => {
  if (args.active.data.current?.kind === "column") {
    const columns = args.droppableContainers.filter(({ data }) => data.current?.kind === "column");
    return args.pointerCoordinates
      ? pointerWithin({ ...args, droppableContainers: columns })
      : closestCenter({ ...args, droppableContainers: columns });
  }
  const candidates = args.active.data.current?.kind === "task"
    ? args.droppableContainers
    : args.droppableContainers.filter(({ data }) => data.current?.kind !== "archive");
  const collisions = args.pointerCoordinates
    ? pointerWithin({ ...args, droppableContainers: candidates })
    : rectIntersection({
        ...args,
        droppableContainers: candidates.filter(
          ({ id }) => id !== args.active.id,
        ),
      });
  const tasks = collisions.filter(
    ({ data }) => data?.droppableContainer.data.current?.kind === "task",
  );
  return tasks.length ? tasks : collisions;
};

const kanbanKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const { active, collisionRect, droppableContainers, droppableRects, over } = args.context;
  if (active?.data.current?.kind === "divider") {
    if (!collisionRect || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) return;
    event.preventDefault();
    const columnId = over?.data.current?.columnId ?? active.data.current.columnId;
    const horizontal = event.code === "ArrowLeft" || event.code === "ArrowRight";
    const candidates = droppableContainers.getEnabled().filter(({ id, data }) => {
      const rect = droppableRects.get(id);
      if (!rect) return false;
      if (horizontal) {
        return data.current?.kind === "column" && data.current.columnId !== columnId
          && (event.code === "ArrowLeft" ? rect.left < collisionRect.left : rect.left > collisionRect.left);
      }
      const center = rect.top + rect.height / 2;
      const currentCenter = collisionRect.top + collisionRect.height / 2;
      return id !== over?.id && data.current?.kind === "task" && data.current.columnId === columnId
        && (event.code === "ArrowUp" ? center < currentCenter : center > currentCenter);
    });
    const [next] = closestCenter({ active, collisionRect, droppableRects, droppableContainers: candidates, pointerCoordinates: null });
    const rect = next ? droppableRects.get(next.id) : undefined;
    if (!rect) return;
    return {
      x: rect.left + (rect.width - collisionRect.width) / 2,
      y: horizontal ? rect.bottom - collisionRect.height : rect.top + (rect.height - collisionRect.height) / 2,
    };
  }
  if (active?.data.current?.kind !== "column") return sortableKeyboardCoordinates(event, args);
  if (!collisionRect || (event.code !== "ArrowLeft" && event.code !== "ArrowRight")) return;

  event.preventDefault();
  const items: string[] = active.data.current.sortable.items;
  const index = items.indexOf(String(over?.id ?? active.id));
  const target = droppableRects.get(items[index + (event.code === "ArrowRight" ? 1 : -1)]);
  if (!target) return;
  return {
    x: target.left + (target.width - collisionRect.width) / 2,
    y: target.top + (target.height - collisionRect.height) / 2,
  };
};

const taskDropAnimation: DropAnimation = {
  duration: 180,
  easing: "ease-out",
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0" } } }),
};

const dragAnnouncements: Announcements = {
  onDragStart: ({ active }) => `Đang kéo ${active.data.current?.name ?? "mục đã chọn"}.`,
  onDragOver: ({ active, over }) => over && active.id !== over.id
    ? `Vị trí thả cạnh ${over.data.current?.name ?? "mục đã chọn"}.`
    : undefined,
  onDragEnd: ({ active, over }) => over && active.id !== over.id
    ? `Đã thả ${active.data.current?.name ?? "mục đã chọn"}.`
    : "Giữ nguyên vị trí ban đầu.",
  onDragCancel: () => "Đã hủy thao tác kéo. Giữ nguyên vị trí ban đầu.",
};

const dragAccessibility = {
  announcements: dragAnnouncements,
  screenReaderInstructions: {
    draggable: "Nhấn phím cách để bắt đầu kéo. Dùng các phím mũi tên để chọn vị trí, nhấn phím cách để thả hoặc Escape để hủy.",
  },
};

function pointerDropY({ active, activatorEvent }: DragEndEvent) {
  const { initial, translated } = active.rect.current;
  if (!initial || !translated || activatorEvent instanceof KeyboardEvent) return undefined;
  const pointer = activatorEvent instanceof MouseEvent
    ? activatorEvent.clientY
    : activatorEvent instanceof TouchEvent ? activatorEvent.changedTouches[0]?.clientY : undefined;
  return pointer === undefined
    ? translated.top + translated.height / 2
    : pointer + translated.top - initial.top;
}

function nextVisibleTask(board: HTMLElement | null, columnId: string, dropY: number, draggedId?: string) {
  const column = board?.querySelector(`[data-kanban-column="${CSS.escape(columnId)}"]`);
  if (!column) return undefined;
  const cards = column.querySelectorAll<HTMLElement>("[data-kanban-task-drop]");
  for (const card of cards) {
    const id = card.dataset.kanbanTaskDrop;
    if (id !== draggedId && dropY < card.getBoundingClientRect().top) return id;
  }
}

export default function KanbanBoard({
  boardId,
  groupId,
  name,
  canEdit,
  canDelete = false,
  requireTaskReview,
  columnsLocked,
}: {
  boardId: string;
  groupId: string;
  name: string;
  canEdit: boolean;
  canDelete?: boolean;
  requireTaskReview?: boolean;
  columnsLocked: boolean;
}) {
  const {
    boardLabels,
    boardColumns,
    columnOptions,
    filters,
    now,
    changeFilters,
    createTask,
    moveTask,
    canUndo,
    canRedo,
    undoMove,
    redoMove,
    taskColumnId,
    taskTitle,
    setTaskColumnId,
    setTaskTitle,
    loading,
    busy,
    savingTaskMoves,
    error,
  } = useKanban(boardId);
  const members = useGetGroupMembersQuery(groupId);
  const [createColumn, columnCreation] = useCreateKanbanColumnMutation();
  const [reorderColumns, columnOrder] = useReorderKanbanColumnsMutation();
  const [moveDivider, dividerMove] = useMoveColumnDividerMutation();
  const [archiveTask, archiveRequest] = useSetTaskArchivedMutation();
  const notify = useNotification();
  const [setColumnsLocked, columnLock] = useSetBoardColumnsLockedMutation();
  const [columnName, setColumnName] = useState<string | null>(null);
  const taskTitleId = useId();
  const returnToColumn = useRef<string | null>(null);

  function closeTaskForm() {
    returnToColumn.current = taskColumnId;
    setTaskTitle("");
    setTaskColumnId("");
  }

  const { view: workView, setView } = useKanbanView();
  const [showArchive, setShowArchive] = useState(false);
  function openArchive() {
    setColumnName(null);
    setShowArchive(true);
  }
  const view = showArchive ? "archive" : workView;
  const [selectedTask, setSelectedTask] = useState<{ id: string; portalContainer: HTMLElement | null }>();
  const taskOpener = useRef<HTMLElement | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const openTask = useCallback((id: string) => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    taskOpener.current = opener;
    setSelectedTask({ id, portalContainer: opener?.closest("main") ?? null });
  }, []);
  const [dragging, setDragging] = useState<BoardTask | null>(null);
  const [draggingColumn, setDraggingColumn] = useState(false);
  const [draggingDivider, setDraggingDivider] = useState(false);
  const isDragging = dragging !== null || draggingColumn || draggingDivider;
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const columnIds = useMemo(() => columnOptions.map(({ id }) => id), [columnOptions]);
  const showReorderHandle = canEdit && !columnsLocked && columnIds.length > 1;
  const canReorder = showReorderHandle && !columnOrder.isLoading && !columnLock.isLoading && !columnCreation.isLoading && !busy;
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: kanbanKeyboardCoordinates,
    }),
  );

  function finishDrag(event: DragEndEvent) {
    const { active, over, delta } = event;
    setDragging(null);
    setDraggingColumn(false);
    setDraggingDivider(false);
    if (!canEdit || !over || active.id === over.id || busy) return;
    if (over.data.current?.kind === "archive") {
      if (active.data.current?.kind !== "task" || archiveRequest.isLoading || savingTaskMoves) return;
      void archiveTask({ boardId, taskId: String(active.id), archive: true }).then((result) => {
        if (result.data) notify("Đã lưu trữ công việc.", "success");
      });
      return;
    }
    if (active.data.current?.kind === "column") {
      if (!canReorder) return;
      const from = columnIds.indexOf(String(active.id));
      const to = columnIds.indexOf(String(over.id));
      if (from >= 0 && to >= 0) void reorderColumns({ boardId, groupId, columnIds: arrayMove(columnIds, from, to) });
      return;
    }
    const destinationId = over.data.current?.columnId;
    if (typeof destinationId !== "string") return;
    const dropY = pointerDropY(event);
    const targetTaskId = over.data.current?.kind === "task" ? String(over.id) : undefined;
    const targetMidpoint = over.rect.top + over.rect.height / 2;
    if (active.data.current?.kind === "divider") {
      if (dividerMove.isLoading || (!delta.x && !delta.y)) return;
      const destination = boardColumns.find(({ id }) => id === destinationId);
      if (!destination) return;
      const { columnId, afterTaskId: originalAnchor } = active.data.current;
      const nextTaskId = targetTaskId ?? nextVisibleTask(sectionRef.current, destinationId, dropY ?? targetMidpoint);
      const nextTaskIndex = destination.tasks.findIndex(({ id }) => id === nextTaskId);
      const beforeTarget = targetTaskId === undefined || (dropY === undefined ? delta.y < 0 : dropY < targetMidpoint);
      const anchorIndex = nextTaskIndex < 0
        ? destination.tasks.length - 1
        : nextTaskIndex - Number(beforeTarget);
      const afterTaskId = destination.tasks[anchorIndex]?.id ?? null;
      if (columnId === destinationId && originalAnchor === afterTaskId) return;
      void moveDivider({ boardId, columnId, dividerId: String(active.id), destinationColumnId: destinationId, afterTaskId });
      return;
    }
    const taskId = String(active.id);
    if (dropY === undefined) {
      void moveTask(taskId, destinationId, targetTaskId);
      return;
    }
    const nextTaskId = targetTaskId ?? nextVisibleTask(sectionRef.current, destinationId, dropY, taskId);
    const edge = targetTaskId && dropY >= targetMidpoint ? "after" : "before";
    void moveTask(taskId, destinationId, nextTaskId, edge);
  }

  const total = boardColumns.reduce((count, column) => count + column.tasks.length, 0);

  async function submitColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = columnName?.trim();
    if (!name || columnCreation.isLoading) return;
    const result = await createColumn({ boardId, name });
    if (result.data) setColumnName(null);
  }

  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={name} className="flex min-w-0 flex-1 flex-col">
      {error && (
        <div className="mx-3 mt-3 max-w-lg space-y-2">
          <NotificationBox key={error} tone="error" message={error} />
        </div>
      )}
      <div className="grid min-w-0 gap-2 border-b border-border bg-card px-3 py-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
        {view !== "archive" && <KanbanFilters filters={filters} onChange={changeFilters} labels={boardLabels} members={members.currentData ?? []} disabled={isDragging} />}
        <div className="flex flex-wrap items-center gap-2">
          {!loading && view !== "archive" && <span role="status" className="sr-only whitespace-nowrap text-xs tabular-nums text-muted-foreground lg:not-sr-only">{total} công việc</span>}
          <div role="group" aria-label="Chế độ xem" className="flex items-center gap-0.5 border border-border bg-muted/50 p-0.5">
            <Button type="button" size="xs" variant="ghost" className={view === "board" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"} aria-pressed={view === "board"} disabled={isDragging} onClick={() => { setShowArchive(false); setView("board"); }}><Columns3 aria-hidden="true" /> Kanban</Button>
            <Button type="button" size="xs" variant="ghost" className={view === "list" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"} aria-pressed={view === "list"} disabled={isDragging} onClick={() => { setShowArchive(false); setView("list"); }}><List aria-hidden="true" /> Danh sách</Button>
            <Button type="button" size="xs" variant="ghost" className={view === "archive" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"} aria-pressed={view === "archive"} disabled={isDragging} onClick={openArchive}><Archive aria-hidden="true" /> Lưu trữ</Button>
          </div>
          {canEdit && view !== "archive" && columnName === null && (
              <Button type="button" size="sm" disabled={loading || isDragging || columnOrder.isLoading} onClick={() => setColumnName("")}>
                <Plus aria-hidden="true" /> Thêm cột
              </Button>
          )}
          {canEdit && view !== "archive" && (
            <DropdownMenu.Root modal={false}>
              <DropdownMenu.Trigger asChild>
                <Button type="button" size="icon-sm" variant="outline" aria-label="Tùy chọn bảng" title="Tùy chọn bảng" disabled={isDragging}>
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-44 border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md">
                  {view === "board" && (
                    <>
                      <DropdownMenu.Item className={boardMenuItem} disabled={!canUndo || savingTaskMoves} onSelect={() => void undoMove()}>
                        <Undo2 className="size-4" aria-hidden="true" /> Hoàn tác di chuyển
                      </DropdownMenu.Item>
                      <DropdownMenu.Item className={boardMenuItem} disabled={!canRedo || savingTaskMoves} onSelect={() => void redoMove()}>
                        <Redo2 className="size-4" aria-hidden="true" /> Làm lại di chuyển
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator className="my-1 h-px bg-border" />
                    </>
                  )}
                  <DropdownMenu.Item className={boardMenuItem} disabled={columnOrder.isLoading || columnLock.isLoading}
                    onSelect={() => { columnOrder.reset(); void setColumnsLocked({ boardId, groupId, columnsLocked: !columnsLocked }); }}>
                    {columnsLocked ? <LockOpen className="size-4" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
                    {columnsLocked ? "Mở khóa thứ tự cột" : "Khóa thứ tự cột"}
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
        </div>
      </div>
      {canEdit && columnName !== null && (
        <form className="flex w-full items-center gap-2 border-b border-border bg-card px-3 py-2" onSubmit={submitColumn}>
          <Input autoFocus aria-label="Tên cột" placeholder="Tên cột mới" maxLength={100} required className="h-8 min-w-0 sm:max-w-64" value={columnName} readOnly={columnCreation.isLoading} onChange={(event) => setColumnName(event.target.value)} />
          <Button type="submit" size="sm" disabled={!columnName.trim() || columnCreation.isLoading || isDragging || columnOrder.isLoading}>
            {columnCreation.isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />} Thêm
          </Button>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Hủy thêm cột" disabled={columnCreation.isLoading} onClick={() => { setColumnName(null); columnCreation.reset(); }}>
            <X aria-hidden="true" />
          </Button>
        </form>
      )}
      {canEdit && columnCreation.error && <p role="alert" className="px-3 py-2 text-sm text-destructive">{queryErrorMessage(columnCreation.error)}</p>}
      {canEdit && (columnLock.error || columnOrder.error) && <p role="alert" className="px-3 py-2 text-sm text-destructive">{queryErrorMessage(columnLock.error ?? columnOrder.error)}</p>}
      {dividerMove.error && <p role="alert" className="px-3 py-2 text-sm text-destructive">{queryErrorMessage(dividerMove.error)}</p>}
      {archiveRequest.error && <p role="alert" className="px-3 py-2 text-sm text-destructive">{queryErrorMessage(archiveRequest.error)}</p>}
      <span role="status" className="sr-only">{columnOrder.isLoading || savingTaskMoves ? "Đang lưu thứ tự trên bảng." : ""}</span>
      {!loading && !error && total === 0 && filters.search.trim() && view === "board" && (
        <p role="status" className="px-3 py-2 text-sm text-muted-foreground">Không tìm thấy công việc phù hợp.</p>
      )}
      {view === "archive" ? <ArchivedTasks boardId={boardId} onOpen={openTask} /> : view === "list" ? (
        loading ? <p role="status" className="px-3 py-6 text-sm text-muted-foreground">Đang tải công việc…</p>
          : <KanbanList columns={boardColumns} now={now} onOpenTask={openTask} />
      ) : (
      <DndContext
        accessibility={dragAccessibility}
        sensors={canEdit ? sensors : []}
        collisionDetection={detectCollisions}
        onDragStart={({ active }) => {
          if (active.data.current?.kind === "divider") {
            setDraggingDivider(true);
            return;
          }
          if (active.data.current?.kind === "column") {
            setDraggingColumn(true);
            return;
          }
          const column = boardColumns.find(
            ({ id }) => id === active.data.current?.columnId,
          );
          const task = column?.tasks.find(({ id }) => id === active.id);
          if (task) setDragging(task);
        }}
        onDragCancel={() => { setDragging(null); setDraggingColumn(false); setDraggingDivider(false); }}
        onDragEnd={finishDrag}
      >
        <div className={`relative isolate flex min-h-48 flex-1 ${isDragging ? "cursor-grabbing" : ""}`}>
          <ActivityGridBackground
            className="activity-grid-background--canvas"
            trackPointerOnParent={!isDragging}
            showTopline={false}
          />
          <div className="relative z-10 flex min-h-48 min-w-0 flex-1 items-start gap-3 overflow-x-auto px-3 py-4 sm:px-4">
            <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            {boardColumns.map((column) => (
              <KanbanColumn
                key={column.id}
                boardId={boardId}
                column={column}
                now={now}
                canEdit={canEdit}
                disabled={busy || !canEdit}
                canReorder={canReorder}
                showReorderHandle={showReorderHandle}
                onOpenTask={openTask}
              >
                {canEdit && (taskColumnId === column.id ? (
                  <form
                    aria-label={`Thêm công việc vào cột ${column.name}`}
                    aria-busy={busy}
                    className="mt-2 flex items-center gap-1 rounded-md border border-ring/30 bg-muted/30 p-1"
                    onSubmit={async (event) => {
                      event.preventDefault();
                      if (!busy && await createTask(event)) closeTaskForm();
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "Escape" || event.nativeEvent.isComposing || busy) return;
                      event.preventDefault();
                      event.stopPropagation();
                      closeTaskForm();
                    }}
                  >
                    <label htmlFor={taskTitleId} className="sr-only">
                      Tên công việc
                    </label>
                    <Input
                      id={taskTitleId}
                      autoFocus
                      className="h-7 min-w-0 flex-1 bg-background px-2 text-xs md:text-xs"
                      value={taskTitle}
                      onChange={(event) => setTaskTitle(event.target.value)}
                      placeholder="Nhập tên công việc…"
                      maxLength={200}
                      required
                      readOnly={busy}
                    />
                    <Button
                      type="submit"
                      size="icon-xs"
                      aria-label={busy ? "Đang thêm công việc" : "Xác nhận thêm công việc"}
                      title={busy ? "Đang thêm…" : "Xác nhận"}
                      disabled={busy || !taskTitle.trim()}
                    >
                      {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
                    </Button>
                    <Button type="button" variant="outline" size="icon-xs" aria-label="Hủy thêm công việc" title="Hủy" disabled={busy} onClick={closeTaskForm}>
                      <X aria-hidden="true" />
                    </Button>
                  </form>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full justify-start px-1.5 text-muted-foreground hover:text-foreground"
                    aria-label={`Thêm công việc vào cột ${column.name}`}
                    disabled={busy}
                    ref={(button) => {
                      if (button && !busy && returnToColumn.current === column.id) {
                        returnToColumn.current = null;
                        button.focus();
                      }
                    }}
                    onClick={() => {
                      setTaskTitle("");
                      setTaskColumnId(column.id);
                    }}
                  >
                    <Plus aria-hidden="true" /> Thêm công việc
                  </Button>
                ))}
              </KanbanColumn>
            ))}
            </SortableContext>
            <ArchiveLane
              canEdit={canEdit}
              disabled={loading || busy || archiveRequest.isLoading || savingTaskMoves}
              saving={archiveRequest.isLoading}
              onOpen={openArchive}
            />
          {loading ? (
            <p
              role="status"
              aria-label="Đang tải công việc"
              className="flex w-full items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
            >
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            </p>
          ) : null}
          </div>
        </div>
        <DragOverlay dropAnimation={reduceMotion ? null : taskDropAnimation} style={{ pointerEvents: "none" }}>
          {draggingDivider && (
            <div className="flex h-6 cursor-grabbing items-center px-1" aria-hidden="true">
              <span className="h-0.5 w-full bg-primary" />
            </div>
          )}
          {dragging && (
            <div aria-hidden="true" className="rounded-sm ring-2 ring-primary/50 shadow-lg">
              <KanbanTaskCard task={dragging} now={now} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
      )}
      {selectedTask && (
        <TaskDetailsDialog
          key={selectedTask.id}
          taskId={selectedTask.id}
          boardId={boardId}
          groupId={groupId}
          canEdit={canEdit}
          canDelete={canDelete}
          requireTaskReview={requireTaskReview}
          portalContainer={selectedTask.portalContainer}
          onClose={() => setSelectedTask(undefined)}
          returnFocus={() => {
            if (taskOpener.current?.isConnected) taskOpener.current.focus();
            else sectionRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}
