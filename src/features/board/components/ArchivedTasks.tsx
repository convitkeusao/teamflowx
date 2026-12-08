import { useDeferredValue, useState } from "react";
import { Input } from "@/components/ui/input";
import { PageControls } from "@/components/ui/page-controls";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { Button } from "@/components/ui/button";
import { queryErrorMessage } from "@/lib/base-api";
import { useGetArchivedTasksQuery } from "../api/kanban-query";

const archiveDateFormat = new Intl.DateTimeFormat("vi", { dateStyle: "short" });

export default function ArchivedTasks({ boardId, onOpen }: { boardId: string; onOpen: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = useGetArchivedTasksQuery({ boardId, page, search: useDeferredValue(search.trim()) });
  const data = query.currentData;
  const showSearch = query.isFetching || !data || data.meta.total > 0 || search.trim().length > 0;

  return (
    <section aria-labelledby="archived-tasks-heading" className="m-3 grid gap-3 border border-border bg-card p-4 sm:m-4">
      <h2 id="archived-tasks-heading" className="text-base font-semibold">Công việc đã lưu trữ</h2>
      {showSearch && (
        <Input
          type="search"
          aria-label="Tìm trong kho lưu trữ"
          placeholder="Tìm theo tên hoặc mã"
          value={search}
          maxLength={200}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }}
          className="sm:max-w-xs"
        />
      )}
      {query.isError && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-destructive">{queryErrorMessage(query.error)}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => void query.refetch()}>Thử lại</Button>
        </div>
      )}
      {query.isFetching ? <LoadingRows label={data ? "Đang cập nhật kho lưu trữ…" : "Đang tải kho lưu trữ…"} compact />
          : data?.items.length ? (
            <ul className="divide-y divide-border border-y border-border">
              {data.items.map((task) => (
                <li key={task.id}>
                  <button type="button" onClick={() => onOpen(task.id)} className="grid w-full gap-1 px-2 py-2.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring sm:grid-cols-[minmax(0,1fr)_auto]">
                    <span className="min-w-0 break-words text-sm font-medium">
                      {task.taskNumber !== undefined && <><span className="mr-2 font-mono text-xs text-muted-foreground">R-{task.taskNumber}</span>{" "}</>}
                      {task.title}
                    </span>
                    <span className="text-xs text-muted-foreground">{task.column.name}{task.archivedAt ? ` · ${archiveDateFormat.format(new Date(task.archivedAt))}` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : data ? <p className="py-3 text-sm text-muted-foreground">Không có công việc lưu trữ phù hợp.</p> : null}
      {data && (page > 1 || data.meta.totalPages > 1) && (
        <PageControls page={page} totalPages={Math.max(1, data.meta.totalPages)} busy={query.isFetching} onChange={setPage} />
      )}
    </section>
  );
}
