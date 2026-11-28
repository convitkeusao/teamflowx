import { Columns3, ImagePlus, Pencil, Upload, X } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { queryErrorMessage } from "@/shared/api/base-api";
import { Button } from "@/shared/components/ui/button";
import { DialogClose, DialogDescription, DialogTitle } from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { useSetTaskCoverMutation, useUpdateTaskDetailsMutation } from "../api/kanban-query";
import type { Task } from "../types";
import TaskCoverImage, { taskCoverPresets } from "./TaskCoverImage";

function encodeCover(canvas: HTMLCanvasElement, maxLength: number) {
  for (const quality of [0.75, 0.6, 0.45, 0.3]) {
    const image = canvas.toDataURL("image/jpeg", quality);
    if (image.length <= maxLength) return image;
  }
  throw new Error("Không thể thu nhỏ ảnh này. Hãy chọn một ảnh khác.");
}

function cropCover(bitmap: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Không thể xử lý ảnh này.");

  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const scaledWidth = bitmap.width * scale;
  const scaledHeight = bitmap.height * scale;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, (width - scaledWidth) / 2, (height - scaledHeight) / 2, scaledWidth, scaledHeight);
  return canvas;
}

async function prepareCover(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 10 MB.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    return {
      cover: encodeCover(cropCover(bitmap, 960, 288), 80_000),
      thumbnail: encodeCover(cropCover(bitmap, 256, 144), 12_000),
    };
  } finally {
    bitmap.close();
  }
}

export default function TaskCover({ task, canEdit }: {
  task: Task | undefined;
  canEdit: boolean;
}) {
  const panelId = useId();
  const upload = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [fileError, setFileError] = useState("");
  const [setCover, mutation] = useSetTaskCoverMutation();
  const [updateTask, contentUpdate] = useUpdateTaskDetailsMutation();
  const [draft, setDraft] = useState<{ title: string; description: string; originalTitle: string; originalDescription: string } | null>(null);
  const cover = task?.cover;
  const busy = preparing || mutation.isLoading;
  const overlayButton = cover ? "border-white/45 bg-black/40 text-white hover:bg-black/60 hover:text-white" : undefined;

  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task || !draft || !draft.title.trim() || contentUpdate.isLoading) return;

    const title = draft.title.trim();
    const description = draft.description.trim() ? draft.description : null;
    const changes = {
      ...(title !== draft.originalTitle && { title }),
      ...(draft.description !== draft.originalDescription && { description }),
    };
    if (!Object.keys(changes).length) {
      setDraft(null);
      return;
    }

    const result = await updateTask({ taskId: task.id, boardId: task.column.boardId, changes });
    if (result.data) setDraft(null);
  }

  async function saveCover(value: string | null, thumbnail?: string) {
    if (!task) return;
    setFileError("");
    const result = await setCover({ taskId: task.id, boardId: task.column.boardId, cover: value, thumbnail });
    if (result.data) {
      setExpanded(false);
      trigger.current?.focus();
    }
  }

  async function uploadCover(file: File) {
    mutation.reset();
    setFileError("");
    setPreparing(true);
    try {
      const prepared = await prepareCover(file);
      await saveCover(prepared.cover, prepared.thumbnail);
    } catch (cause) {
      setFileError(cause instanceof Error && cause.name === "Error" ? cause.message : "Không đọc được ảnh đã chọn.");
    } finally {
      setPreparing(false);
    }
  }

  return (
    <div className="max-h-[55dvh] min-w-0 overflow-y-auto border-b border-border bg-muted/20">
      <div className={`relative isolate grid min-w-0 grid-rows-[auto_1fr] gap-3 px-4 py-4 sm:px-6 ${cover ? "min-h-36 text-white sm:min-h-44" : ""}`}>
        {cover && (
          <>
            <TaskCoverImage cover={cover} className="pointer-events-none absolute inset-0 h-full w-full" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/35 to-black/30" />
          </>
        )}
        <div className="relative flex min-w-0 items-start justify-between gap-2">
          <DialogDescription className={`flex min-h-8 min-w-0 items-center gap-1.5 text-xs font-medium [overflow-wrap:anywhere] ${cover ? "text-white/90" : ""}`}>
            <Columns3 className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0">{task?.column.name ?? "Bảng Kanban"}</span>
            {task?.taskNumber !== undefined && <span className="shrink-0 border-s border-current/30 ps-1.5 font-mono">R-{task.taskNumber}</span>}
          </DialogDescription>
          <div className="flex shrink-0 items-center gap-1.5">
            {task && canEdit && !draft && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={`max-sm:w-8 max-sm:px-0 ${overlayButton ?? ""}`}
                onClick={() => {
                  contentUpdate.reset();
                  const description = task.description ?? "";
                  setDraft({ title: task.title, description, originalTitle: task.title, originalDescription: description });
                }}
              >
                <Pencil aria-hidden="true" /> <span className="sr-only sm:not-sr-only">Sửa nội dung</span>
              </Button>
            )}
            {task && canEdit && (
              <Button
                ref={trigger}
                type="button"
                size="sm"
                variant="outline"
                className={`max-sm:w-8 max-sm:px-0 ${overlayButton ?? ""}`}
                aria-expanded={expanded}
                aria-controls={expanded ? panelId : undefined}
                aria-disabled={busy}
                onClick={() => { if (!busy) { setExpanded((open) => !open); setFileError(""); mutation.reset(); } }}
              >
                <ImagePlus aria-hidden="true" /> <span className="sr-only sm:not-sr-only">{cover ? "Đổi ảnh bìa" : "Thêm ảnh bìa"}</span>
              </Button>
            )}
            <DialogClose asChild>
              <Button type="button" size="icon-sm" variant="ghost" aria-label="Đóng chi tiết công việc" className={cover ? "bg-black/40 text-white hover:bg-black/60 hover:text-white" : undefined}>
                <X aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>
        </div>
        <div className="relative grid min-w-0 content-end gap-2">
          <DialogTitle className={draft ? "sr-only" : "text-xl leading-tight font-semibold [overflow-wrap:anywhere] sm:text-2xl"}>
            {task?.title ?? "Chi tiết công việc"}
          </DialogTitle>
          {!draft && task?.description && (
            <p tabIndex={0} className={`max-h-20 max-w-3xl overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere] ${cover ? "text-white/90" : "text-muted-foreground"}`}>
              {task.description}
            </p>
          )}
          {draft && canEdit && (
            <form onSubmit={saveContent} className="grid w-full min-w-0 gap-2">
              <Input aria-label="Tiêu đề" autoFocus required maxLength={200} value={draft.title} readOnly={contentUpdate.isLoading} className="bg-background text-foreground" onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              <textarea aria-label="Mô tả" placeholder="Thêm mô tả công việc…" rows={2} maxLength={5000} value={draft.description} readOnly={contentUpdate.isLoading} className="min-h-16 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring" onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
              {contentUpdate.error && <p role="alert" className="w-fit bg-background px-2 py-1 text-sm text-destructive">{queryErrorMessage(contentUpdate.error)}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="outline" className={overlayButton} disabled={contentUpdate.isLoading} onClick={() => setDraft(null)}>Hủy</Button>
                <Button type="submit" size="sm" disabled={contentUpdate.isLoading || !draft.title.trim()}>{contentUpdate.isLoading ? "Đang lưu…" : "Lưu nội dung"}</Button>
              </div>
            </form>
          )}
        </div>
      </div>
      {expanded && canEdit && (
        <div id={panelId} className="grid gap-2 border-t border-border bg-card p-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {taskCoverPresets.map(({ id, label, background }) => (
              <Button key={id} type="button" size="sm" variant="outline" className="text-xs" aria-pressed={cover === id} disabled={busy || cover === id} onClick={() => void saveCover(id)}>
                <span aria-hidden="true" className={`size-4 shrink-0 rounded-sm ${background}`} /> {label}
              </Button>
            ))}
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => upload.current?.click()}>
              <Upload aria-hidden="true" /> Tải ảnh lên
            </Button>
            <input
              ref={upload}
              type="file"
              hidden
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void uploadCover(file);
              }}
            />
            {cover && <Button type="button" size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => void saveCover(null)}>Gỡ ảnh bìa</Button>}
          </div>
          {busy && <p role="status" className="text-xs text-muted-foreground">Đang lưu ảnh bìa…</p>}
          {(fileError || mutation.error) && <p role="alert" className="text-sm text-destructive">{fileError || queryErrorMessage(mutation.error)}</p>}
        </div>
      )}
    </div>
  );
}
