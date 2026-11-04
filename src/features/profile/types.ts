export type User = {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  username?: string | null;
  sid?: string;
};

export type AccountSession = {
  id: string;
  current: boolean;
  deviceName: string | null;
  firstUsedAt: string;
  lastActiveAt: string;
};
