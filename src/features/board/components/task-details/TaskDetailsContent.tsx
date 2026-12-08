import { useState, type FormEvent } from "react";
import { useGetGroupMembersQuery } from "@/features/projects";
import { queryErrorMessage } from "@/lib/base-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUpdateTaskDetailsMutation } from "../../api/kanban-query";
import type { TaskUpdate } from "../../types/kanban-api.types";
import type { Task } from "../../types/index";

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

export function TaskDetailsForm({ task, groupId, boardId, canReview, requireTaskReview }: {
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
    const result = await updateTask({ taskId: task.id, boardId, changes: patch, requireTaskReview });
    if (result.data) {
      const fields = taskFields(result.data);
      setOriginal(fields);
      setDraft(fields);
      setSaved(true);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const patch = draft.dueDate === original.dueDate
      ? changes
      : { ...changes, dueDate: draft.dueDate ? new Date(draft.dueDate).toISOString() : null };
    void persist(patch);
  }

  const hasChanges = Object.keys(changes).length > 0 || draft.dueDate !== original.dueDate;

  return (
    <form onSubmit={save} className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 id="task-info-heading" className="font-semibold">Thông tin công việc</h3>
        <label className="flex w-fit items-center gap-2 text-sm">
          <Checkbox checked={draft.isBlocked} disabled={update.isLoading} onCheckedChange={(checked) => edit("isBlocked", checked === true)} />
          Đang bị chặn
        </label>
      </div>
      <fieldset disabled={update.isLoading} className={`${detailPanel} grid gap-3 sm:grid-cols-2`}>
        <div className="grid gap-1.5">
          <span className="font-medium">Trạng thái</span>
          {task.reviewPending ? (
            <span className="w-fit bg-status-warning-muted px-2 py-1 text-sm text-status-warning-foreground">Chờ duyệt</span>
          ) : <label className={`flex min-h-9 w-fit items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium ${draft.isCompleted ? "border-status-done/25 bg-status-done-muted text-status-done-foreground" : "border-border bg-background text-muted-foreground"}`}>
            <Checkbox checked={draft.isCompleted} disabled={update.isLoading} onCheckedChange={(checked) => edit("isCompleted", checked === true)} />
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

export function TaskSummary({ task }: { task: Task }) {
  return (
    <dl className={`${detailPanel} grid gap-3 text-sm [overflow-wrap:anywhere] sm:grid-cols-2`}>
      <div><dt className="text-xs font-medium text-muted-foreground">Trạng thái</dt><dd className="flex flex-wrap gap-1"><span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${task.isCompleted ? "bg-status-done-muted text-status-done-foreground" : "bg-muted text-muted-foreground"}`}>{task.reviewPending ? "Chờ duyệt" : task.isCompleted ? "Đã hoàn thành" : "Chưa hoàn thành"}</span>{task.isBlocked && <span className="bg-status-warning-muted px-2 py-1 text-xs font-medium text-status-warning-foreground">Bị chặn</span>}</dd></div>
      <div><dt className="text-xs font-medium text-muted-foreground">Độ ưu tiên</dt><dd>{priorityLabels[task.priority]}</dd></div>
      <div><dt className="text-xs font-medium text-muted-foreground">Người phụ trách</dt><dd>{task.assignee?.fullName ?? "Chưa phân công"}</dd></div>
      <div><dt className="text-xs font-medium text-muted-foreground">Hạn chót</dt><dd>{task.dueDate ? deadlineFormat.format(new Date(task.dueDate)) : "Chưa đặt hạn"}</dd></div>
    </dl>
  );
}
import { Checkbox } from "@/components/ui/checkbox";
