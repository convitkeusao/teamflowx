import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { CircleAlert, GitFork, LoaderCircle, Plus, Search } from "lucide-react";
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

      <header className="mb-4 grid justify-items-start gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Dự án của bạn</h1>
        <div className="relative w-full min-w-0 sm:max-w-md">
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
          <p role="status" className="text-sm tabular-nums text-muted-foreground">
            {query && groups.length > 0 ? `${visibleGroups.length} / ${groups.length}` : `${groups.length} dự án`}
          </p>
        )}
        <Button
          type="button"
          size="lg"
          className="min-h-10 px-3"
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
        <ul className="divide-y divide-border border-y border-border bg-card">
          {visibleGroups.map((group) => (
            <li key={group.id}>
              <button
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className="flex w-full min-w-0 items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{group.name}</span>
                  {group.githubRepositoryName && (
                    <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                      <GitFork className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{group.githubRepositoryName}</span>
                    </span>
                  )}
                  {group.description && (
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                      {group.description}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{roleName[group.role]}</span>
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
