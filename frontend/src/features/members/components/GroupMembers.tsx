import {
  Check,
  Crown,
  LoaderCircle,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { groupsApi } from "../../projects/api/groups-api";
import { roleName } from "../../projects/utils/group-display";
import { MemberAvatar, TagChip } from "../../projects/components/GroupIdentity";
import { Button } from "@/components/ui/button";
import { useConfirmation } from "@/components/ui/confirmation-dialog";
import { Input } from "@/components/ui/input";
import GroupInvitations from "./GroupInvitations";
import type { GroupsState } from "../../projects/hooks/useGroups";
import type { Group } from "../../projects/types/index";
import { projectPageHeader, projectPanel } from "../../projects/components/project-page-layout";

type Props = Pick<
  GroupsState,
  | "search"
  | "setSearch"
  | "tagFilter"
  | "setTagFilter"
  | "tags"
  | "filteredMembers"
  | "isOwner"
  | "isManager"
  | "busy"
  | "runMutation"
  | "editingMemberId"
  | "setEditingMemberId"
  | "openMemberTagEditor"
  | "setGroups"
  | "selectedTagIds"
  | "setSelectedTagIds"
  | "saveMemberTags"
  | "createInvitation"
  | "inviteEmail"
  | "setInviteEmail"
  | "invitations"
> & { selectedGroup: Group };

export default function GroupMembers({
  search,
  setSearch,
  tagFilter,
  setTagFilter,
  tags,
  filteredMembers,
  isOwner,
  isManager,
  busy,
  runMutation,
  editingMemberId,
  setEditingMemberId,
  openMemberTagEditor,
  setGroups,
  selectedTagIds,
  setSelectedTagIds,
  saveMemberTags,
  createInvitation,
  inviteEmail,
  setInviteEmail,
  invitations,
  selectedGroup,
}: Props) {
  const confirm = useConfirmation();
  return (
    <section aria-labelledby="project-members-heading" className="grid gap-4">
      <header className={projectPageHeader}>
        <h1 id="project-members-heading" className="text-2xl font-semibold tracking-tight">Thành viên</h1>
      </header>
      <section aria-label="Danh sách thành viên" className={projectPanel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex flex-wrap gap-2">
            <label className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                className="w-48 pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm thành viên"
                aria-label="Tìm thành viên"
              />
            </label>
            <label className="sr-only" htmlFor="member-tag-filter">
              Lọc theo nhãn
            </label>
            <select
              id="member-tag-filter"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              value={tagFilter}
              onChange={(event) => setTagFilter(event.target.value)}
            >
              <option value="">Tất cả nhãn</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-border">
          {filteredMembers.map((member) => {
            const canManageTags = isOwner;
            return (
              <div key={member.userId} className="py-3 last:pb-0">
                <div className="flex flex-wrap items-center gap-3">
                  <MemberAvatar
                    name={member.user.fullName}
                    image={member.user.avatarUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="break-words font-semibold [overflow-wrap:anywhere]">
                        {member.user.fullName}
                      </strong>
                      {member.role === "OWNER" ? (
                        <Crown
                          className="size-4 text-status-warning"
                          aria-label="Chủ dự án"
                        />
                      ) : null}
                    </div>
                    <p className="break-all text-sm text-muted-foreground">
                      {member.user.email} · {roleName[member.role]}
                    </p>
                  </div>
                  {isOwner && member.role !== "OWNER" && (
                    <select
                      aria-label={`Quyền của ${member.user.fullName}`}
                      className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                      value={member.role}
                      disabled={busy}
                      onChange={(event) => {
                        const nextRole = event.target.value as
                          "MEMBER" | "VIEWER";
                        void runMutation(
                          () =>
                            groupsApi.changeMemberRole(
                              selectedGroup.id,
                              member.userId,
                              nextRole,
                            ),
                          "Đã cập nhật quyền thành viên.",
                        );
                      }}
                    >
                      <option value="MEMBER">Thành viên</option>
                      <option value="VIEWER">Chỉ xem</option>
                    </select>
                  )}
                  {canManageTags && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || !tags.length}
                      onClick={() =>
                        editingMemberId === member.userId
                          ? setEditingMemberId(null)
                          : openMemberTagEditor(member)
                      }
                    >
                      <Tag className="size-4" />
                      Gán nhãn
                    </Button>
                  )}
                  {isOwner && member.role === "MEMBER" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          await confirm({
                            title: `Chuyển quyền chủ dự án cho ${member.user.fullName}?`,
                            description: "Vai trò của bạn sẽ chuyển thành thành viên.",
                            actionLabel: "Chuyển quyền",
                          })
                        ) {
                          void runMutation(
                            () =>
                              groupsApi.transferOwnership(
                                selectedGroup.id,
                                member.userId,
                              ),
                            "Đã chuyển quyền chủ dự án.",
                          ).then((transferred) => {
                            if (!transferred) return;
                            setGroups((current) =>
                              current.map((group) =>
                                group.id === selectedGroup.id
                                  ? { ...group, role: "MEMBER" }
                                  : group,
                              ),
                            );
                          });
                        }
                      }}
                    >
                      Chuyển quyền chủ dự án
                    </Button>
                  )}
                  {isManager &&
                    member.role !== "OWNER" &&
                    (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Xóa ${member.user.fullName} khỏi dự án`}
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await confirm({
                              title: `Xóa ${member.user.fullName} khỏi dự án?`,
                              description: "Thành viên này sẽ mất quyền truy cập vào dự án.",
                              actionLabel: "Xóa thành viên",
                              destructive: true,
                            })
                          ) {
                            void runMutation(
                              () =>
                                groupsApi.removeMember(
                                  selectedGroup.id,
                                  member.userId,
                                ),
                              "Đã xóa thành viên khỏi dự án.",
                            );
                          }
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 pl-[52px]">
                  {member.tags.map((tag) => (
                    <TagChip key={tag.id} tag={tag} />
                  ))}
                  {!member.tags.length && (
                    <span className="text-xs text-muted-foreground">
                      Chưa có nhãn
                    </span>
                  )}
                </div>

                {editingMemberId === member.userId && (
                  <div className="ml-[52px] mt-3 rounded-md border border-border bg-muted p-3">
                    {tags.map((tag) => (
                      <label
                        key={tag.id}
                        className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 hover:bg-background"
                      >
                        <input
                          type="checkbox"
                          checked={selectedTagIds.includes(tag.id)}
                          onChange={(event) =>
                            setSelectedTagIds((current) =>
                              event.target.checked
                                ? [...current, tag.id]
                                : current.filter((id) => id !== tag.id),
                            )
                          }
                        />
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: tag.color }}
                        />
                        {tag.name}
                      </label>
                    ))}
                    <div className="mt-2 flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingMemberId(null)}
                      >
                        Hủy
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => void saveMemberTags(member)}
                      >
                        {busy ? (
                          <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                          <Check className="size-4" />
                        )}
                        Lưu nhãn
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {!filteredMembers.length && (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              Không tìm thấy thành viên phù hợp.
            </p>
          )}
        </div>
      </section>

      {isManager && (
        <GroupInvitations
          selectedGroup={selectedGroup}
          busy={busy}
          createInvitation={createInvitation}
          inviteEmail={inviteEmail}
          setInviteEmail={setInviteEmail}
          invitations={invitations}
          runMutation={runMutation}
        />
      )}
    </section>
  );
}
