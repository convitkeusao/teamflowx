import { api } from "@/lib/http";
import type { KanbanTemplate } from "@/types/api-contracts";
import type { GitHubInviteOptions, Group, GroupTag, Invitation, Member } from "../types/index";

type CreatedInvitation = Pick<Invitation, "id" | "email" | "expiresAt">;
type GroupRecord = Pick<Group, "id" | "name" | "description" | "requireTaskReview"> & {
  createdAt: string;
  updatedAt: string;
};

export const groupPath = (groupId: string) => `/projects/${encodeURIComponent(groupId)}`;

export const groupsApi = {
  list: () => api<Group[]>("/projects"),
  create: (name: string, description: string | null, template: KanbanTemplate) =>
    api<Group>("/projects", { method: "POST", body: { name, description, template } }),
  startGitHubSetup: () =>
    api<{ state: string; authorizationUrl: string }>("/projects/github/setup/start", { method: "POST" }),
  exchangeGitHubSetup: (code: string, state: string) =>
    api<{ ticket: string }>("/projects/github/setup/exchange", { method: "POST", body: { code, state } }),
  update: (groupId: string, data: Partial<Pick<Group, "name" | "description" | "requireTaskReview">>) =>
    api<GroupRecord>(groupPath(groupId), { method: "PATCH", body: data }),
  delete: (groupId: string) =>
    api<{ message: string }>(groupPath(groupId), { method: "DELETE" }),
  leave: (groupId: string) =>
    api<{ message: string }>(`${groupPath(groupId)}/leave`, { method: "POST" }),
  transferOwnership: (groupId: string, newOwnerId: string) =>
    api<{ message: string }>(`${groupPath(groupId)}/transfer-ownership`, {
      method: "POST",
      body: { newOwnerId },
    }),
  listMembers: (groupId: string) =>
    api<Member[]>(`${groupPath(groupId)}/members`),
  changeMemberRole: (
    groupId: string,
    userId: string,
    role: "MEMBER" | "VIEWER",
  ) =>
    api<{ userId: string; role: "MEMBER" | "VIEWER" }>(
      `${groupPath(groupId)}/members/${encodeURIComponent(userId)}/role`,
      { method: "PATCH", body: { role } },
    ),
  removeMember: (groupId: string, userId: string) =>
    api<{ message: string }>(
      `${groupPath(groupId)}/members/${encodeURIComponent(userId)}`,
      { method: "DELETE" },
    ),
  listInvitations: (groupId: string) =>
    api<Invitation[]>(`${groupPath(groupId)}/invitations`),
  invite: (groupId: string, email: string, github?: GitHubInviteOptions) =>
    api<{ message: string; invitation: CreatedInvitation }>(
      `${groupPath(groupId)}/invitations`,
      { method: "POST", body: { email, ...github } },
    ),
  sendGitHubInvitation: (groupId: string, invitationId: string, ticket: string) =>
    api<{ status: "sent" | "access_granted" }>(`${groupPath(groupId)}/invitations/${encodeURIComponent(invitationId)}/github`, {
      method: "POST",
      body: { ticket },
    }),
  revokeInvitation: (groupId: string, invitationId: string) =>
    api<{ message: string }>(
      `${groupPath(groupId)}/invitations/${encodeURIComponent(invitationId)}`,
      { method: "DELETE" },
    ),
  listTags: (groupId: string) => api<GroupTag[]>(`${groupPath(groupId)}/tags`),
  createTag: (groupId: string, name: string, color: string) =>
    api<GroupTag>(`${groupPath(groupId)}/tags`, { method: "POST", body: { name, color } }),
  setMemberTags: (groupId: string, userId: string, tags: string[]) =>
    api<{ userId: string; tags: Member["tags"] }>(
      `${groupPath(groupId)}/members/${encodeURIComponent(userId)}/tags`,
      { method: "PUT", body: { tags } },
    ),
};
