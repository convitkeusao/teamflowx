import { baseApi } from "@/lib/base-api";
import type { BoardLabel, ChecklistItem, Column, CommentItem, Task } from "../types/index";
import { boardPath, type ActivityItem, type TaskChecklist, type TaskPage } from "./kanban-api";
import { normalizeBoard, type BoardEntities } from "../store/kanban-entities";
import type { ColumnDivider } from "../types/index";

type TaskMove = {
  taskId: string;
  destinationColumnId: string;
  position: number;
};

export type TaskUpdate = Partial<Pick<Task, "title" | "description" | "priority" | "assigneeId" | "dueDate" | "isCompleted" | "isBlocked" | "githubPullRequestUrl">> & {
  reviewAction?: "approve" | "request_changes";
};
type GitHubPullRequest = {
  number: number;
  title: string;
  status: "draft" | "open" | "merged" | "closed";
  updatedAt: string | null;
};
type TaskCommentsPage = { items: CommentItem[]; meta: TaskPage["meta"] };
export type AssignedTask = Task & { project: { id: string; name: string }; boardName: string };
const taskPath = (id: string) => `/tasks/${encodeURIComponent(id)}`;
const checklistItemPath = (id: string) => `/checklist/${encodeURIComponent(id)}`;
const checklistTag = (taskId: string) => ({ type: "TaskChecklist" as const, id: taskId });

export const kanbanQuery = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMyDueSoon: build.query<{ count: number }, void>({
      query: () => "/tasks/mine/due-soon",
      providesTags: ["MyTasks"],
    }),
    getTaskGitHubPullRequest: build.query<GitHubPullRequest | null, { taskId: string; url: string }>({
      query: ({ taskId }) => `${taskPath(taskId)}/github`,
    }),
    getMyTasks: build.query<{ items: AssignedTask[]; meta: TaskPage["meta"] }, number>({
      query: (page) => `/tasks/mine?page=${page}`,
      providesTags: ["MyTasks"],
    }),
    getProjectActivities: build.query<{ items: ActivityItem[]; meta: TaskPage["meta"] }, { projectId: string; page: number }>({
      query: ({ projectId, page }) => `/projects/${encodeURIComponent(projectId)}/activities?page=${page}`,
      providesTags: ["ProjectActivity"],
    }),
    getTaskChecklist: build.query<TaskChecklist, string>({
      query: (taskId) => `${taskPath(taskId)}/checklist`,
      providesTags: (_data, _error, taskId) => [checklistTag(taskId)],
    }),
    addChecklistItem: build.mutation<ChecklistItem, { taskId: string; content: string }>({
      query: ({ taskId, content }) => ({
        url: `${taskPath(taskId)}/checklist`,
        method: "POST",
        body: { content },
      }),
      invalidatesTags: (_data, error, { taskId }) => error ? [] : [checklistTag(taskId), "ProjectActivity"],
    }),
    updateChecklistItem: build.mutation<ChecklistItem, {
      taskId: string;
      itemId: string;
      changes: Partial<Pick<ChecklistItem, "content" | "isCompleted">>;
    }>({
      query: ({ itemId, changes }) => ({
        url: checklistItemPath(itemId),
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: (_data, error, { taskId }) => error ? [] : [checklistTag(taskId), "ProjectActivity"],
    }),
    deleteChecklistItem: build.mutation<{ message: string }, { taskId: string; itemId: string }>({
      query: ({ itemId }) => ({ url: checklistItemPath(itemId), method: "DELETE" }),
      invalidatesTags: (_data, error, { taskId }) => error ? [] : [checklistTag(taskId), "ProjectActivity"],
    }),
    getTaskComments: build.query<TaskCommentsPage, { taskId: string; page: number }>({
      query: ({ taskId, page }) => `${taskPath(taskId)}/comments?page=${page}`,
      providesTags: (_data, _error, { taskId }) => [{ type: "TaskComments", id: taskId }],
    }),
    addTaskComment: build.mutation<CommentItem, { taskId: string; content: string }>({
      query: ({ taskId, content }) => ({
        url: `${taskPath(taskId)}/comments`,
        method: "POST",
        body: { content },
      }),
      invalidatesTags: (_data, error, { taskId }) =>
        error ? [] : [{ type: "TaskComments", id: taskId }, "ProjectActivity"],
    }),
    getTaskDetails: build.query<Task, string>({
      query: taskPath,
      providesTags: (_data, _error, id) => [{ type: "TaskDetails", id }],
    }),
    getArchivedTasks: build.query<{ items: Task[]; meta: TaskPage["meta"] }, { boardId: string; page: number; search: string }>({
      query: ({ boardId, page, search }) => `${boardPath(boardId)}/tasks/archived?${new URLSearchParams({ page: String(page), search })}`,
      providesTags: (_data, _error, { boardId }) => [{ type: "KanbanTasks", id: boardId }],
    }),
    setTaskArchived: build.mutation<{ archivedAt: string | null }, { taskId: string; boardId: string; archive: boolean }>({
      query: ({ taskId, archive }) => ({ url: `${taskPath(taskId)}/${archive ? "archive" : "restore"}`, method: "PATCH" }),
      invalidatesTags: (_data, error, { taskId, boardId }) =>
        error ? [] : [{ type: "TaskDetails", id: taskId }, { type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"],
    }),
    deleteArchivedTask: build.mutation<{ message: string }, { taskId: string; boardId: string }>({
      query: ({ taskId }) => ({ url: taskPath(taskId), method: "DELETE" }),
      invalidatesTags: (_data, error, { boardId }) =>
        error ? [] : [{ type: "KanbanTasks", id: boardId }, "ProjectActivity"],
    }),
    setTaskCover: build.mutation<{ cover: string | null }, { taskId: string; boardId: string; cover: string | null; thumbnail?: string }>({
      query: ({ taskId, cover, thumbnail }) => ({ url: `${taskPath(taskId)}/cover`, method: "PATCH", body: { cover, thumbnail } }),
      invalidatesTags: (data, _error, { taskId, boardId }) => data
        ? [{ type: "TaskDetails", id: taskId }, { type: "KanbanTasks", id: boardId }, "ProjectActivity"]
        : [],
    }),
    updateTaskDetails: build.mutation<Task, { taskId: string; boardId: string; changes: TaskUpdate }>({
      query: ({ taskId, changes }) => ({
        url: taskPath(taskId),
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: (_data, error, { taskId, boardId }) =>
        error ? [] : [{ type: "TaskDetails", id: taskId }, { type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"],
    }),
    setTaskDetailLabels: build.mutation<Task, { taskId: string; boardId: string; labelIds: string[] }>({
      query: ({ taskId, labelIds }) => ({
        url: `${taskPath(taskId)}/labels`,
        method: "PUT",
        body: { labelIds },
      }),
      invalidatesTags: (_data, error, { taskId, boardId }) =>
        error ? [] : [{ type: "TaskDetails", id: taskId }, { type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"],
    }),
    getKanbanTasks: build.query<BoardEntities, string>({
      async queryFn(id, _api, _options, request) {
        const path = `${boardPath(id)}/tasks?limit=100`;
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
      { boardId: string; columnId: string; title: string }
    >({
      query: ({ boardId, ...task }) => ({
        url: `${boardPath(boardId)}/tasks`,
        method: "POST",
        body: { ...task, assigneeId: null },
      }),
      invalidatesTags: (data, _error, { boardId }) =>
        data ? [{ type: "KanbanTasks", id: boardId }, "MyTasks", "ProjectActivity"] : [],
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
    moveKanbanTask: build.mutation<Task, TaskMove>({
      query: ({ taskId, destinationColumnId, position }) => ({
        url: `/tasks/${encodeURIComponent(taskId)}/move`,
        method: "PATCH",
        body: { destinationColumnId, position },
      }),
    }),
  }),
});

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
  useCreateKanbanTaskMutation,
  useCreateColumnDividerMutation,
  useMoveColumnDividerMutation,
  useDeleteColumnDividerMutation,
} = kanbanQuery;
