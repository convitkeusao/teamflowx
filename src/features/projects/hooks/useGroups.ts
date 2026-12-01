import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { KanbanTemplate } from "@/types/api-contracts";
import { useMatch, useNavigate } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { useAppDispatch } from "@/app/hooks";
import { projectPath, projectRoute } from "@/app/project-path";
import { queryErrorMessage } from "@/lib/base-api";
import { useNotification } from "@/app/providers/useNotification";
import {
  groupsQuery,
  useGetGroupsQuery,
  useGetGroupMembersQuery,
  useGetGroupTagsQuery,
  useGetGroupInvitationsQuery,
} from "../api/groups-query";
import { groupsApi } from "../api/groups-api";
import type { GitHubInviteOptions, Group, Member } from "../types/index";

type GroupTab = "boards" | "overview" | "members" | "tags" | "activity" | "settings";
const noMembers: Member[] = [];

export function useGroups(enabled = true) {
  const navigate = useNavigate();
  const requestedGroupId = useMatch(projectRoute)?.params.groupId;
  const dispatch = useAppDispatch();
  const list = useGetGroupsQuery(enabled ? undefined : skipToken);
  const groups = list.currentData ?? [];
  const loading = list.currentData === undefined && list.isFetching;
  const setGroups = (update: Group[] | ((current: Group[]) => Group[])) => {
    dispatch(
      groupsQuery.util.updateQueryData("getGroups", undefined, (current) =>
        typeof update === "function" ? update(current) : update,
      ),
    );
  };
  const [tab, setTab] = useState<GroupTab>("boards");
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const notify = useNotification();
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [renameValue, setRenameValue] = useState<string | null>(null);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const selectedGroup =
    groups.find((group) => group.id === requestedGroupId) ?? null;
  const selectedGroupId = selectedGroup?.id;
  const isManager =
    selectedGroup?.role === "OWNER";
  const isOwner = selectedGroup?.role === "OWNER";
  const memberQuery = useGetGroupMembersQuery(selectedGroupId ?? skipToken);
  const tagQuery = useGetGroupTagsQuery(
    selectedGroupId && (tab === "members" || tab === "tags") ? selectedGroupId : skipToken,
  );
  const invitationQuery = useGetGroupInvitationsQuery(
    isManager && selectedGroupId && tab === "members" ? selectedGroupId : skipToken,
  );
  const members = memberQuery.currentData ?? noMembers;
  const tags = tagQuery.currentData ?? [];
  const invitations = invitationQuery.currentData ?? [];
  const loadingTags = tagQuery.isFetching && tagQuery.currentData === undefined;
  const membersLoading = memberQuery.isFetching && memberQuery.currentData === undefined;
  const loadingGroup = membersLoading
    || loadingTags
    || (invitationQuery.isFetching && invitationQuery.currentData === undefined);
  const requestError =
    list.error || memberQuery.error || tagQuery.error || invitationQuery.error;

  useEffect(() => {
    if (list.isSuccess && requestedGroupId && !selectedGroupId) {
      navigate("/dashboard", { replace: true });
    }
  }, [list.isSuccess, navigate, requestedGroupId, selectedGroupId]);

  const filteredMembers = useMemo(
    () =>
      members.filter((member) => {
        const searchMatches =
          !search ||
          `${member.user.fullName} ${member.user.email}`
            .toLocaleLowerCase()
            .includes(search.toLocaleLowerCase());
        const tagMatches =
          !tagFilter || member.tags.some((tag) => tag.id === tagFilter);
        return searchMatches && tagMatches;
      }),
    [members, search, tagFilter],
  );

  const selectGroup = (groupId: string, initialTab: GroupTab = "boards") => {
    setTab(initialTab);
    setRenameValue(null);
    setError("");
    navigate(projectPath(groupId));
  };

  const runMutation = async (
    operation: () => Promise<unknown>,
    successMessage: string,
    refreshGroup = true,
  ) => {
    setBusy(true);
    setError("");
    try {
      await operation();
      notify(successMessage, "success");
      return true;
    } catch (cause) {
      setError(queryErrorMessage(cause));
      return false;
    } finally {
      setBusy(false);
      if (refreshGroup && selectedGroupId) {
        dispatch(
          groupsQuery.util.invalidateTags([
            { type: "GroupDetails", id: selectedGroupId },
          ]),
        );
      }
    }
  };

  const createGroup = async (event: FormEvent<HTMLFormElement>, description: string, template: KanbanTemplate) => {
    event.preventDefault();
    const name = groupName.trim();
    if (!name) return;
    setBusy(true);
    setError("");
    try {
      const group = await groupsApi.create(name, description.trim() || null, template);
      setGroups((current) => [group, ...current]);
      setGroupName("");
      setShowCreateGroup(false);
      setTab("boards");
      navigate(projectPath(group.id));
      notify("Đã tạo project.", "success");
    } catch (cause) {
      setError(queryErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const createInvitation = async (event: FormEvent<HTMLFormElement>, github?: GitHubInviteOptions) => {
    event.preventDefault();
    if (!selectedGroup) return;
    let invitationId: string | undefined;
    const sent = await runMutation(
      async () => {
        const result = await groupsApi.invite(selectedGroup.id, inviteEmail.trim(), github);
        invitationId = result.invitation.id;
      },
      "Đã gửi lời mời.",
    );
    if (sent) setInviteEmail("");
    return invitationId;
  };

  const openMemberTagEditor = (member: Member) => {
    setEditingMemberId(member.userId);
    setSelectedTagIds(member.tags.filter(({ id }) => tags.some((tag) => tag.id === id)).map(({ id }) => id));
  };

  const saveMemberTags = async (member: Member) => {
    if (!selectedGroup) return;
    const saved = await runMutation(
      () => groupsApi.setMemberTags(selectedGroup.id, member.userId, selectedTagIds),
      "Đã cập nhật nhãn thành viên.",
    );
    if (saved) setEditingMemberId(null);
  };

  const performGroupAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
  ): Promise<boolean> => runMutation(action, successMessage, false);

  return {
    busy,
    search,
    setSearch,
    tagFilter,
    setTagFilter,
    tags,
    filteredMembers,
    isOwner,
    isManager,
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
    performGroupAction,
    groups,
    loadingGroup,
    loadingTags,
    membersLoading,
    membersError: memberQuery.currentData === undefined && memberQuery.error ? queryErrorMessage(memberQuery.error) : "",
    tagsError: tagQuery.currentData === undefined && tagQuery.error ? queryErrorMessage(tagQuery.error) : "",
    retryMembers: () => void memberQuery.refetch(),
    retryTags: () => void tagQuery.refetch(),
    tab,
    setTab,
    setRenameValue,
    setError,
    renameValue,
    members,
    selectedGroup,
    loading,
    listError: list.currentData === undefined && list.error ? queryErrorMessage(list.error) : "",
    retryGroups: () => void list.refetch(),
    error: error || (requestError ? queryErrorMessage(requestError) : ""),
    groupName,
    showCreateGroup,
    setGroupName,
    setShowCreateGroup,
    createGroup,
    selectGroup,
  };
}

export type GroupsState = ReturnType<typeof useGroups>;
