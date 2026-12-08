import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowUpRight, Columns3, FolderKanban, GitFork, LoaderCircle, Plus, Search } from "lucide-react";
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
              <Button type="button" variant="outline" className="rounded-none" disabled={busy} onClick={() => onShowCreateGroup(false)}>Hủy</Button>
              <Button type="submit" className="rounded-none" disabled={busy || !groupName.trim()}>
                {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} Tạo dự án
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <header className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Dự án của bạn</h1>
            {groups.length > 0 && (
              <span className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground" aria-live="polite">
                {query ? `${visibleGroups.length} / ${groups.length}` : groups.length} dự án
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">Quản lý không gian làm việc và dự án của nhóm.</p>
        </div>
        <Button
          type="button"
          className="rounded-none"
          aria-haspopup="dialog"
          onClick={(event) => openCreateGroup(event)}
          disabled={busy || loading || Boolean(listError)}
        >
          <Plus aria-hidden="true" />
          Tạo dự án
        </Button>
      </header>

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,20rem)]">
        <section aria-label="Danh sách dự án" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                aria-label="Tìm dự án"
                placeholder="Tìm dự án…"
                className="pl-9"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </div>
            {groups.length > 0 && (
              <span className="text-sm text-muted-foreground">
                {query ? `${visibleGroups.length} / ${groups.length} dự án` : `${groups.length} dự án`}
              </span>
            )}
          </div>

          {loading ? <ProjectCardsLoading /> : listError ? (
            <div className="grid justify-items-start gap-3 rounded-xl border border-border bg-card p-5">
              <p role="alert" className="text-sm text-destructive">{listError}</p>
              <Button type="button" variant="outline" className="rounded-none" onClick={onRetry}>Thử lại</Button>
            </div>
          ) : visibleGroups.length > 0 ? (
            <ul className="space-y-3">
              {visibleGroups.map((group) => (
                <li key={group.id}>
                  <button
                    type="button"
                    onClick={() => onSelectGroup(group.id)}
                    className="dashboard-project-card group flex w-full items-center gap-4 rounded-none border border-border bg-card p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="dashboard-project-card-icon grid size-11 shrink-0 place-items-center rounded-xl border border-primary/10 bg-accent text-brand-text">
                      <FolderKanban className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="block text-base font-semibold leading-5 [overflow-wrap:anywhere]">{group.name}</span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{roleName[group.role]}</span>
                      </span>
                      {group.description && (
                        <span className="mt-1 block line-clamp-2 text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                          {group.description}
                        </span>
                      )}
                      {group.githubRepositoryName && (
                        <span className="mt-2 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                          <GitFork className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{group.githubRepositoryName}</span>
                        </span>
                      )}
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-text" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : groups.length > 0 ? (
            <div role="status" className="grid justify-items-center rounded-xl border border-dashed border-border bg-card px-5 py-10 text-center">
              <Search className="mb-3 size-6 text-muted-foreground" aria-hidden="true" />
              <p className="font-medium">Không tìm thấy dự án phù hợp</p>
              <Button type="button" variant="outline" className="mt-4 rounded-none" onClick={() => onSearchChange("")}>Xóa tìm kiếm</Button>
            </div>
          ) : (
            <div className="grid min-h-56 justify-items-center content-center rounded-xl border border-dashed border-border bg-card px-5 py-10 text-center">
              <span className="mb-3 grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
                <FolderKanban className="size-6" aria-hidden="true" />
              </span>
              <p className="font-semibold">Bạn chưa có dự án nào</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">Tạo dự án đầu tiên để bắt đầu sắp xếp công việc cùng nhóm.</p>
            </div>
          )}
        </section>

        <section aria-labelledby="board-templates-heading" className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <header className="border-b border-border bg-muted/30 px-4 py-4">
            <h2 id="board-templates-heading" className="font-semibold tracking-tight">Tạo từ mẫu</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Bắt đầu nhanh với cấu trúc có sẵn.</p>
          </header>
          <ul className="divide-y divide-border">
            {templates.map((item) => (
              <li key={item.id}>
                <Button
                  type="button"
                  variant="ghost"
                  aria-haspopup="dialog"
                  disabled={busy || loading || Boolean(listError)}
                  onClick={(event) => openCreateGroup(event, item)}
                  className="dashboard-template-card h-auto min-h-16 w-full justify-start gap-3 rounded-none px-4 py-3 text-left whitespace-normal focus-visible:ring-inset disabled:opacity-60"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground group-hover:bg-accent group-hover:text-accent-foreground">
                    <Columns3 className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{item.name}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{item.columns.length} cột</span>
                  </span>
                  <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>

    </div>
  );
}
