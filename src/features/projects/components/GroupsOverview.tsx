import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowUpRight, FolderKanban, GitFork, LoaderCircle, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NotificationBox } from "@/components/ui/notification-box";
import { ProjectCardsLoading } from "@/components/ui/loading-skeleton";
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
  const query = search.trim().toLocaleLowerCase("vi");
  const visibleGroups = groups.filter(({ name, description, githubRepositoryName }) =>
    [name, description, githubRepositoryName].some((value) => value?.toLocaleLowerCase("vi").includes(query)),
  );

  function openCreateGroup(event: MouseEvent<HTMLButtonElement>) {
    opener.current = event.currentTarget;
    onShowCreateGroup(true);
  }

  return (
    <div className="min-w-0 text-foreground">
      <Dialog open={showCreateGroup} onOpenChange={(open) => { if (!busy) onShowCreateGroup(open); }}>
        <DialogContent
          portalContainer={portalContainer}
          showCloseButton
          className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto rounded-none border border-border bg-card p-4 text-card-foreground shadow-lg [&_[data-slot=dialog-close]]:rounded-none sm:max-w-xl sm:p-5"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
        >
          <div className="border-b border-border pb-4 pr-10">
            <DialogTitle className="text-lg font-semibold tracking-tight">Tạo dự án</DialogTitle>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Tạo bảng trống và tự thêm các cột bạn cần.
            </p>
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
                className="rounded-none"
              />
            </div>
            <ProjectDescriptionField value={description} onChange={setDescription} disabled={busy} />
            {error && <NotificationBox tone="error" message={error} dismissible={false} squareCorners />}
            <DialogFooter className="border-t border-border pt-4">
              <Button type="button" variant="outline" className="rounded-none" disabled={busy} onClick={() => onShowCreateGroup(false)}>Hủy</Button>
              <Button type="submit" className="rounded-none" disabled={busy || !groupName.trim()}>
                {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} Tạo dự án
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dự án của bạn</h1>
          <p className="mt-1 text-sm text-muted-foreground">Không gian làm việc của nhóm bạn.</p>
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

      <section aria-label="Danh sách dự án" className="min-w-0">
        {groups.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                aria-label="Tìm dự án"
                placeholder="Tìm dự án…"
                className="rounded-none pl-9"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </div>
            <span className="text-sm text-muted-foreground">
              {query ? `${visibleGroups.length} / ${groups.length} dự án` : `${groups.length} dự án`}
            </span>
          </div>
        )}

        {loading ? <ProjectCardsLoading /> : listError ? (
          <div className="grid justify-items-start gap-3 rounded-none border border-border bg-card p-5">
            <p role="alert" className="text-sm text-destructive">{listError}</p>
            <Button type="button" variant="outline" className="rounded-none" onClick={onRetry}>Thử lại</Button>
          </div>
        ) : visibleGroups.length > 0 ? (
          <ul className="grid items-stretch gap-3 sm:grid-cols-2">
            {visibleGroups.map((group) => (
              <li key={group.id}>
                <button
                  type="button"
                  onClick={() => onSelectGroup(group.id)}
                  className="dashboard-project-card group flex h-full min-h-40 w-full flex-col items-start rounded-none border border-border bg-card p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="flex w-full items-center justify-between">
                    <span className="grid size-10 place-items-center bg-muted text-muted-foreground">
                      <FolderKanban className="size-5" aria-hidden="true" />
                    </span>
                    <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-text" aria-hidden="true" />
                  </span>
                  <span className="mt-4 flex min-w-0 w-full flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-semibold [overflow-wrap:anywhere]">{group.name}</span>
                      <span className="text-xs text-muted-foreground">{roleName[group.role]}</span>
                    </span>
                    {group.description && (
                      <span className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                        {group.description}
                      </span>
                    )}
                    {group.githubRepositoryName && (
                      <span className="mt-2 flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
                        <GitFork className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{group.githubRepositoryName}</span>
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : groups.length > 0 ? (
          <div role="status" className="rounded-none border border-dashed border-border bg-card px-5 py-8 text-center">
            <p className="font-medium">Không tìm thấy dự án phù hợp</p>
            <Button type="button" variant="outline" className="mt-3 rounded-none" onClick={() => onSearchChange("")}>Xóa tìm kiếm</Button>
          </div>
        ) : (
          <div className="rounded-none border border-dashed border-border bg-card px-5 py-8 text-center">
            <p className="font-medium">Bạn chưa có dự án nào</p>
            <p className="mt-1 text-sm text-muted-foreground">Tạo dự án đầu tiên để bắt đầu.</p>
          </div>
        )}
      </section>
    </div>
  );
}
