import type { ProjectRole } from "@/types/api-contracts";

export type Group = {
  id: string;
  name: string;
  description: string | null;
  requireTaskReview?: boolean;
  githubRepositoryName?: string | null;
  role: ProjectRole;
  joinedAt?: string;
};

export type { GitHubInviteOptions, GroupTag, Invitation, Member, MemberTag } from "@/features/members";
