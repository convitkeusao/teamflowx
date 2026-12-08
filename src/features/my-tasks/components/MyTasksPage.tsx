import { useRef, useState, type MouseEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { projectPath } from "@/app/project-path";
import { Button } from "@/components/ui/button";
import { PageControls } from "@/components/ui/page-controls";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { queryErrorMessage } from "@/lib/base-api";
import type { Group } from "@/features/projects";
import type { AssignedTask } from "@/features/board";
import { useGetMyTasksQuery } from "@/features/board";
import { TaskDetailsDialog } from "@/features/board";

const dateFormat = new Intl.DateTimeFormat("vi", { dateStyle: "medium", timeStyle: "short" });
const priorities = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" };

export default function MyTasksPage({ groups, portalContainer }: {
  groups: Group[];
  portalContainer: HTMLElement | null;
}) {
  const [page, setPage] = useState(1);
  const [selectedTask, setSelectedTask] = useState<AssignedTask>();
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const tasks = useGetMyTasksQuery(page, { refetchOnMountOrArgChange: true });
  const data = tasks.currentData;
  const pagination = data?.meta ?? (tasks.isFetching ? tasks.data?.meta : undefined);
  const project = groups.find(({ id }) => id === selectedTask?.project.id);
  const role = project?.role;

  function openTask(event: MouseEvent<HTMLButtonElement>, task: AssignedTask) {
    opener.current = event.currentTarget;
    setSelectedTask(task);
  }

  return (
    <section aria-labelledby="my-tasks-heading" className="mx-auto grid w-full max-w-6xl gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="my-tasks-heading" ref={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight">Việc của tôi</h1>
          <div className="mt-1 min-h-5 text-sm text-muted-foreground">
            {pagination && <p>{pagination.total} công việc được giao</p>}
          </div>
        </div>
        <Button type="button" variant="outline" disabled={tasks.isFetching} onClick={() => void tasks.refetch()}>Tải lại</Button>
      </header>
      {tasks.isFetching && !data && <LoadingRows label="Đang tải công việc…" />}
      {tasks.isError && <p role="alert" className="text-sm text-destructive">{queryErrorMessage(tasks.error)}</p>}
      {data?.items.length === 0 && (
        page === 1 ? (
          <div className="grid justify-items-start gap-3 rounded-md border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Bạn chưa được giao công việc nào.</p>
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard">Mở danh sách dự án <ArrowRight aria-hidden="true" /></Link>
            </Button>
          </div>
        ) : <p className="text-sm text-muted-foreground">Trang này không có công việc.</p>
      )}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card text-card-foreground">
          {data.items.map((task) => (
            <li key={task.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,auto)]">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  className="rounded-sm text-left font-semibold hover:text-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={(event) => openTask(event, task)}
                >
                  {task.title}
                </button>
                <p className="text-sm text-muted-foreground">
                  <Link className="text-brand-text underline-offset-2 hover:underline" to={projectPath(task.project.id)}>{task.project.name}</Link>
                  {" · "}{task.boardName}{" · "}{task.column.name}
                </p>
              </div>
              <div className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:text-right">
                <span className={task.reviewPending ? "font-medium text-status-warning-foreground" : task.isCompleted ? "font-medium text-status-done-foreground" : undefined}>{task.reviewPending ? "Chờ duyệt" : task.isCompleted ? "Đã hoàn thành" : `Ưu tiên ${priorities[task.priority].toLocaleLowerCase("vi")}`}</span>
                {task.dueDate ? <time dateTime={task.dueDate}>{dateFormat.format(new Date(task.dueDate))}</time> : <span>Chưa đặt hạn</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <PageControls page={page} totalPages={pagination?.totalPages ?? 0} busy={tasks.isFetching} onChange={setPage} />
      {selectedTask && (
        <TaskDetailsDialog
          key={selectedTask.id}
          taskId={selectedTask.id}
          boardId={selectedTask.column.boardId}
          groupId={selectedTask.project.id}
          canEdit={role !== undefined && role !== "VIEWER"}
          canDelete={role === "OWNER"}
          requireTaskReview={project?.requireTaskReview}
          portalContainer={portalContainer}
          onClose={() => setSelectedTask(undefined)}
          returnFocus={() => {
            if (opener.current?.isConnected) opener.current.focus();
            else heading.current?.focus();
          }}
        />
      )}
    </section>
  );
}
