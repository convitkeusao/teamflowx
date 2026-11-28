import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/app/store";
import { projectPath } from "@/app/router/project-path";
import { api, getOAuthUrl } from "@/shared/api/api";
import { baseApi } from "@/shared/api/base-api";
import { useNotification } from "@/shared/notifications/useNotification";
import { accountApi } from "@/features/profile/api/account-api";
import { INVITATION_TOKEN_STORAGE_KEY } from "@/features/invitations/invitation-session";
import type { AuthMode, AuthStep, PublicUser } from "../types";

type Options = {
  mode?: AuthMode;
  callbackError?: string | null;
  initialEmail?: string;
};

export function useAuth({ mode = "email", callbackError = null, initialEmail = "" }: Options) {
  const notify = useNotification();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [error, setError] = useState(() => callbackError ? "Đăng nhập không thành công." : "");
  const [step, setStep] = useState<AuthStep>(
    callbackError ? "email" : mode
  );

  const [busy, setBusy] = useState(false);
  const [resendUntil, setResendUntil] = useState(0);
  const [now, setNow] = useState(Date.now);

  const [user, setUser] = useState<PublicUser | null>(null);
  const [invitationToken, setInvitationToken] = useState(
    () => sessionStorage.getItem(INVITATION_TOKEN_STORAGE_KEY) ?? ""
  );

  const resendSeconds = Math.max(
    0,
    Math.ceil((resendUntil - now) / 1000)
  );
  const countingDown = resendSeconds > 0;

  const showError = useCallback((cause: unknown) => {
    setError(cause instanceof Error ? cause.message : "Đã xảy ra lỗi.");
  }, []);

  const goToDashboard = useCallback((path: string) => {
    dispatch(baseApi.util.resetApiState());
    navigate(path, { replace: true });
  }, [dispatch, navigate]);

  useEffect(() => {
    if (!countingDown) return;

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [countingDown]);

  useEffect(() => {
    if (step !== "callback") return;

    let active = true;

    api<{ user: PublicUser }>("/users/me")
      .then(({ user }) => {
        if (!active) return;
        notify("Đăng nhập thành công.", "success");

        if (invitationToken) {
          setUser(user);
          setStep("authenticated");
        } else {
          goToDashboard("/dashboard");
        }
      })
      .catch((error) => {
        if (!active) return;
        showError(error);
        setStep("email");
      });

    return () => {
      active = false;
    };
  }, [step, invitationToken, showError, notify, goToDashboard]);

  const requestOtp = async () => {
    if (busy || resendSeconds > 0) return;

    setError("");
    setBusy(true);

    try {
      const result = await api<{
        message: string;
        resendAfterSeconds?: number;
      }>("/auth/login", {
        method: "POST",
        body: { email: email.trim().toLowerCase() },
      });

      setCode("");
      setStep("otp");
      const requestedAt = Date.now();
      setNow(requestedAt);
      setResendUntil(requestedAt + (result.resendAfterSeconds ?? 60) * 1000);
      notify(result.message || "Đã gửi mã đăng nhập.", "success");
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  const completeLogin = (user?: PublicUser) => {
    notify("Đăng nhập thành công.", "success");
    if (invitationToken) {
      setUser(user ?? null);
      setStep("authenticated");
    } else {
      goToDashboard("/dashboard");
    }
  };

  const verifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    setError("");
    setBusy(true);

    try {
      const result = await api<{
        status: "authenticated" | "totp_required";
        user?: PublicUser;
      }>("/auth/login/verify-otp", {
        method: "POST",
        body: {
          email: email.trim().toLowerCase(),
          code: code.trim(),
        },
      });

      if (result.status === "totp_required") {
        setCode("");
        setStep("mfa");
      } else {
        completeLogin(result.user);
      }
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  const verifyMfa = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    setError("");
    setBusy(true);

    try {
      const result = await api<{
        status: "authenticated";
        user: PublicUser;
      }>("/auth/mfa/verify", {
        method: "POST",
        body: { code: code.trim() },
      });

      completeLogin(result.user);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    setError("");
    setBusy(true);

    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      setCode("");
      setEmail("");
      setStep("email");
      notify("Đã đăng xuất.", "success");
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  };

  const acceptInvitation = async () => {
    if (!invitationToken || busy) return;

    setError("");
    setBusy(true);

    try {
      const { group } = await accountApi.acceptInvitation(
        invitationToken
      );

      sessionStorage.removeItem(INVITATION_TOKEN_STORAGE_KEY);
      setInvitationToken("");

      notify("Đã tham gia project.", "success");
      goToDashboard(projectPath(group.id));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Không thể chấp nhận lời mời.");
    } finally {
      setBusy(false);
    }
  };

  const startOAuth = (provider: Parameters<typeof getOAuthUrl>[0]) => {
    window.location.assign(getOAuthUrl(provider));
  };

  const changeEmail = () => {
    setCode("");
    setError("");
    setStep("email");
  };

  const updateEmail = (value: string) => {
    setEmail(value);
    setError("");
  };
  const updateCode = (value: string) => {
    setCode(value);
    setError("");
  };

  return {
    email, setEmail: updateEmail, code, setCode: updateCode, step, busy, error,
    resendSeconds, user, invitationToken,
    requestOtp, verifyOtp, verifyMfa, logout, acceptInvitation, startOAuth, changeEmail,
  };
}
