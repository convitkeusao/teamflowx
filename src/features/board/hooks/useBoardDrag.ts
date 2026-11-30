import {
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
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type Announcements,
  type DropAnimation,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMemo, useState, type RefObject } from "react";
import type { useNotification } from "@/app/providers/useNotification";
import type { useSetBoardColumnsLockedMutation } from "../api/boards-query";
import type { useCreateKanbanColumnMutation, useReorderKanbanColumnsMutation, useSetTaskArchivedMutation } from "../api/kanban-query";
import type { BoardTask } from "../store/kanban-entities";
import type { useKanban } from "./useKanban";

export const detectCollisions: CollisionDetection = (args) => {
  if (args.active.data.current?.kind === "column") {
    const columns = args.droppableContainers.filter(({ data }) => data.current?.kind === "column");
    return args.pointerCoordinates
      ? pointerWithin({ ...args, droppableContainers: columns })
      : closestCenter({ ...args, droppableContainers: columns });
  }
  const collisions = args.pointerCoordinates
    ? pointerWithin(args)
    : rectIntersection({
        ...args,
        droppableContainers: args.droppableContainers.filter(
          ({ id }) => id !== args.active.id,
        ),
      });
  const tasks = collisions.filter(
    ({ data }) => data?.droppableContainer.data.current?.kind === "task",
  );
  return tasks.length ? tasks : collisions;
};

const kanbanKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const { active, collisionRect, droppableRects, over } = args.context;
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

export const taskDropAnimation: DropAnimation = {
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

export const dragAccessibility = {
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

type BoardDragOptions = Pick<ReturnType<typeof useKanban>, "boardColumns" | "columnOptions" | "busy" | "savingTaskMoves" | "moveTask"> & {
  boardId: string;
  groupId: string;
  canEdit: boolean;
  columnsLocked: boolean;
  archiveTask: ReturnType<typeof useSetTaskArchivedMutation>[0];
  archiveRequest: ReturnType<typeof useSetTaskArchivedMutation>[1];
  reorderColumns: ReturnType<typeof useReorderKanbanColumnsMutation>[0];
  columnOrder: ReturnType<typeof useReorderKanbanColumnsMutation>[1];
  columnLock: ReturnType<typeof useSetBoardColumnsLockedMutation>[1];
  columnCreation: ReturnType<typeof useCreateKanbanColumnMutation>[1];
  notify: ReturnType<typeof useNotification>;
  sectionRef: RefObject<HTMLElement | null>;
};

export function useBoardDrag({
  boardId, groupId, boardColumns, columnOptions, canEdit, columnsLocked, busy,
  savingTaskMoves, archiveTask, archiveRequest, reorderColumns, columnOrder, columnLock, columnCreation,
  moveTask, notify, sectionRef
}: BoardDragOptions) {
  const [dragging, setDragging] = useState<BoardTask | null>(null);
  const [draggingColumn, setDraggingColumn] = useState(false);
  const isDragging = dragging !== null || draggingColumn;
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
    const { active, over } = event;
    setDragging(null);
    setDraggingColumn(false);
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
    const taskId = String(active.id);
    if (dropY === undefined) {
      void moveTask(taskId, destinationId, targetTaskId);
      return;
    }
    const nextTaskId = targetTaskId ?? nextVisibleTask(sectionRef.current, destinationId, dropY, taskId);
    const edge = targetTaskId && dropY >= targetMidpoint ? "after" : "before";
    void moveTask(taskId, destinationId, nextTaskId, edge);
  }

  function startDrag({ active }: DragStartEvent) {
    if (active.data.current?.kind === "column") {
      setDraggingColumn(true);
      return;
    }
    const column = boardColumns.find(
      ({ id }) => id === active.data.current?.columnId,
    );
    const task = column?.tasks.find(({ id }) => id === active.id);
    if (task) setDragging(task);
  }

  function cancelDrag() {
    setDragging(null);
    setDraggingColumn(false);
  }

  return { dragging, isDragging, reduceMotion, columnIds, showReorderHandle, canReorder, sensors, startDrag, cancelDrag, finishDrag };
}
