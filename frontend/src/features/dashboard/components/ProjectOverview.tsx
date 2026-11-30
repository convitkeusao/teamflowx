import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingRows, LoadingSkeleton, Skeleton } from "@/components/ui/loading-skeleton";
import { useProjectMetrics } from "../hooks/useProjectMetrics";
import type { Member } from "@/features/projects";
import { projectPageHeader, projectPanel } from "@/features/projects";

const dateFormat = new Intl.DateTimeFormat("vi", { dateStyle: "medium", timeStyle: "short" });

export default function ProjectOverview({ projectId, members, membersLoading }: { projectId: string; members: Member[]; membersLoading?: boolean }) {
  const { metrics, waiting, error, fetching, refresh } = useProjectMetrics(projectId, members);
  const { total, completed, columnsByBoard, overdue, workload } = metrics;
  const maximum = Math.max(1, ...workload.map((member) => member.open + member.completed));
  const [visibleOverdue, setVisibleOverdue] = useState(10);

  return (
    <section aria-labelledby="project-overview-heading" className="grid gap-4">
      <header className={projectPageHeader}>
        <h1 id="project-overview-heading" className="text-2xl font-semibold tracking-tight">Tổng quan dự án</h1>
        <Button type="button" size="sm" variant="outline" disabled={fetching} onClick={refresh}>Tải lại</Button>
      </header>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {waiting ? (
        fetching && <LoadingSkeleton label="Đang tải số liệu dự án…" className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <div key={item} className={projectPanel}>
              <Skeleton className="mb-2 h-3 w-20 max-w-full" />
              <Skeleton className="h-7 w-12" />
            </div>)}
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        </LoadingSkeleton>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Tổng số thẻ", value: total },
              { label: "Chưa hoàn thành", value: total - completed },
              { label: "Đã hoàn thành", value: completed },
              { label: "Quá hạn", value: overdue.length },
            ].map(({ label, value }) => (
              <div key={label} className={projectPanel}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className={`mt-1 text-2xl font-semibold tabular-nums ${label === "Quá hạn" && value > 0 ? "text-status-overdue-foreground" : label === "Đã hoàn thành" && value > 0 ? "text-status-done-foreground" : ""}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
            <section aria-labelledby="project-column-counts" className={projectPanel}>
              <h2 id="project-column-counts" className="text-base font-semibold">Số thẻ theo cột</h2>
              {columnsByBoard.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Dự án chưa có bảng.</p>}
              {columnsByBoard.map((board) => (
                <div key={board.id} className="mt-4">
                  <h3 className="break-words text-sm font-medium text-muted-foreground">{board.name}</h3>
                  {board.columns.length === 0 ? (
                    <p className="mt-1 text-sm text-muted-foreground">Bảng chưa có cột.</p>
                  ) : (
                    <dl className="mt-1 divide-y text-sm">
                      {board.columns.map((column) => (
                        <div key={column.id} className="flex items-center justify-between gap-3 py-2">
                          <dt className="break-all">{column.name}</dt>
                          <dd className="shrink-0 font-semibold tabular-nums">{column.count}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              ))}
            </section>

            <section aria-labelledby="project-workload" className={projectPanel}>
              <h2 id="project-workload" className="text-base font-semibold">Khối lượng theo thành viên</h2>
              {membersLoading ? (
                <div className="mt-3"><LoadingRows label="Đang tải khối lượng theo thành viên…" rows={3} compact /></div>
              ) : workload.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Chưa có thành viên hoặc công việc.</p>
              ) : (
                <>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-sm bg-status-progress" /> Chưa xong</span>
                    <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-sm bg-status-done" /> Đã xong</span>
                  </div>
                  <ul aria-label="Biểu đồ khối lượng công việc" className="mt-4 grid gap-3">
                    {workload.map((member) => (
                      <li key={member.id} className="grid gap-1 text-sm">
                        <div className="flex flex-wrap justify-between gap-x-2">
                          <span className="break-all font-medium">{member.name}</span>
                          <span className="tabular-nums text-muted-foreground">{member.open} chưa xong · {member.completed} đã xong</span>
                        </div>
                        <div aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-muted">
                          <span className="bg-status-progress" style={{ width: `${member.open / maximum * 100}%` }} />
                          <span className="bg-status-done" style={{ width: `${member.completed / maximum * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>

          <section aria-labelledby="project-overdue" className={projectPanel}>
            <h2 id="project-overdue" className="flex flex-wrap items-center gap-2 text-base font-semibold">
              Thẻ quá hạn
              {overdue.length > 0 && <Badge variant="destructive">{overdue.length}</Badge>}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {overdue.length === 0 ? "Không có thẻ quá hạn." : "Các thẻ chưa hoàn thành và đã qua hạn chót."}
            </p>
            <ul className="mt-2 divide-y">
              {overdue.slice(0, visibleOverdue).map(({ task, dueDate, boardName, columnName }) => (
                <li key={task.id} className="grid gap-1 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <p className="font-medium">{task.title}</p>
                    <p className="text-xs text-muted-foreground">{boardName} · {columnName} · {task.assignee?.fullName ?? "Chưa phân công"}</p>
                  </div>
                  <time className="inline-flex items-center gap-1 rounded-md bg-status-overdue-muted px-2 py-1 text-xs font-medium text-status-overdue-foreground" dateTime={dueDate}>
                    <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
                    {dateFormat.format(new Date(dueDate))}
                  </time>
                </li>
              ))}
            </ul>
            {overdue.length > visibleOverdue && (
              <Button className="mt-2" variant="outline" size="sm" onClick={() => setVisibleOverdue((count) => count + 10)}>Xem thêm</Button>
            )}
          </section>
        </>
      )}
    </section>
  );
}
