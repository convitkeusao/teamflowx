import { Ban, Check, CircleAlert, ClipboardCheck, Clock, GitPullRequest, Pencil } from "lucide-react";
import { memo } from "react";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { initials } from "@/features/projects";
import { isTaskOverdue, type BoardTask } from "../store/kanban-entities";
import TaskCoverImage from "./TaskCoverImage";

const compactDueDateFormat = new Intl.DateTimeFormat("vi", {
  day: "numeric",
  month: "numeric",
});
const priorityLabels = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" };
const priorityLevels = { LOW: 1, MEDIUM: 2, HIGH: 3 };

// Dragging changes columnId and position. Neither is rendered by the card.
const cardFields = [
  "id", "title", "taskNumber", "isCompleted", "reviewPending", "isBlocked", "coverThumbnail", "githubPullRequestUrl",
  "priority", "dueDate",
] as const satisfies readonly (keyof BoardTask)[];

type TaskCardProps = {
  task: Pick<BoardTask, (typeof cardFields)[number] | "assignee" | "labels">;
  now?: number;
  onOpen?: (id: string) => void;
};

function isOverdue({ task, now }: TaskCardProps) {
  return now !== undefined && isTaskOverdue(task, now);
}

function sameItems<Item>(left: readonly Item[] | undefined, right: readonly Item[] | undefined, equal: (a: Item, b: Item) => boolean) {
  return left === right || Boolean(left && right && left.length === right.length && left.every((item, index) => equal(item, right[index])));
}

function sameTask(left: TaskCardProps["task"], right: TaskCardProps["task"]) {
  return left === right || (
    cardFields.every((field) => left[field] === right[field])
    && left.assignee?.id === right.assignee?.id
    && left.assignee?.fullName === right.assignee?.fullName
    && left.assignee?.avatarUrl === right.assignee?.avatarUrl
    && sameItems(left.labels, right.labels, (a, b) => a.id === b.id && a.name === b.name && a.color === b.color)
  );
}

export default memo(function KanbanTaskCard({
  task,
  now,
  onOpen,
}: TaskCardProps) {
  const overdue = isOverdue({ task, now });
  const labels = task.labels ?? [];
  const labelNames = labels.map(({ name }) => name).join(", ");
  const prNumber = task.githubPullRequestUrl?.split("/").at(-1);
  const hasCover = Boolean(task.coverThumbnail);
  const muted = hasCover ? "text-white/90" : "text-muted-foreground";
  const codeSurface = hasCover ? "bg-white/15" : "bg-muted";
  const dueDate = task.dueDate ? compactDueDateFormat.format(new Date(task.dueDate)) : null;
  const actionClass = `size-5 rounded-md ${hasCover
    ? "bg-black/30 text-white hover:bg-black/70 hover:text-white"
    : "text-muted-foreground hover:bg-muted hover:text-foreground"}`;

  return (
    <article
      data-kanban-cover-card={hasCover || undefined}
      className={`relative isolate grid h-16 min-w-0 grid-cols-[minmax(0,1fr)_auto] grid-rows-2 py-1.5 items-center gap-x-1.5 gap-y-0.5 overflow-hidden border border-border px-2.5 transition-[border-color,box-shadow] hover:border-ring/60 hover:shadow-xs focus-within:border-ring ${hasCover ? "bg-slate-800 text-white" : ""}`}
    >
      {hasCover && (
        <>
          <TaskCoverImage cover={task.coverThumbnail} thumbnail className="pointer-events-none absolute inset-0 -z-10 h-full w-full" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-black/80 to-black/55" />
        </>
      )}
      <div className="col-start-1 row-start-1 flex min-w-0 items-center">
        {task.taskNumber !== undefined && (
          <span className={`shrink-0 pr-1.5 font-mono leading-4 font-semibold ${codeSurface}`}>R-{task.taskNumber}</span>
        )}
      </div>
      <h3 className="col-start-1 row-start-2 min-w-0 truncate text-sm leading-4 font-semibold tracking-tight" title={task.title}>
        {task.title}
      </h3>
      <div className="col-start-2 row-start-2 flex min-h-5 items-center justify-end gap-1.5 justify-self-end">
        {task.reviewPending && (
          <span title="Chờ duyệt" className={hasCover ? "text-amber-200" : "text-status-warning-foreground"}>
            <ClipboardCheck className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Chờ duyệt</span>
          </span>
        )}
        {task.isCompleted && (
          <span className={`grid size-4 shrink-0 place-items-center rounded-full ${hasCover ? "bg-white/20" : "bg-status-done-muted text-status-done-foreground"}`} title="Đã hoàn thành">
            <Check className="size-3" aria-hidden="true" />
            <span className="sr-only">Đã hoàn thành</span>
          </span>
        )}
        {task.isBlocked && (
          <span title="Bị chặn" className={`shrink-0 ${hasCover ? "text-amber-200" : "text-status-warning-foreground"}`}>
            <Ban className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Bị chặn</span>
          </span>
        )}
        {labels.length > 0 && (
          <span className="inline-flex shrink-0 items-center gap-0.5" title={`Nhãn: ${labelNames}`}>
            {labels.slice(0, 3).map(({ id, color }) => (
              <span key={id} className="size-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
            ))}
            {labels.length > 3 && <span aria-hidden="true">+{labels.length - 3}</span>}
            <span className="sr-only">Nhãn: {labelNames}</span>
          </span>
        )}
        {prNumber && (
          <span className="shrink-0" title={`Pull request #${prNumber}`}>
            <GitPullRequest className="size-3" aria-hidden="true" />
            <span className="sr-only">Pull request #{prNumber}</span>
          </span>
        )}
        {dueDate && (
          <time
            dateTime={task.dueDate ?? undefined}
            aria-label={overdue ? `Quá hạn: ${dueDate}` : undefined}
            title={overdue ? "Quá hạn" : "Hạn chót"}
            className={`inline-flex shrink-0 items-center gap-1 text-[10px] tabular-nums ${overdue
              ? `font-semibold ${hasCover ? "text-amber-200" : "text-status-overdue-foreground"}`
              : muted}`}
          >
            {overdue ? <CircleAlert className="size-3" aria-hidden="true" /> : <Clock className="size-3" aria-hidden="true" />}
            {dueDate}
          </time>
        )}
        <span
          title={`Ưu tiên: ${priorityLabels[task.priority]}`}
          className={`inline-flex h-4 w-5 items-center justify-center ${muted}`}
        >
          <span aria-hidden="true" className="flex items-end gap-0.5">
            {[4, 7, 10].map((height, index) => (
              <span
                key={height}
                className={`w-0.5 bg-current ${index >= priorityLevels[task.priority] ? "opacity-30" : ""}`}
                style={{ height }}
              />
            ))}
          </span>
          <span className="sr-only">Ưu tiên: {priorityLabels[task.priority]}</span>
        </span>
        {task.assignee && (
          <span className="grid w-5 place-items-center" title={task.assignee.fullName}>
            <Avatar className="size-4">
              {task.assignee.avatarUrl && <AvatarImage src={task.assignee.avatarUrl} alt="" />}
              <AvatarFallback className="bg-muted text-[10px] font-medium text-muted-foreground">
                {initials(task.assignee.fullName)}
              </AvatarFallback>
            </Avatar>
            <span className="sr-only">Người phụ trách: {task.assignee.fullName}</span>
          </span>
        )}
      </div>
      <div className="col-start-2 row-start-1 justify-self-end empty:hidden">
      {onOpen && (
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          className={actionClass}
          data-kanban-task-details={task.id}
          aria-label={`Mở chi tiết ${task.title}`}
          aria-haspopup="dialog"
          title="Mở chi tiết công việc"
          onClick={() => onOpen(task.id)}
          onMouseDown={(event) => event.stopPropagation()}
          onTouchStart={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <Pencil className="size-3" aria-hidden="true" />
        </Button>
      )}
      </div>
    </article>
  );
}, (previous, next) =>
  previous.onOpen === next.onOpen
  && sameTask(previous.task, next.task)
  && (previous.now === next.now || isOverdue(previous) === isOverdue(next)),
);
