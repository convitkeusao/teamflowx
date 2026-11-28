import type { ProjectRole } from "@shared/contracts";

export type Group = {
  id: string;
  name: string;
  description: string | null;
  requireTaskReview?: boolean;
  githubRepositoryName?: string | null;
  role: ProjectRole;
  joinedAt?: string;
};

export type MemberTag = {
  id: string;
  name: string;
  color: string;
};

export type Member = {
  userId: string;
  role: Group["role"];
  joinedAt: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
  };
  tags: MemberTag[];
};

export type GroupTag = MemberTag & {
  memberCount: number;
};

export type Invitation = {
  id: string;
  email: string;
  expiresAt: string;
  invitedBy: { fullName: string };
  acceptedAt?: string | null;
  githubUsername?: string | null;
  githubStatus?: "sent" | "access_granted" | "failed" | null;
  githubError?: string | null;
};

export type GitHubInviteOptions = { githubUsername: string; githubPermission: "pull" | "push" };


