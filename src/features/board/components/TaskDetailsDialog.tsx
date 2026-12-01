import { queryErrorMessage } from "@/lib/base-api";
import { Button } from "@/components/ui/button";
import { useConfirmation } from "@/components/ui/confirmation-context";
import { useNotification } from "@/app/providers/useNotification";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LoadingRows, Skeleton } from "@/components/ui/loading-skeleton";
import {
  useGetTaskDetailsQuery,
  useDeleteArchivedTaskMutation,
  useSetTaskArchivedMutation,
} from "../api/kanban-query";
import TaskComments from "./TaskComments";
import TaskChecklist from "./TaskChecklist";
import TaskCover from "./TaskCover";

import { TaskDetailsForm, TaskSummary } from "./TaskDetailsContent";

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
  const status = details.error && "status" in details.error ? details.error.status : undefined;
  const task = status === 401 || status === 403 || status === 404 ? undefined : details.currentData;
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
            {details.isError && (
              <div className="grid justify-items-start gap-2">
                <p role="alert" className="text-destructive">{queryErrorMessage(details.error)}</p>
                <Button type="button" variant="outline" onClick={() => void details.refetch()}>Thử lại</Button>
              </div>
            )}
            {task ? (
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
              details.isFetching && <LoadingRows label="Đang tải chi tiết công việc…" />
            )}
          </div>
          {(task || (!details.isError && details.isFetching)) && (
            <div className="min-h-0 min-w-0 border-t border-border bg-muted/30 p-4 sm:p-6 md:overflow-y-auto md:overscroll-contain md:border-t-0 md:border-l">
              {task ? <TaskComments taskId={task.id} canEdit={editable} /> : <div aria-hidden="true" className="grid gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-24 w-full" />
              </div>}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
