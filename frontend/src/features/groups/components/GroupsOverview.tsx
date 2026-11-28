import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { GitFork, LoaderCircle, Plus, Search } from "lucide-react";
import type { KanbanTemplate } from "@shared/contracts";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { NotificationBox } from "@/shared/components/ui/notification-box";
import type { Group } from "../types";
import { useGitHubInvitationCallback } from "../hooks/useProjectGitHubSetup";
import ProjectDescriptionField from "./ProjectDescriptionField";

const templates: readonly { id: KanbanTemplate; name: string; columns: readonly string[] }[] = [
  { id: "blank", name: "Bảng trắng", columns: [] },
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
  onGroupNameChange: (name: string) => void;
  onShowCreateGroup: (show: boolean) => void;
  onCreateGroup: (event: FormEvent<HTMLFormElement>, description: string, template: KanbanTemplate) => void;
  onSelectGroup: (id: string, initialTab?: "members") => void;
};

export default function GroupsOverview({
  groups, search, onSearchChange, roleName, busy, groupName, showCreateGroup, portalContainer, error,
  onGroupNameChange, onShowCreateGroup, onCreateGroup, onSelectGroup,
}: GroupsOverviewProps) {
  const [description, setDescription] = useState("");
  const [template, setTemplate] = useState(templates[0]);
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
    <div className="mx-auto max-w-6xl text-foreground">
      <Dialog open={showCreateGroup} onOpenChange={(open) => { if (!busy) onShowCreateGroup(open); }}>
        <DialogContent
          portalContainer={portalContainer}
          showCloseButton
          className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto rounded-md border border-border bg-card p-4 text-card-foreground shadow-lg sm:max-w-xl sm:p-5"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
        >
          <div className="border-b border-border pb-4 pr-10">
            <DialogTitle className="text-lg font-semibold tracking-tight">Tạo dự án mới</DialogTitle>
            <p className="mt-1.5 text-sm text-muted-foreground">Thiết lập thông tin cơ bản cho không gian làm việc.</p>
          </div>
          <form onSubmit={(event) => onCreateGroup(event, description, template.id)} className="grid gap-5">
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
            <div className="grid gap-2">
              <label htmlFor="project-template" className="font-semibold">Mẫu bảng Kanban</label>
              <select id="project-template" value={template.id} onChange={({ target }) => {
                const selected = templates.find(({ id }) => id === target.value);
                if (selected) setTemplate(selected);
              }} disabled={busy} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
                {templates.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
              <div aria-live="polite" className="text-sm text-muted-foreground">
                {template.columns.length ? (
                  <ol aria-label="Các cột sẽ được tạo" className="flex flex-wrap gap-1.5">
                    {template.columns.map((column) => <li key={column} className="rounded border border-border bg-muted/40 px-2 py-1">{column}</li>)}
                  </ol>
                ) : <p>Bạn có thể tự thêm cột sau khi tạo dự án.</p>}
              </div>
            </div>
            {error && <NotificationBox tone="error" message={error} dismissible={false} />}
            <DialogFooter className="border-t border-border pt-4">
              <Button type="button" variant="outline" disabled={busy} className="rounded-lg" onClick={() => onShowCreateGroup(false)}>Hủy</Button>
              <Button type="submit" disabled={busy || !groupName.trim()}>
                {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />} Tạo dự án
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Dự án của bạn</h1>
          {groups.length > 0 && (
            <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
              {query ? `${visibleGroups.length} / ${groups.length}` : groups.length} dự án
            </p>
          )}
        </div>
        <Button
          type="button"
          aria-haspopup="dialog"
          onClick={openCreateGroup}
          disabled={busy}
        >
          <Plus aria-hidden="true" />
          Tạo dự án
        </Button>
      </div>

      {visibleGroups.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleGroups.map((group) => (
            <li key={group.id}>
              <button
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className="group flex min-h-36 w-full flex-col items-start justify-between gap-3 rounded-md border border-border bg-card p-4 text-left transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="min-w-0">
                  <span className="block line-clamp-2 font-semibold leading-5 [overflow-wrap:anywhere]">{group.name}</span>
                  {group.githubRepositoryName && (
                    <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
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
                <span className="rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                  {roleName[group.role]}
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

    </div>
  );
}
