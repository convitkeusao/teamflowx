import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { queryErrorMessage } from "@/lib/base-api";
import {
  useAddChecklistItemMutation,
  useDeleteChecklistItemMutation,
  useGetTaskChecklistQuery,
  useUpdateChecklistItemMutation,
} from "../api/kanban-query";

export default function TaskChecklist({ taskId, canEdit }: { taskId: string; canEdit: boolean }) {
  const checklist = useGetTaskChecklistQuery(taskId, { refetchOnMountOrArgChange: 30 });
  const [addItem, adding] = useAddChecklistItemMutation();
  const [updateItem, updating] = useUpdateChecklistItemMutation();
  const [deleteItem, deleting] = useDeleteChecklistItemMutation();
  const [content, setContent] = useState("");
  const [edit, setEdit] = useState<{ id: string; content: string } | null>(null);
  const [error, setError] = useState("");
  const data = checklist.currentData;
  const busy = checklist.isFetching || adding.isLoading || updating.isLoading || deleting.isLoading;

  async function save(operation: () => Promise<unknown>) {
    if (!canEdit || busy) return false;
    setError("");
    try {
      await operation();
      return true;
    } catch (cause) {
      setError(queryErrorMessage(cause));
      return false;
    }
  }

  return (
    <section aria-labelledby="task-checklist-heading" className="grid min-w-0 gap-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="task-checklist-heading" className="text-lg font-semibold">Danh sách kiểm tra</h3>
        {data && <span className="text-sm text-muted-foreground" role="status">{data.completedItems}/{data.totalItems} đã xong</span>}
      </div>
      {data && data.totalItems > 0 && (
        <progress aria-label="Tiến độ checklist" className="h-2 w-full accent-neutral-800 dark:accent-neutral-200" value={data.progress} max={100} />
      )}
      {checklist.isFetching && !data && <LoadingRows label="Đang tải danh sách kiểm tra…" rows={3} compact />}
      {checklist.isError && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-destructive">{queryErrorMessage(checklist.error)}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => void checklist.refetch()}>Tải lại</Button>
        </div>
      )}
      {data?.items.length === 0 && <p className="text-sm text-muted-foreground">Chưa có mục nào.</p>}
      {data && data.items.length > 0 && (
        <ul className="grid gap-1">
          {data.items.map((item) => (
            <li key={item.id} className="min-w-0 rounded-md border border-border px-2 py-1">
              {canEdit && edit?.id === item.id ? (
                <form
                  className="flex flex-wrap items-center gap-2"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const nextContent = edit.content.trim();
                    if (!nextContent || nextContent === item.content) return;
                    if (await save(() => updateItem({ taskId, itemId: item.id, changes: { content: nextContent } }).unwrap())) setEdit(null);
                  }}
                >
                  <Input aria-label="Sửa mục checklist" autoFocus value={edit.content} maxLength={500} className="min-w-36 flex-1" disabled={busy} onChange={(event) => setEdit({ id: item.id, content: event.target.value })} />
                  <Button type="button" variant="ghost" size="sm" onClick={() => setEdit(null)}>Hủy</Button>
                  <Button type="submit" size="sm" disabled={busy || !edit.content.trim() || edit.content.trim() === item.content}>Lưu</Button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <label className="flex min-w-0 flex-1 items-start gap-2 py-2">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-neutral-800 dark:accent-neutral-200"
                      checked={item.isCompleted}
                      disabled={!canEdit || busy}
                      onChange={(event) => {
                        const isCompleted = event.target.checked;
                        void save(() => updateItem({ taskId, itemId: item.id, changes: { isCompleted } }).unwrap());
                      }}
                    />
                    <span className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${item.isCompleted ? "text-muted-foreground line-through" : ""}`}>{item.content}</span>
                  </label>
                  {canEdit && (
                    <>
                      <Button type="button" size="icon-sm" variant="ghost" title="Sửa mục" aria-label={`Sửa mục ${item.content}`} disabled={busy} onClick={() => setEdit({ id: item.id, content: item.content })}>
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button type="button" size="icon-sm" variant="ghost" className="text-destructive" title="Xóa mục" aria-label={`Xóa mục ${item.content}`} disabled={busy} onClick={() => void save(() => deleteItem({ taskId, itemId: item.id }).unwrap())}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {canEdit && data && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!content.trim()) return;
            if (await save(() => addItem({ taskId, content: content.trim() }).unwrap())) setContent("");
          }}
        >
          <Input aria-label="Nội dung mục checklist mới" placeholder="Thêm mục checklist…" maxLength={500} className="min-w-36 flex-1" value={content} disabled={busy} onChange={(event) => setContent(event.target.value)} />
          <Button type="submit" size="sm" variant="outline" disabled={busy || !content.trim()}>
            <Plus aria-hidden="true" /> {adding.isLoading ? "Đang thêm…" : "Thêm mục"}
          </Button>
        </form>
      )}
    </section>
  );
}
