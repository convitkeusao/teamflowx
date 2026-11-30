import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageControls } from "@/components/ui/page-controls";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { queryErrorMessage } from "@/lib/base-api";
import { useGetProjectActivitiesQuery } from "@/features/board";
import type { ActivityItem } from "@/features/board";

const actionLabels: Record<string, string> = {
  TASK_CREATED: "Tạo thẻ",
  TASK_UPDATED: "Sửa thẻ",
  TASK_MOVED: "Chuyển cột",
  TASK_REORDERED: "Đổi thứ tự thẻ",
  TASK_ASSIGNED: "Thay đổi người phụ trách",
  TASK_DELETED: "Xóa thẻ",
  TASK_ARCHIVED: "Lưu trữ thẻ",
  TASK_RESTORED: "Khôi phục thẻ",
  COLUMN_CREATED: "Tạo cột",
  COLUMN_UPDATED: "Đổi tên cột",
  COLUMN_DELETED: "Xóa cột",
  COLUMN_REORDERED: "Đổi thứ tự cột",
  LABEL_CREATED: "Tạo nhãn",
  LABEL_UPDATED: "Sửa nhãn",
  LABEL_DELETED: "Xóa nhãn",
  LABEL_ADDED: "Gắn nhãn vào thẻ",
  LABEL_REMOVED: "Gỡ nhãn khỏi thẻ",
  CHECKLIST_ITEM_CREATED: "Thêm mục checklist",
  CHECKLIST_ITEM_UPDATED: "Sửa mục checklist",
  CHECKLIST_ITEM_COMPLETED: "Đổi trạng thái mục checklist",
  CHECKLIST_ITEM_DELETED: "Xóa mục checklist",
  CHECKLIST_REORDERED: "Đổi thứ tự checklist",
  COMMENT_CREATED: "Thêm bình luận",
  COMMENT_DELETED: "Xóa bình luận",
};
const timeFormat = new Intl.DateTimeFormat("vi", { dateStyle: "medium", timeStyle: "short" });

function describe(item: ActivityItem) {
  const metadata = item.metadata as Record<string, unknown> | null;
  const name = metadata?.taskTitle ?? item.task?.title ?? metadata?.columnName ?? metadata?.labelName;
  const subject = typeof name === "string" ? ` · ${name}` : "";
  const from = metadata?.fromColumn;
  const to = metadata?.toColumn;
  const movement = typeof from === "string" && typeof to === "string" ? ` (${from} → ${to})` : "";
  const action = item.action === "COLUMN_UPDATED" && metadata && "newStatus" in metadata
    ? "Đổi trạng thái cột"
    : actionLabels[item.action] ?? "Cập nhật bảng";
  if (metadata?.reviewAction === "approve") return `Duyệt hoàn thành${subject}`;
  if (metadata?.reviewAction === "request_changes") return `Yêu cầu chỉnh sửa${subject}`;
  if (item.action === "TASK_UPDATED" && metadata?.reviewAction === "submitted") return `Gửi duyệt${subject}`;
  return `${action}${subject}${movement}`;
}

export default function ProjectActivity({ projectId }: { projectId: string }) {
  const [page, setPage] = useState(1);
  const query = useGetProjectActivitiesQuery({ projectId, page }, { refetchOnMountOrArgChange: true });
  const data = query.currentData;
  const totalPages = data?.meta.totalPages ?? (query.isFetching ? query.data?.meta.totalPages : undefined) ?? 0;

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4" aria-labelledby="project-activity-heading">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 id="project-activity-heading" className="text-2xl font-semibold tracking-tight">Nhật ký hoạt động</h1>
        <Button type="button" variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>Tải lại</Button>
      </header>
      {query.isFetching && !data && <LoadingRows label="Đang tải nhật ký…" />}
      {query.isError && <p role="alert" className="text-sm text-destructive">{queryErrorMessage(query.error)}</p>}
      {data?.items.length === 0 && <p className="text-sm text-muted-foreground">{page === 1 ? "Dự án chưa có hoạt động." : "Trang này không có hoạt động."}</p>}
      {data && data.items.length > 0 && (
        <div key={page} role="region" aria-label="Bảng nhật ký hoạt động" tabIndex={0} className="min-h-0 overflow-auto overscroll-contain rounded-md border border-border bg-card focus-visible:outline-2 focus-visible:outline-ring">
          <table className="w-full min-w-[32rem] border-separate border-spacing-0 text-left text-sm">
            <thead className="sticky top-0 bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="border-b border-border px-4 py-3 font-medium">Người thực hiện</th>
                <th scope="col" className="border-b border-border px-4 py-3 font-medium">Hoạt động</th>
                <th scope="col" className="border-b border-border px-4 py-3 font-medium">Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} className="align-top hover:bg-muted/40 [&:not(:last-child)>td]:border-b [&>td]:border-border">
                  <td className="px-4 py-3 font-medium [overflow-wrap:anywhere]">{item.actor?.fullName ?? "Tài khoản đã xóa"}</td>
                  <td className="px-4 py-3 [overflow-wrap:anywhere]">
                    {describe(item)}
                    <p className="text-xs text-muted-foreground">{item.board.name}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    <time dateTime={item.createdAt}>{timeFormat.format(new Date(item.createdAt))}</time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PageControls page={page} totalPages={totalPages} busy={query.isFetching} onChange={setPage} />
    </section>
  );
}
