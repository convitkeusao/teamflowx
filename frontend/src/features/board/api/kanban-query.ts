import { baseApi } from "@/lib/base-api";
import type { AppDispatch, RootState } from "@/app/store";
import { tasksAdapter } from "../store/cards.slice";
import type { BoardLabel, Column, ColumnDivider, Task } from "../types/index";
import type { TaskMove, TaskPage, TaskUpdate } from "../types/kanban-api.types";
import { normalizeBoard, type BoardEntities } from "../store/board-entities";
import { boardPath } from "./kanban-api";
import { workspaceEndpoints } from "./workspace-endpoints.query";
import { taskDiscussionEndpoints } from "./task-discussion.query";
import { taskDetailsEndpoints } from "./task-details.query";

type TaskEdit = { taskId: string; boardId: string; changes: TaskUpdate; requireTaskReview?: boolean };
type PendingEdit = { count: number; overlapping: boolean; latest?: Task };
const pendingEdits = new Map<string, PendingEdit>();

export const kanbanQuery = baseApi.injectEndpoints({
  endpoints: (build) => ({
    ...workspaceEndpoints(build),
    ...taskDiscussionEndpoints(build),
    ...taskDetailsEndpoints(build),
    getKanbanTasks: build.query<BoardEntities, string>({
      async queryFn(id, _api, _options, request) {
        const path = `${boardPath(id)}/tasks?limit=250`;
        const first = await request(path);
        if (first.error) return { error: first.error };
        const data = first.data as TaskPage;
        if (data.meta.totalPages <= 1) return { data: normalizeBoard(data) };

        const columns = new Map(
          data.items.map((column) => [
            column.id,
            { column: { ...column, tasks: [...column.tasks] }, taskIds: new Set(column.tasks.map(({ id }) => id)) },
          ]),
        );
        const batchSize = 3;
        for (let page = 2; page <= data.meta.totalPages; page += batchSize) {
          const size = Math.min(batchSize, data.meta.totalPages - page + 1);
          const results = await Promise.all(Array.from({ length: size }, (_, offset) => request(`${path}&page=${page + offset}`)));
          for (const result of results) {
            if (result.error) return { error: result.error };
            for (const incoming of (result.data as TaskPage).items) {
              let entry = columns.get(incoming.id);
              if (!entry) {
                entry = { column: { ...incoming, tasks: [] }, taskIds: new Set() };
                columns.set(incoming.id, entry);
              }
              for (const task of incoming.tasks) {
                if (entry.taskIds.has(task.id)) continue;
                entry.taskIds.add(task.id);
                entry.column.tasks.push(task);
              }
            }
          }
        }
        return { data: normalizeBoard({ ...data, items: [...columns.values()].map(({ column }) => column) }) };
      },
      providesTags: (_data, _error, id) => [{ type: "KanbanTasks", id }],
    }),
    reorderKanbanColumns: build.mutation<Column[], { boardId: string; groupId: string; columnIds: string[] }>({
      query: ({ boardId, columnIds }) => ({
        url: `${boardPath(boardId)}/columns/order`,
        method: "PATCH",
        body: { columnIds },
      }),
      invalidatesTags: (data, _error, { boardId, groupId }) => [
        { type: "KanbanTasks", id: boardId },
        ...(data ? ["ProjectActivity" as const] : [{ type: "Boards" as const, id: groupId }]),
      ],
      async onQueryStarted({ boardId, columnIds }, { dispatch, queryFulfilled }) {
        const patch = dispatch(kanbanQuery.util.updateQueryData("getKanbanTasks", boardId, (board) => {
          if (columnIds.length !== board.columns.ids.length || columnIds.some((id) => !board.columns.entities[id])) return;
          board.columns.ids = columnIds;
          columnIds.forEach((id, position) => { board.columns.entities[id].position = position; });
        }));
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),
    updateKanbanColumn: build.mutation<Column, { boardId: string; columnId: string; changes: Pick<Column, "name"> | { status: NonNullable<Column["status"]> | null } }>({
      query: ({ boardId, columnId, changes }) => ({
        url: `${boardPath(boardId)}/columns/${encodeURIComponent(columnId)}`,
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: (data, _error, { boardId }) => data
        ? [{ type: "KanbanTasks", id: boardId }, "ProjectActivity"]
        : [],
    }),
    deleteKanbanColumn: build.mutation<{ message: string }, { boardId: string; columnId: string }>({
      query: ({ boardId, columnId }) => ({
        url: `${boardPath(boardId)}/columns/${encodeURIComponent(columnId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (data, _error, { boardId }) => data
        ? [{ type: "KanbanTasks", id: boardId }, "ProjectActivity"]
        : [],
    }),
    createKanbanColumn: build.mutation<Column, { boardId: string; name: string }>({
      query: ({ boardId, name }) => ({
        url: `${boardPath(boardId)}/columns`,
        method: "POST",
        body: { name },
      }),
      invalidatesTags: (data, _error, { boardId }) => data
        ? [{ type: "KanbanTasks", id: boardId }, "ProjectActivity"]
        : [],
    }),
    getKanbanLabels: build.query<BoardLabel[], string>({
      query: (id) => `${boardPath(id)}/labels`,
      providesTags: (_data, _error, id) => [{ type: "KanbanLabels", id }],
    }),
    createKanbanLabel: build.mutation<BoardLabel, { boardId: string; name: string; color: string }>({
      query: ({ boardId, name, color }) => ({
        url: `${boardPath(boardId)}/labels`,
        method: "POST",
        body: { name, color },
      }),
      invalidatesTags: (data, _error, { boardId }) => data
        ? [{ type: "KanbanLabels", id: boardId }, "ProjectActivity"]
        : [],
    }),
    createKanbanTask: build.mutation<
      Task,
      { boardId: string; columnId: string; title: string; clientRequestId: string }
    >({
      query: ({ boardId, ...task }) => ({
        url: `${boardPath(boardId)}/tasks`,
        method: "POST",
        body: { ...task, assigneeId: null },
      }),
    }),
    createColumnDivider: build.mutation<
      ColumnDivider,
      { boardId: string; columnId: string; afterTaskId: string | null }
    >({
      query: ({ boardId, columnId, afterTaskId }) => ({
        url: `${boardPath(boardId)}/columns/${encodeURIComponent(columnId)}/dividers`,
        method: "POST",
        body: { afterTaskId },
      }),
      invalidatesTags: (data, _error, { boardId }) =>
        data ? [{ type: "KanbanTasks", id: boardId }] : [],
    }),
    moveColumnDivider: build.mutation<
      ColumnDivider,
      { boardId: string; columnId: string; dividerId: string; destinationColumnId: string; afterTaskId: string | null }
    >({
      query: ({ boardId, columnId, dividerId, destinationColumnId, afterTaskId }) => ({
        url: `${boardPath(boardId)}/columns/${encodeURIComponent(columnId)}/dividers/${encodeURIComponent(dividerId)}`,
        method: "PATCH",
        body: { destinationColumnId, afterTaskId },
      }),
      invalidatesTags: (data, _error, { boardId }) =>
        data ? [{ type: "KanbanTasks", id: boardId }] : [],
    }),
    deleteColumnDivider: build.mutation<
      { message: string },
      { boardId: string; columnId: string; dividerId: string }
    >({
      query: ({ boardId, columnId, dividerId }) => ({
        url: `${boardPath(boardId)}/columns/${encodeURIComponent(columnId)}/dividers/${encodeURIComponent(dividerId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (data, _error, { boardId }) =>
        data ? [{ type: "KanbanTasks", id: boardId }] : [],
    }),
    moveKanbanTask:build.mutation<Task, TaskMove>({
      query: ({ taskId, destinationColumnId, position }) => ({
        url: `/tasks/${encodeURIComponent(taskId)}/move`,
        method: "PATCH",
        body: { destinationColumnId, position },
      }),
    }),
  }),
});

export function applyTaskEdit(boardId: string, task: Task) {
  return (dispatch: AppDispatch, getState: () => RootState) => {
    const query = kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState());
    const cached = query.data?.tasks.entities[task.id];
    if (cached && cached.updatedAt > task.updatedAt) return true;
    const pending = pendingEdits.get(task.id);
    if (pending) {
      if (!pending.latest || task.updatedAt >= pending.latest.updatedAt) pending.latest = task;
      return true;
    }
    const { column: _column, ...fields } = task;
    if (query.isLoading || (cached && (
      cached.columnId !== task.columnId || cached.position !== task.position ||
      Boolean(cached.archivedAt) !== Boolean(task.archivedAt)
    ))) return false;
    dispatch(kanbanQuery.util.updateQueryData("getTaskDetails", task.id, (draft) => {
      if (draft.updatedAt <= task.updatedAt) Object.assign(draft, fields, { column: task.column });
    }));
    if (cached) dispatch(kanbanQuery.util.updateQueryData("getKanbanTasks", boardId, (board) => {
      Object.assign(board.tasks.entities[task.id], fields);
    }));
    return cached !== undefined || query.data === undefined;
  };
}

export function optimisticallyUpdateTask(
  { taskId, boardId, changes, requireTaskReview }: TaskEdit,
  result: Promise<{ data: Task }>,
) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const existing = pendingEdits.get(taskId);
    const edit: PendingEdit = existing ?? { count: 0, overlapping: false };
    edit.count++;
    if (existing) edit.overlapping = true;
    pendingEdits.set(taskId, edit);
    const undo: (() => boolean)[] = [];
    if (!existing) {
      // The response remains authoritative for review and assignee details.
      const { reviewAction: _review, isCompleted, assigneeId: _assignee, ...fields } = changes;
      const patch = {
        ...fields,
        ...(isCompleted === false && { isCompleted }),
        ...(isCompleted === true && requireTaskReview !== undefined && {
          isCompleted: !requireTaskReview,
          reviewPending: requireTaskReview,
        }),
      };
      const board = kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState());
      const readBoardTask = () => kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState()).data?.tasks.entities[taskId];
      if (board.status === "fulfilled" && readBoardTask()) {
        const change = dispatch(kanbanQuery.util.updateQueryData("getKanbanTasks", boardId, (draft) => {
          const task = draft.tasks.entities[taskId];
          if (task) Object.assign(task, patch);
        }));
        const patched = readBoardTask();
        undo.push(() => {
          if (readBoardTask() !== patched) return false;
          change.undo();
          return true;
        });
      }
      const readDetails = () => kanbanQuery.endpoints.getTaskDetails.select(taskId)(getState()).data;
      if (readDetails()) {
        const change = dispatch(kanbanQuery.util.updateQueryData("getTaskDetails", taskId, (draft) => {
          Object.assign(draft, patch);
        }));
        const patched = readDetails();
        undo.push(() => {
          if (readDetails() !== patched) return false;
          change.undo();
          return true;
        });
      }
    }
    try {
      const { data } = await result;
      if (!edit.latest || data.updatedAt >= edit.latest.updatedAt) edit.latest = data;
      dispatch(kanbanQuery.util.invalidateTags(["MyTasks", "ProjectActivity"]));
    } catch {
      if (!edit.overlapping && !edit.latest) {
        for (const rollback of undo) {
          if (!rollback()) edit.overlapping = true;
        }
      }
    } finally {
      if (--edit.count === 0) {
        pendingEdits.delete(taskId);
        const patched = edit.latest && dispatch(applyTaskEdit(boardId, edit.latest));
        if (edit.overlapping || (edit.latest && !patched)) dispatch(kanbanQuery.util.invalidateTags([
          { type: "KanbanTasks", id: boardId },
          { type: "TaskDetails", id: taskId },
        ]));
      }
    }
  };
}

export function cacheCreatedTask(boardId: string, task: Task) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    await dispatch(kanbanQuery.util.getRunningQueryThunk("getKanbanTasks", boardId));
    const board = kanbanQuery.endpoints.getKanbanTasks.select(boardId)(getState()).data;
    if (task.archivedAt || board?.tasks.entities[task.id]) return true;
    if (!board?.columns.entities[task.columnId]) return false;
    dispatch(kanbanQuery.util.updateQueryData("getKanbanTasks", boardId, (draft) => {
      const { column: _column, ...entry } = task;
      tasksAdapter.addOne(draft.tasks, entry);
      const ids = draft.taskIdsByColumn[task.columnId];
      const insertion = ids.findIndex((id) => {
        const existing = draft.tasks.entities[id];
        return existing.position > task.position || (existing.position === task.position && id > task.id);
      });
      ids.splice(insertion < 0 ? ids.length : insertion, 0, task.id);
    }));
    return true;
  };
}

export const {
  useGetArchivedTasksQuery,
  useSetTaskArchivedMutation,
  useDeleteArchivedTaskMutation,
  useGetMyDueSoonQuery,
  useGetTaskGitHubPullRequestQuery,
  useGetMyTasksQuery,
  useGetProjectActivitiesQuery,
  useGetTaskChecklistQuery,
  useAddChecklistItemMutation,
  useUpdateChecklistItemMutation,
  useDeleteChecklistItemMutation,
  useGetTaskCommentsQuery,
  useAddTaskCommentMutation,
  useGetTaskDetailsQuery,
  useSetTaskCoverMutation,
  useUpdateTaskDetailsMutation,
  useSetTaskDetailLabelsMutation,
  useGetKanbanTasksQuery,
  useGetKanbanLabelsQuery,
  useCreateKanbanColumnMutation,
  useDeleteKanbanColumnMutation,
  useUpdateKanbanColumnMutation,
  useReorderKanbanColumnsMutation,
  useCreateKanbanLabelMutation,
  useCreateColumnDividerMutation,
  useMoveColumnDividerMutation,
  useDeleteColumnDividerMutation,
} = kanbanQuery;
