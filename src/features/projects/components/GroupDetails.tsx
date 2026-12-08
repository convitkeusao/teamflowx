import { Pencil } from "lucide-react";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { lazy, Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { GroupsState } from "../hooks/useGroups";
import { groupsApi } from "../api/groups-api";
import type { Group } from "../types/index";
import { GroupBoards } from "@/features/board";
import { loadGroupMembers, loadGroupTags } from "@/features/members";
import { loadProjectActivity } from "@/features/activity";
import { loadProjectOverview } from "@/features/dashboard";
import ProjectDescriptionField from "./ProjectDescriptionField";

const GroupMembers = lazy(loadGroupMembers);
const GroupTags = lazy(loadGroupTags);
const GroupMembershipSettings = lazy(() => import("./GroupMembershipSettings"));
const ProjectActivity = lazy(loadProjectActivity);
const ProjectOverview = lazy(loadProjectOverview);

export default function GroupDetails({
  groupState,
  selectedGroup,
}: {
  groupState: GroupsState;
  selectedGroup: Group;
}) {
  const {
    loadingGroup,
    tab,
    setRenameValue,
    setError,
    renameValue,
    isManager,
    runMutation,
    setGroups,
    busy,
  } = groupState;
  const [descriptionValue, setDescriptionValue] = useState("");
  const name = renameValue?.trim();
  const description = descriptionValue.trim() || null;
  const currentDescription = selectedGroup.description ?? null;
  const hasChanges = name !== selectedGroup.name || description !== currentDescription;

  return (
    <div className={tab === "boards" ? "flex min-w-0 flex-1 flex-col" : `mx-auto w-full max-w-6xl text-foreground ${tab === "activity" ? "flex h-full min-h-0 flex-col" : ""}`}>
      {tab === "settings" && (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Cài đặt dự án</h1>

          {isManager && renameValue === null && (
            <Button
              type="button"
              variant="outline"
              className="px-3"
              onClick={() => {
                setRenameValue(selectedGroup.name);
                setDescriptionValue(currentDescription ?? "");
                setError("");
              }}
            >
              <Pencil className="size-4" aria-hidden="true" />
              Chỉnh sửa thông tin
            </Button>
          )}
        </header>
      )}

      {tab === "settings" && renameValue === null && (
        <section className="mb-5 rounded-md border border-border bg-card p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Thông tin dự án</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Tên và mô tả hiển thị trong không gian làm việc.
              </p>
            </div>
          </div>
          <dl className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
            {selectedGroup.githubRepositoryName && (
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Kho mã GitHub</dt>
                <dd className="mt-1.5 break-words">
                  <a href={`https://github.com/${selectedGroup.githubRepositoryName}`} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    {selectedGroup.githubRepositoryName}
                  </a>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Tên dự án</dt>
              <dd className="mt-1.5 break-words font-semibold">{selectedGroup.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Mô tả</dt>
              <dd className="mt-1.5 whitespace-pre-wrap break-words leading-5 text-foreground">
                {currentDescription ?? "Chưa có mô tả."}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {tab === "settings" && renameValue !== null && isManager && (
        <form
          className="mb-5 grid gap-4 rounded-md border border-border bg-card p-4 sm:p-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!name || !hasChanges || busy) return;
            const saved = await runMutation(
              async () => {
                const updated = await groupsApi.update(selectedGroup.id, {
                  ...(name !== selectedGroup.name ? { name } : {}),
                  ...(description !== currentDescription ? { description } : {}),
                });
                setGroups((current) =>
                  current.map((group) =>
                    group.id === selectedGroup.id ? { ...group, ...updated } : group,
                  ),
                );
              },
              "Đã cập nhật thông tin dự án.",
            );
            if (saved) setRenameValue(null);
          }}
        >
          <div>
            <h2 className="text-base font-semibold">Chỉnh sửa thông tin</h2>
            <p className="mt-1 text-sm text-muted-foreground">Cập nhật tên và mô tả dự án.</p>
          </div>
          <label className="grid gap-2 font-semibold" htmlFor="project-settings-name">
            Tên dự án
            <Input
              id="project-settings-name"
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              maxLength={100}
              required
              autoFocus
              disabled={busy}
            />
          </label>
          <ProjectDescriptionField value={descriptionValue} onChange={setDescriptionValue} disabled={busy} />
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setRenameValue(null)}>Hủy</Button>
            <Button type="submit" disabled={busy || !name || !hasChanges}>Lưu thay đổi</Button>
          </div>
        </form>
      )}

      <div hidden={tab !== "boards"} className={tab === "boards" ? "flex min-w-0 flex-1 flex-col" : undefined}>
        <GroupBoards
          key={selectedGroup.id}
          groupId={selectedGroup.id}
          canEdit={selectedGroup.role !== "VIEWER"}
          canDelete={isManager}
          requireTaskReview={selectedGroup.requireTaskReview}
        />
      </div>

      <Suspense fallback={<LoadingRows label="Đang tải nội dung dự án…" />}>
        {tab === "boards" ? null : tab === "overview" ? (
          <ProjectOverview key={selectedGroup.id} projectId={selectedGroup.id} members={groupState.members} membersLoading={groupState.membersLoading} />
        ) : tab === "activity" ? (
          <ProjectActivity
            key={selectedGroup.id}
            projectId={selectedGroup.id}
            canEdit={selectedGroup.role !== "VIEWER"}
            canDelete={isManager}
            requireTaskReview={selectedGroup.requireTaskReview}
          />
        ) : tab === "settings" ? (
          <GroupMembershipSettings
            selectedGroup={selectedGroup}
            isOwner={groupState.isOwner}
            busy={busy}
            performGroupAction={groupState.performGroupAction}
            groups={groupState.groups}
            setGroups={setGroups}
          />
        ) : (tab === "members" ? loadingGroup : groupState.loadingTags) ? (
          <LoadingRows label={tab === "members" ? "Đang tải thành viên…" : "Đang tải nhãn thành viên…"} />
        ) : (tab === "members" ? groupState.membersError : groupState.tagsError) ? (
          <div className="grid justify-items-start gap-3 rounded-md border border-border bg-card p-4">
            <p role="alert" className="text-sm text-destructive">{tab === "members" ? groupState.membersError : groupState.tagsError}</p>
            <Button type="button" variant="outline" onClick={tab === "members" ? groupState.retryMembers : groupState.retryTags}>Thử lại</Button>
          </div>
        ) : tab === "members" ? (
          <GroupMembers
            selectedGroup={selectedGroup}
            search={groupState.search}
            setSearch={groupState.setSearch}
            tagFilter={groupState.tagFilter}
            setTagFilter={groupState.setTagFilter}
            tags={groupState.tags}
            filteredMembers={groupState.filteredMembers}
            isOwner={groupState.isOwner}
            isManager={groupState.isManager}
            busy={groupState.busy}
            runMutation={groupState.runMutation}
            editingMemberId={groupState.editingMemberId}
            setEditingMemberId={groupState.setEditingMemberId}
            openMemberTagEditor={groupState.openMemberTagEditor}
            setGroups={groupState.setGroups}
            selectedTagIds={groupState.selectedTagIds}
            setSelectedTagIds={groupState.setSelectedTagIds}
            saveMemberTags={groupState.saveMemberTags}
            createInvitation={groupState.createInvitation}
            inviteEmail={groupState.inviteEmail}
            setInviteEmail={groupState.setInviteEmail}
            invitations={groupState.invitations}
          />
        ) : (
          <GroupTags
            key={selectedGroup.id}
            tags={groupState.tags}
            busy={busy}
            onCreate={isManager ? (name, color) => runMutation(
              () => groupsApi.createTag(selectedGroup.id, name, color),
              "Đã tạo nhãn thành viên.",
            ) : undefined}
            onViewMembers={(tagId) => {
              groupState.setSearch("");
              groupState.setTagFilter(tagId);
              groupState.setEditingMemberId(null);
              groupState.setTab("members");
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
