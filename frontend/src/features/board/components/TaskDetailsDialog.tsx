import { useState, type FormEvent } from "react";
import { useGetGroupMembersQuery } from "@/features/projects/api/groups-query";
import { queryErrorMessage } from "@/lib/base-api";
import { Button } from "@/components/ui/button";
import { useConfirmation } from "@/components/ui/confirmation-dialog";
import { useNotification } from "@/app/providers/useNotification";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  useGetTaskDetailsQuery,
  useDeleteArchivedTaskMutation,
  useSetTaskArchivedMutation,
  useUpdateTaskDetailsMutation,
} from "../api/kanban-query";
import type { TaskUpdate } from "../types/kanban-api.types";
import type { Task } from "../types/index";
import TaskComments from "./TaskComments";
import TaskChecklist from "./TaskChecklist";
import TaskCover from "./TaskCover";

const fieldClass = "h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";
const detailPanel = "min-w-0 border border-border bg-muted/25 p-3";

function localDeadline(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function taskFields(task: Task) {
  return {
    priority: task.priority,
    isCompleted: task.isCompleted ?? false,
    isBlocked: task.isBlocked ?? false,
    assigneeId: task.assigneeId ?? "",
    dueDate: localDeadline(task.dueDate),
  };
}

function TaskDetailsForm({ task, groupId, boardId, canReview, requireTaskReview }: {
  task: Task;
  groupId: string;
  boardId: string;
  canReview: boolean;
  requireTaskReview: boolean;
}) {
  const [original, setOriginal] = useState(() => taskFields(task));
  const [draft, setDraft] = useState(original);
  const [saved, setSaved] = useState(false);
  const members = useGetGroupMembersQuery(groupId);
  const [updateTask, update] = useUpdateTaskDetailsMutation();
  const changes: TaskUpdate = {};
  if (draft.priority !== original.priority) changes.priority = draft.priority;
  if (draft.isCompleted !== original.isCompleted) changes.isCompleted = draft.isCompleted;
  if (draft.isBlocked !== original.isBlocked) changes.isBlocked = draft.isBlocked;
  if (draft.assigneeId !== original.assigneeId) changes.assigneeId = draft.assigneeId || null;

  function edit<K extends keyof typeof draft>(field: K, value: (typeof draft)[K]) {
    setSaved(false);
    update.reset();
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function persist(patch: TaskUpdate) {
    if (update.isLoading || !Object.keys(patch).length) return;
    const result = await updateTask({ taskId: task.id, boardId, changes: patch });
    if (result.data) {
      const fields = taskFields(result.data);
      setOriginal(fields);
      setDraft(fields);
      setSaved(true);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.dueDate !== original.dueDate) {
      changes.dueDate = draft.dueDate ? new Date(draft.dueDate).toISOString() : null;
    }
    void persist(changes);
  }

  const hasChanges = Object.keys(changes).length > 0 || draft.dueDate !== original.dueDate;

  return (
    <form onSubmit={save} className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 id="task-info-heading" className="font-semibold">Thông tin công việc</h3>
        <label className="flex w-fit items-center gap-2 text-sm">
          <input type="checkbox" className="accent-primary" checked={draft.isBlocked} disabled={update.isLoading} onChange={(event) => edit("isBlocked", event.target.checked)} />
          Đang bị chặn
        </label>
      </div>
      <fieldset disabled={update.isLoading} className={`${detailPanel} grid gap-3 sm:grid-cols-2`}>
        <div className="grid gap-1.5">
          <span className="font-medium">Trạng thái</span>
          {task.reviewPending ? (
            <span className="w-fit bg-status-warning-muted px-2 py-1 text-sm text-status-warning-foreground">Chờ duyệt</span>
          ) : <label className={`flex min-h-9 w-fit items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium ${draft.isCompleted ? "border-status-done/25 bg-status-done-muted text-status-done-foreground" : "border-border bg-background text-muted-foreground"}`}>
            <input className="accent-primary" type="checkbox" checked={draft.isCompleted} onChange={(event) => edit("isCompleted", event.target.checked)} />
            {requireTaskReview && !original.isCompleted ? "Sẵn sàng gửi duyệt" : draft.isCompleted ? "Đã hoàn thành" : "Chưa hoàn thành"}
          </label>}
        </div>
        <label className="grid min-w-0 gap-1.5 font-medium">
          Người phụ trách
          <select className={fieldClass} disabled={!members.data} value={draft.assigneeId} onChange={(event) => edit("assigneeId", event.target.value)}>
            <option value="">Chưa phân công</option>
            {draft.assigneeId && !members.data?.some(({ userId }) => userId === draft.assigneeId) && (
              <option value={draft.assigneeId}>{task.assignee?.fullName ?? "Người phụ trách hiện tại"}</option>
            )}
            {members.data?.map(({ userId, user }) => <option key={userId} value={userId}>{user.fullName}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 font-medium">
          Hạn hoàn thành
          <Input type="datetime-local" min="0001-01-01T00:00" max="9999-12-31T23:59" value={draft.dueDate} onChange={(event) => edit("dueDate", event.target.value)} />
        </label>
        <label className="grid gap-1.5 font-medium">
          Ưu tiên
          <select className={fieldClass} value={draft.priority} onChange={(event) => edit("priority", event.target.value as Task["priority"])}>
            <option value="LOW">Thấp</option>
            <option value="MEDIUM">Trung bình</option>
            <option value="HIGH">Cao</option>
          </select>
        </label>
      </fieldset>
      {members.isError && (
        <div className="flex items-center gap-2">
          <p role="alert" className="text-destructive">Không tải được thành viên.</p>
          <Button type="button" size="sm" variant="ghost" onClick={() => void members.refetch()}>Thử lại</Button>
        </div>
      )}
      {update.error && <p role="alert" className="text-destructive">{queryErrorMessage(update.error)}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {task.reviewPending && canReview && <>
          <Button type="button" variant="outline" disabled={update.isLoading || hasChanges} onClick={() => void persist({ reviewAction: "request_changes" })}>Yêu cầu chỉnh sửa</Button>
          <Button type="button" variant="outline" disabled={update.isLoading || hasChanges} onClick={() => void persist({ reviewAction: "approve" })}>Duyệt hoàn thành</Button>
        </>}
        {saved && <p role="status" className="text-xs text-muted-foreground">Đã lưu thay đổi</p>}
        <Button type="submit" disabled={update.isLoading || !hasChanges}>
          {update.isLoading ? "Đang lưu…" : requireTaskReview && changes.isCompleted ? "Gửi duyệt" : "Lưu thông tin"}
        </Button>
      </div>
    </form>
  );
}

const deadlineFormat = new Intl.DateTimeFormat("vi", { dateStyle: "medium", timeStyle: "short" });
const priorityLabels = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" };

function TaskSummary({ task }: { task: Task }) {
  return (
    <dl className={`${detailPanel} grid gap-3 text-sm [overflow-wrap:anywhere] sm:grid-cols-2`}>
      <div><dt className="text-xs font-medium text-muted-foreground">Trạng thái</dt><dd className="flex flex-wrap gap-1"><span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${task.isCompleted ? "bg-status-done-muted text-status-done-foreground" : "bg-muted text-muted-foreground"}`}>{task.reviewPending ? "Chờ duyệt" : task.isCompleted ? "Đã hoàn thành" : "Chưa hoàn thành"}</span>{task.isBlocked && <span className="bg-status-warning-muted px-2 py-1 text-xs font-medium text-status-warning-foreground">Bị chặn</span>}</dd></div>
      <div><dt className="text-xs font-medium text-muted-foreground">Độ ưu tiên</dt><dd>{priorityLabels[task.priority]}</dd></div>
      <div><dt className="text-xs font-medium text-muted-foreground">Người phụ trách</dt><dd>{task.assignee?.fullName ?? "Chưa phân công"}</dd></div>
      <div><dt className="text-xs font-medium text-muted-foreground">Hạn chót</dt><dd>{task.dueDate ? deadlineFormat.format(new Date(task.dueDate)) : "Chưa đặt hạn"}</dd></div>
    </dl>
  );
}

export default function TaskDetailsDialog({ taskId, boardId, groupId, canEdit, canDelete = false, requireTaskReview = false, portalContainer, onClose, returnFocus }: {
  taskId: string;
  boardId: string;
  groupId: string;
  canEdit: boolean;
  canDelete?: boolean;
  requireTaskReview?: boolean;
  portalContainer: HTMLElement | null | undefined;
  onClose: () => void;
  returnFocus: () => void;
}) {
  const details = useGetTaskDetailsQuery(taskId, { refetchOnMountOrArgChange: 30 });
  const task = details.currentData;
  const confirm = useConfirmation();
  const notify = useNotification();
  const [setArchived, archiveRequest] = useSetTaskArchivedMutation();
  const [deleteTask, deleteRequest] = useDeleteArchivedTaskMutation();
  const archived = Boolean(task?.archivedAt);
  const editable = canEdit && !archived;
  const busy = archiveRequest.isLoading || deleteRequest.isLoading;
  const lifecycleError = archiveRequest.error ?? deleteRequest.error;

  async function changeArchiveStatus() {
    const result = await setArchived({ taskId, boardId, archive: !archived });
    if (result.data) {
      notify(archived ? "Đã khôi phục công việc." : "Đã lưu trữ công việc.", "success");
      onClose();
    }
  }

  async function permanentlyDelete() {
    if (!task || !archived || !canDelete || busy) return;
    const accepted = await confirm({
      title: "Xóa công việc vĩnh viễn?",
      description: `Công việc “${task.title}” cùng checklist và bình luận sẽ bị xóa.`,
      actionLabel: "Xóa vĩnh viễn",
      destructive: true,
      requiredText: "delete",
    });
    if (!accepted) return;
    const result = await deleteTask({ taskId, boardId });
    if (result.data) {
      notify("Đã xóa công việc.", "success");
      onClose();
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        portalContainer={portalContainer}
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[calc(100%-2rem)] md:h-[min(46rem,calc(100dvh-2rem))] lg:max-w-[68rem]"
        onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus(); }}
      >
        <TaskCover key={taskId} task={task} canEdit={editable} />
        <div className="min-h-0 min-w-0 overflow-y-auto overscroll-contain md:grid md:grid-cols-[minmax(0,1fr)_minmax(17rem,35%)] md:overflow-hidden">
          <div className="grid min-h-0 min-w-0 content-start gap-5 p-4 sm:p-6 md:overflow-y-auto md:overscroll-contain">
            {task && (canEdit || archived) && (
              <div className="grid gap-2 border-b border-border pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  {archived && <span className="mr-auto text-sm text-muted-foreground">Đã lưu trữ</span>}
                  {canEdit && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void changeArchiveStatus()}>
                    {archiveRequest.isLoading ? "Đang lưu…" : archived ? "Khôi phục" : "Lưu trữ công việc"}
                  </Button>}
                  {archived && canDelete && <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => void permanentlyDelete()}>Xóa vĩnh viễn</Button>}
                </div>
                {lifecycleError && <p role="alert" className="text-sm text-destructive">{queryErrorMessage(lifecycleError)}</p>}
              </div>
            )}
            {details.isError ? (
              <div className="grid justify-items-start gap-2">
                <p role="alert" className="text-destructive">{queryErrorMessage(details.error)}</p>
                <Button type="button" variant="outline" onClick={() => void details.refetch()}>Thử lại</Button>
              </div>
            ) : task ? (
              <>
                <section aria-labelledby="task-info-heading" className="grid gap-3">
                  {editable
                    ? <TaskDetailsForm task={task} boardId={boardId} groupId={groupId} canReview={canDelete} requireTaskReview={requireTaskReview} />
                    : <>
                      <h3 id="task-info-heading" className="font-semibold">Thông tin công việc</h3>
                      <TaskSummary task={task} />
                    </>}
                </section>
                <TaskChecklist taskId={task.id} canEdit={editable} />
              </>
            ) : (
              <p role="status" className="text-muted-foreground">Đang tải chi tiết…</p>
            )}
          </div>
          {task && !details.isError && (
            <div className="min-h-0 min-w-0 border-t border-border bg-muted/30 p-4 sm:p-6 md:overflow-y-auto md:overscroll-contain md:border-t-0 md:border-l">
              <TaskComments taskId={task.id} canEdit={editable} />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
