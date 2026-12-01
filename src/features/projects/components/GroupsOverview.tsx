import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowUpRight, FolderKanban, GitFork, LoaderCircle, Plus, Search } from "lucide-react";
import type { KanbanTemplate } from "@/types/api-contracts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NotificationBox } from "@/components/ui/notification-box";
import { ProjectCardsLoading } from "@/components/ui/loading-skeleton";
import type { Group } from "../types/index";
import { useGitHubInvitationCallback } from "../hooks/useProjectGitHubSetup";
import ProjectDescriptionField from "./ProjectDescriptionField";

type BoardTemplate = {
  id: Exclude<KanbanTemplate, "blank">;
  name: string;
  columns: readonly string[];
};

const templates: readonly BoardTemplate[] = [
  { id: "personal", name: "Công việc cá nhân", columns: ["Cần làm", "Đang làm", "Hoàn thành"] },
  { id: "software", name: "Phát triển phần mềm", columns: ["Backlog", "Sẵn sàng", "Đang làm", "Chờ review", "Hoàn thành"] },
  { id: "content", name: "Sản xuất nội dung", columns: ["Ý tưởng", "Đang soạn", "Duyệt nội dung", "Đã lên lịch", "Đã xuất bản"] },
  { id: "operations", name: "Vận hành và hỗ trợ", columns: ["Tiếp nhận", "Đang xử lý", "Chờ phản hồi", "Đã xử lý"] },
];

type GroupsOverviewProps = {
  groups: Group[];
  search: string;
  onSearchChange: (search: string) => void;
  roleName: Record<Group["role"], string>;
  busy: boolean;
  groupName: string;
  showCreateGroup: boolean;
  portalContainer: HTMLElement | null;
  error: string;
  loading?: boolean;
  listError?: string;
  onRetry?: () => void;
  onGroupNameChange: (name: string) => void;
  onShowCreateGroup: (show: boolean) => void;
  onCreateGroup: (event: FormEvent<HTMLFormElement>, description: string, template: KanbanTemplate) => void;
  onSelectGroup: (id: string, initialTab?: "members") => void;
};

export default function GroupsOverview({
  groups, search, onSearchChange, roleName, busy, groupName, showCreateGroup, portalContainer, error,
  loading = false, listError, onRetry,
  onGroupNameChange, onShowCreateGroup, onCreateGroup, onSelectGroup,
}: GroupsOverviewProps) {
  const [description, setDescription] = useState("");
  const [template, setTemplate] = useState<BoardTemplate | null>(null);
  useGitHubInvitationCallback((projectId) => onSelectGroup(projectId, "members"));
  const opener = useRef<HTMLButtonElement>(null);
  const query = search.trim().toLocaleLowerCase("vi");
  const visibleGroups = groups.filter(({ name, description, githubRepositoryName }) =>
    [name, description, githubRepositoryName].some((value) => value?.toLocaleLowerCase("vi").includes(query)),
  );

  function openCreateGroup(event: MouseEvent<HTMLButtonElement>, selectedTemplate: BoardTemplate | null = null) {
    opener.current = event.currentTarget;
    setTemplate(selectedTemplate);
    onShowCreateGroup(true);
  }

  return (
    <div className="mx-auto max-w-6xl text-foreground">
      <Dialog open={showCreateGroup} onOpenChange={(open) => { if (!busy) onShowCreateGroup(open); }}>
        <DialogContent
          portalContainer={portalContainer}
          showCloseButton
          className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto rounded-xl border border-border bg-card p-4 text-card-foreground shadow-lg sm:max-w-xl sm:p-5"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
        >
          <div className="border-b border-border pb-4 pr-10">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {template ? "Tạo dự án từ mẫu" : "Tạo bảng trắng"}
            </DialogTitle>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {template ? template.name : "Bắt đầu với bảng trống và tự thêm các cột của bạn."}
            </p>
          </div>
          <form onSubmit={(event) => onCreateGroup(event, description, template?.id ?? "blank")} className="grid gap-5">
            <div className="grid gap-2">
              <label htmlFor="project-name" className="font-semibold">Tên dự án</label>
              <Input
                id="project-name"
                value={groupName}
                onChange={(event) => onGroupNameChange(event.target.value)}
                maxLength={100}
                required
                autoFocus
                disabled={busy}
                placeholder="Ví dụ: Website ra mắt"
              />
            </div>
            <ProjectDescriptionField value={description} onChange={setDescription} disabled={busy} />
            {template && (
              <div className="grid gap-2">
                <p className="text-sm font-semibold">Các cột sẽ được tạo</p>
                <ol className="flex flex-wrap gap-1.5 text-sm text-muted-foreground">
                  {template.columns.map((column) => <li key={column} className="rounded border border-border bg-muted/40 px-2 py-1">{column}</li>)}
                </ol>
              </div>
            )}
            {error && <NotificationBox tone="error" message={error} dismissible={false} />}
            <DialogFooter className="border-t border-border pt-4">
              <Button type="button" variant="outline" disabled={busy} onClick={() => onShowCreateGroup(false)}>Hủy</Button>
              <Button type="submit" disabled={busy || !groupName.trim()}>
                {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} Tạo dự án
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-brand-text uppercase">Không gian làm việc</p>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-3xl font-semibold tracking-tight">Dự án của bạn</h1>
            {groups.length > 0 && (
              <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
                {query ? `${visibleGroups.length} / ${groups.length}` : groups.length} dự án
              </p>
            )}
          </div>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">Tập trung bảng, công việc và nhóm của bạn tại một nơi.</p>
        </div>
        <Button
          type="button"
          aria-haspopup="dialog"
          onClick={(event) => openCreateGroup(event)}
          disabled={busy || loading || Boolean(listError)}
        >
          <Plus aria-hidden="true" />
          Tạo bảng trắng
        </Button>
      </header>

      {loading ? <ProjectCardsLoading /> : listError ? (
        <div className="grid justify-items-start gap-3 rounded-md border border-border bg-card p-4">
          <p role="alert" className="text-sm text-destructive">{listError}</p>
          <Button type="button" variant="outline" onClick={onRetry}>Thử lại</Button>
        </div>
      ) : visibleGroups.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleGroups.map((group) => (
            <li key={group.id}>
              <button
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className="dashboard-project-card group flex min-h-48 w-full flex-col items-start justify-between gap-4 rounded-lg border border-border bg-card p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex w-full items-start justify-between gap-3">
                  <span className="dashboard-project-card-icon grid size-10 shrink-0 place-items-center rounded-lg border border-primary/10 bg-accent text-brand-text">
                    <FolderKanban className="size-5" aria-hidden="true" />
                  </span>
                  <ArrowUpRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-text" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block line-clamp-2 text-base font-semibold leading-5 [overflow-wrap:anywhere]">{group.name}</span>
                  {group.githubRepositoryName && (
                    <span className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <GitFork className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{group.githubRepositoryName}</span>
                    </span>
                  )}
                  {group.description && (
                    <span className="mt-2 block line-clamp-2 text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                      {group.description}
                    </span>
                  )}
                </span>
                <span className="flex w-full items-center justify-between border-t border-border/80 pt-3">
                  <span className="rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    {roleName[group.role]}
                  </span>
                  <span className="text-xs font-medium text-brand-text">Mở dự án</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : groups.length > 0 ? (
        <div role="status" className="rounded-md border border-dashed border-border bg-card px-5 py-8 text-center">
          <Search className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">Không tìm thấy dự án phù hợp</p>
          <Button type="button" variant="outline" className="mt-4" onClick={() => onSearchChange("")}>Xóa tìm kiếm</Button>
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border bg-card px-5 py-8 text-center">
          <p className="font-medium">Bạn chưa có dự án nào</p>
          <p className="mt-1 text-sm text-muted-foreground">Tạo dự án đầu tiên để bắt đầu sắp xếp công việc cùng nhóm.</p>
        </div>
      )}

      <section aria-labelledby="board-templates-heading" className="mt-10 border-t border-border pt-6">
        <header className="mb-4">
          <h2 id="board-templates-heading" className="text-lg font-semibold tracking-tight">Bắt đầu nhanh với mẫu</h2>
          <p className="mt-1 text-sm text-muted-foreground">Chọn cấu trúc phù hợp, bạn có thể tùy chỉnh sau.</p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {templates.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-haspopup="dialog"
                disabled={busy || loading || Boolean(listError)}
                onClick={(event) => openCreateGroup(event, item)}
                className="dashboard-template-card group grid h-full w-full gap-3 rounded-lg border border-border bg-card p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
              >
                <span aria-hidden="true" className="dashboard-template-preview flex min-h-16 items-start gap-1.5 rounded-md border border-border bg-muted/45 p-2">
                  {item.columns.map((column) => (
                    <span key={column} className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-sm border border-border bg-card p-1.5">
                      <span className="h-1 w-3/4 rounded-full bg-primary/35" />
                      <span className="h-2 rounded-sm bg-muted" />
                    </span>
                  ))}
                </span>
                <span className="flex items-start justify-between gap-2 text-sm font-semibold">
                  {item.name}
                  <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                </span>
                <span className="text-xs leading-5 text-muted-foreground">{item.columns.join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

    </div>
  );
}
