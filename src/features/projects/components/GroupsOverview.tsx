import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowUpRight, CircleAlert, FolderKanban, GitFork, LoaderCircle, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NotificationBox } from "@/components/ui/notification-box";
import type { Group } from "../types/index";
import { useGitHubInvitationCallback } from "../hooks/useProjectGitHubSetup";
import ProjectDescriptionField from "./ProjectDescriptionField";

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
  onCreateGroup: (event: FormEvent<HTMLFormElement>, description: string) => void;
  onSelectGroup: (id: string, initialTab?: "members") => void;
};

export default function GroupsOverview({
  groups, search, onSearchChange, roleName, busy, groupName, showCreateGroup, portalContainer, error,
  loading = false, listError, onRetry,
  onGroupNameChange, onShowCreateGroup, onCreateGroup, onSelectGroup,
}: GroupsOverviewProps) {
  const [description, setDescription] = useState("");
  useGitHubInvitationCallback((projectId) => onSelectGroup(projectId, "members"));
  const opener = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const query = search.trim().toLocaleLowerCase("vi");
  const visibleGroups = groups.filter(({ name, description, githubRepositoryName }) =>
    [name, description, githubRepositoryName].some((value) => value?.toLocaleLowerCase("vi").includes(query)),
  );

  function openCreateGroup(event: MouseEvent<HTMLButtonElement>) {
    opener.current = event.currentTarget;
    onShowCreateGroup(true);
  }

  return (
    <div className="mx-auto w-full px-4 text-foreground lg:max-w-6xl">
      <Dialog open={showCreateGroup} onOpenChange={(open) => { if (!busy) onShowCreateGroup(open); }}>
        <DialogContent
          portalContainer={portalContainer}
          showCloseButton
          className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto rounded-none border border-border bg-card p-4 text-card-foreground shadow-lg sm:max-w-xl sm:p-5"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
        >
          <div className="border-b border-border pb-4 pr-10">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Tạo bảng trắng
            </DialogTitle>
            <DialogDescription className="mt-1.5">
              Bắt đầu với bảng trống và tự thêm các cột của bạn.
            </DialogDescription>
          </div>
          <form onSubmit={(event) => onCreateGroup(event, description)} className="grid gap-5">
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
                className="h-11 text-base sm:h-9 sm:text-sm"
              />
            </div>
            <ProjectDescriptionField value={description} onChange={setDescription} disabled={busy} />
            {error && <NotificationBox tone="error" message={error} dismissible={false} squareCorners />}
            <DialogFooter className="flex-row border-t border-border pt-4 [&>button]:min-h-11 [&>button]:flex-1 sm:[&>button]:min-h-9 sm:[&>button]:flex-none">
              <Button type="button" variant="outline" disabled={busy} onClick={() => onShowCreateGroup(false)}>Hủy</Button>
              <Button type="submit" disabled={busy || !groupName.trim()}>
                {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} Tạo dự án
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <header className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="shrink-0 text-xl font-semibold tracking-tight">Dự án của bạn</h1>
        <div className="relative min-w-0 w-full flex-1 basis-full sm:basis-auto sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            ref={searchInput}
            type="search"
            aria-label="Tìm dự án"
            placeholder="Tìm dự án…"
            className="h-10 rounded-none border-border bg-card pl-9 text-sm"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
        {!loading && !listError && (
          <p role="status" className="shrink-0 text-sm tabular-nums text-muted-foreground">
            {query && groups.length > 0 ? `${visibleGroups.length} / ${groups.length}` : `${groups.length} dự án`}
          </p>
        )}
        <Button
          type="button"
          size="lg"
          className="min-h-10 shrink-0 px-3"
          aria-haspopup="dialog"
          onClick={openCreateGroup}
          disabled={busy || loading || Boolean(listError)}
        >
          <Plus aria-hidden="true" />
          Tạo bảng trắng
        </Button>
      </header>

      {loading ? null : listError ? (
        <div className="grid max-w-2xl grid-cols-[auto_minmax(0,1fr)] items-start gap-3 border border-border bg-card p-4">
          <span aria-hidden="true" className="grid size-9 place-items-center bg-status-overdue-muted text-status-overdue-foreground">
            <CircleAlert className="size-5" />
          </span>
          <div className="grid justify-items-start gap-2">
            <div>
              <p className="font-semibold">Không tải được dự án</p>
              <p role="alert" className="mt-1 text-sm text-muted-foreground">{listError}</p>
            </div>
            <Button type="button" size="sm" variant="outline" className="min-h-10" onClick={onRetry}>Thử lại</Button>
          </div>
        </div>
      ) : visibleGroups.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleGroups.map((group) => (
            <li key={group.id}>
              <button
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className="dashboard-project-card group flex h-full min-h-44 w-full flex-col items-start justify-between gap-3 border border-border bg-card p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex w-full items-start justify-between gap-3">
                  <span className="dashboard-project-card-icon grid size-9 shrink-0 place-items-center border border-primary/10 bg-accent text-brand-text">
                    <FolderKanban className="size-4" aria-hidden="true" />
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
                  <span className="border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    {roleName[group.role]}
                  </span>
                  <span className="text-xs font-medium text-brand-text">Mở dự án</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : groups.length > 0 ? (
        <div role="status" className="border border-dashed border-border bg-card px-5 py-8 text-center">
          <Search className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">Không tìm thấy dự án phù hợp</p>
          <Button type="button" variant="outline" className="mt-4" onClick={() => {
            onSearchChange("");
            searchInput.current?.focus();
          }}>Xóa tìm kiếm</Button>
        </div>
      ) : (
        <div className="border border-dashed border-border bg-card px-5 py-8 text-center">
          <p className="font-medium">Bạn chưa có dự án nào</p>
          <p className="mt-1 text-sm text-muted-foreground">Tạo dự án đầu tiên để bắt đầu sắp xếp công việc cùng nhóm.</p>
        </div>
      )}
    </div>
  );
}
