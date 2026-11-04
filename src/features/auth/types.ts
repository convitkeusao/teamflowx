export type AuthMode = "email" | "callback" | "mfa";

export type AuthStep =
  | AuthMode
  | "otp"
  | "authenticated";

export type PublicUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
};
