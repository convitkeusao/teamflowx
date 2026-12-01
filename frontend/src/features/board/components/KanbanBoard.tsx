import { DndContext, DragOverlay } from "@dnd-kit/core";
import { horizontalListSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import { NotificationBox } from "@/components/ui/notification-box";
import { useNotification } from "@/app/providers/useNotification";
import ActivityGridBackground from "@/components/ui/activity-grid-background";
import { Archive, Check, Columns3, List, LoaderCircle, Lock, LockOpen, MoreHorizontal, Plus, Redo2, Undo2, X } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BoardLoading } from "@/components/ui/loading-skeleton";
import { useKanban } from "../hooks/useKanban";
import { detectCollisions, dragAccessibility, taskDropAnimation, useBoardDrag } from "../hooks/useBoardDrag";
import { useKanbanView } from "../store/kanban-view";
import { useGetGroupMembersQuery } from "@/features/projects";
import { useSetBoardColumnsLockedMutation } from "../api/boards-query";
import { queryErrorMessage } from "@/lib/base-api";
import { useCreateKanbanColumnMutation, useMoveColumnDividerMutation, useReorderKanbanColumnsMutation, useSetTaskArchivedMutation } from "../api/kanban-query";
import KanbanColumn from "./KanbanColumn";
import KanbanTaskCard from "./KanbanTaskCard";
import TaskDetailsDialog from "./TaskDetailsDialog";
import KanbanFilters from "./KanbanFilters";
import { KanbanList } from "@/features/list-view";
import ArchivedTasks from "./ArchivedTasks";
import ArchiveLane from "./ArchiveLane";

const boardMenuItem = "flex cursor-default items-center gap-2 px-2 py-1.5 outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent";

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
    labelsLoading,
    unavailable,
    retryTasks,
    drafts,
    saveDraft,
    discardDraft,
    busy,
    savingTaskMoves,
    error,
  } = useKanban(boardId, groupId);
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
  const { dragging, draggingDivider, isDragging, reduceMotion, columnIds, showReorderHandle, canReorder, sensors, startDrag, cancelDrag, finishDrag } = useBoardDrag({
    boardId, groupId, boardColumns, columnOptions, canEdit, columnsLocked, busy,
    savingTaskMoves, archiveTask, archiveRequest, reorderColumns, columnOrder, columnLock, columnCreation,
    moveDivider, dividerMove, moveTask, notify, sectionRef
  });

  const total = boardColumns.reduce((count, column) => count + column.tasks.length, 0);

  async function submitColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = columnName?.trim();
    if (!name || columnCreation.isLoading) return;
    const result = await createColumn({ boardId, name });
    if (result.data) setColumnName(null);
  }

  if (loading && view !== "archive") {
    return (
      <section aria-label={name} className="min-w-0 flex-1">
        <BoardLoading list={view === "list"} />
      </section>
    );
  }

  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={name} className="flex min-w-0 flex-1 flex-col">
      {error && (
        <div className="mx-3 mt-3 max-w-lg space-y-2">
          <NotificationBox key={error} tone="error" message={error} />
        </div>
      )}
      <div className="grid min-w-0 gap-2 border-b border-border bg-card px-3 py-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
        {view !== "archive" && !unavailable && <KanbanFilters filters={filters} onChange={changeFilters} labels={boardLabels} members={members.currentData ?? []} labelsLoading={labelsLoading} membersLoading={members.isFetching && members.currentData === undefined} disabled={isDragging} />}
        <div className="flex flex-wrap items-center gap-2">
          {view !== "archive" && !unavailable && <span role="status" className="sr-only whitespace-nowrap text-xs tabular-nums text-muted-foreground lg:not-sr-only">{total} công việc</span>}
          <div role="group" aria-label="Chế độ xem" className="flex items-center gap-0.5 border border-border bg-muted/50 p-0.5">
            <Button type="button" size="xs" variant="ghost" className={view === "board" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"} aria-pressed={view === "board"} disabled={isDragging} onClick={() => { setShowArchive(false); setView("board"); }}><Columns3 aria-hidden="true" /> Kanban</Button>
            <Button type="button" size="xs" variant="ghost" className={view === "list" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"} aria-pressed={view === "list"} disabled={isDragging} onClick={() => { setShowArchive(false); setView("list"); }}><List aria-hidden="true" /> Danh sách</Button>
            <Button type="button" size="xs" variant="ghost" className={view === "archive" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"} aria-pressed={view === "archive"} disabled={isDragging} onClick={openArchive}><Archive aria-hidden="true" /> Lưu trữ</Button>
          </div>
          {canEdit && view !== "archive" && columnName === null && (
              <Button type="button" size="sm" disabled={isDragging || columnOrder.isLoading} onClick={() => setColumnName("")}>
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
      {!error && total === 0 && filters.search.trim() && view === "board" && (
        <p role="status" className="px-3 py-2 text-sm text-muted-foreground">Không tìm thấy công việc phù hợp.</p>
      )}
      {view === "archive" ? <ArchivedTasks boardId={boardId} onOpen={openTask} /> : unavailable ? (
        <div className="p-4"><Button type="button" variant="outline" onClick={retryTasks}>Thử lại</Button></div>
      ) : view === "list" ? (
        <KanbanList columns={boardColumns} now={now} onOpenTask={openTask} />
      ) : (
      <DndContext
        accessibility={dragAccessibility}
        sensors={canEdit ? sensors : []}
        collisionDetection={detectCollisions}
        onDragStart={startDrag}
        onDragCancel={cancelDrag}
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
                {drafts.filter((draft) => draft.columnId === column.id).map((draft) => (
                  <div key={draft.id} className="grid gap-1.5 rounded-md border border-dashed border-border bg-muted/40 p-2 text-sm">
                    <p className="font-medium [overflow-wrap:anywhere]">{draft.title}</p>
                    {draft.error ? (
                      <>
                        <p role="alert" className="text-xs text-destructive">{draft.error}</p>
                        {canEdit && <div className="flex flex-wrap gap-2">
                          <Button type="button" size="xs" variant="outline" onClick={() => void saveDraft(draft)}>Thử lại</Button>
                          <Button type="button" size="xs" variant="ghost" onClick={() => discardDraft(draft.id)}>Bỏ bản nháp</Button>
                        </div>}
                      </>
                    ) : <p role="status" className="text-xs text-muted-foreground">Đang lưu…</p>}
                  </div>
                ))}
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
              disabled={busy || archiveRequest.isLoading || savingTaskMoves}
              saving={archiveRequest.isLoading}
              onOpen={openArchive}
            />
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
