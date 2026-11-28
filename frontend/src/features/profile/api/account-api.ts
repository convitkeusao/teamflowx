import { api } from "@/shared/api/api";
import type { AccountSession, User } from "../types";

export const accountApi = {
  me: () => api<{ user: User }>("/users/me"),
  listSessions: () => api<{ sessions: AccountSession[] }>("/auth/sessions"),
  revokeSession: (sessionId: string) =>
    api<{ currentSessionRevoked: boolean }>(
      `/auth/sessions/${encodeURIComponent(sessionId)}`,
      { method: "DELETE" },
    ),
  requestDeletionOtp: () =>
    api<{ expiresIn: number; totpRequired: boolean }>("/users/me/deletion-otp", {
      method: "POST",
    }),
  deleteAccount: (data: { code: string; totpCode?: string }) =>
    api<{ message: string }>("/users/me", {
      method: "DELETE",
      body: data,
      refreshOnUnauthorized: false,
    }),
  totpSetup: () =>
    api<{ otpauthUrl: string; manualKey: string }>("/auth/totp/setup", {
      method: "POST",
    }),
  totpEnable: (code: string) =>
    api<{ recoveryCodes: string[] }>("/auth/totp/enable", {
      method: "POST",
      body: { code },
    }),
  totpDisable: (code: string) =>
    api<{ message: string }>("/auth/totp/disable", {
      method: "POST",
      body: { code },
    }),
  acceptInvitation: (token: string) =>
    api<{ group: { id: string; name: string } }>("/projects/invitations/accept", {
      method: "POST",
      body: { token },
    }),
};
