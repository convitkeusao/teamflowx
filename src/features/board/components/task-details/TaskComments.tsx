import { useState, type FormEvent } from "react";
import { queryErrorMessage } from "@/lib/base-api";
import { Button } from "@/components/ui/button";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { useAddTaskCommentMutation, useGetTaskCommentsQuery } from "../../api/kanban-query";

const commentDate = new Intl.DateTimeFormat("vi", { dateStyle: "medium", timeStyle: "short" });

export default function TaskComments({ taskId, canEdit }: { taskId: string; canEdit: boolean }) {
  const [page, setPage] = useState(1);
  const [content, setContent] = useState("");
  const comments = useGetTaskCommentsQuery({ taskId, page }, { refetchOnMountOrArgChange: 30 });
  const [addComment, posting] = useAddTaskCommentMutation();
  const data = comments.currentData;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = content.trim();
    if (!canEdit || !message || posting.isLoading) return;

    const result = await addComment({ taskId, content: message });
    if (result.data) {
      setContent("");
      setPage(1);
    }
  }

  return (
    <section aria-labelledby="task-comments-heading" className="grid gap-4">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <h3 id="task-comments-heading" className="font-semibold">Bình luận</h3>
        {data && <span className="text-xs tabular-nums text-muted-foreground">{data.meta.total} bình luận</span>}
      </div>
      {canEdit && <form onSubmit={submit} className="grid gap-2">
        <label className="grid gap-1.5">
          <span className="sr-only">Nội dung bình luận</span>
          <textarea
            className="min-h-24 w-full resize-y rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            placeholder="Viết bình luận…"
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              if (posting.error) posting.reset();
            }}
            maxLength={5000}
            readOnly={posting.isLoading}
            required
          />
        </label>
        {posting.error && <p role="alert" className="text-destructive">{queryErrorMessage(posting.error)}</p>}
        <Button type="submit" size="sm" className="justify-self-end" disabled={posting.isLoading || !content.trim()}>
          {posting.isLoading ? "Đang gửi…" : "Gửi bình luận"}
        </Button>
      </form>}
      {comments.isFetching && !data && <LoadingRows label="Đang tải bình luận…" rows={3} />}
      {comments.isError && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-destructive">{queryErrorMessage(comments.error)}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => void comments.refetch()}>Tải lại</Button>
        </div>
      )}
      {data?.meta.total === 0 && <p className="py-2 text-sm text-muted-foreground">Chưa có bình luận.</p>}
      {data && data.items.length > 0 && (
        <ul className="grid gap-2">
          {data.items.map((comment) => (
            <li key={comment.id} className="grid min-w-0 gap-1.5 border border-border bg-card p-3 text-sm">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-medium [overflow-wrap:anywhere]">{comment.author?.fullName ?? "Tài khoản đã xóa"}</span>
                <time dateTime={comment.createdAt} className="text-xs text-muted-foreground">
                  {commentDate.format(new Date(comment.createdAt))}
                </time>
              </div>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{comment.content}</p>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || (data?.meta.totalPages ?? 0) > 1) && (
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" disabled={page === 1 || comments.isFetching} onClick={() => setPage(page - 1)}>Mới hơn</Button>
          <span aria-live="polite" className="text-xs text-muted-foreground">Trang {page}</span>
          <Button type="button" size="sm" variant="outline" disabled={!data || page >= data.meta.totalPages || comments.isFetching} onClick={() => setPage(page + 1)}>Cũ hơn</Button>
        </div>
      )}
    </section>
  );
}
