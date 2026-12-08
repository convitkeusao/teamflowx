import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/app/hooks";
import { projectPath } from "@/app/project-path";
import { api, getOAuthUrl } from "@/lib/http";
import { baseApi } from "@/lib/base-api";
import { apiErrorMessage } from "@/lib/api-error";
import { useNotification } from "@/app/providers/useNotification";
import { accountApi } from "@/features/profile";
import { INVITATION_TOKEN_STORAGE_KEY } from "@/features/invitations";
import type { AuthMode, AuthStep, PublicUser } from "../types";

type Options = {
  mode?: AuthMode;
  callbackError?: string | null;
  initialEmail?: string;
  autoRequestOtp?: boolean;
};

export function useAuth({ mode = "email", callbackError = null, initialEmail = "", autoRequestOtp = false }: Options) {
  const notify = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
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
  const autoRequestStarted = useRef(false);

  const resendSeconds = Math.max(
    0,
    Math.ceil((resendUntil - now) / 1000)
  );
  const countingDown = resendSeconds > 0;

  const showError = useCallback((cause: unknown) => {
    setError(apiErrorMessage(cause));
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
    const controller = new AbortController();

    api<{ user: PublicUser }>("/users/me", { signal: controller.signal })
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
      controller.abort();
    };
  }, [step, invitationToken, showError, notify, goToDashboard]);

  const requestOtp = useCallback(async () => {
    if (busy || resendSeconds > 0) return;

    setError("");
    setBusy(true);
    if (autoRequestOtp) setStep("otp");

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
      if (autoRequestOtp) setStep("email");
      showError(error);
    } finally {
      setBusy(false);
    }
  }, [autoRequestOtp, busy, email, notify, resendSeconds, showError]);

  useEffect(() => {
    if (!autoRequestOtp || autoRequestStarted.current) return;
    autoRequestStarted.current = true;

    const params = new URLSearchParams(location.search);
    params.delete("autoOtp");
    navigate({
      pathname: location.pathname,
      search: params.toString() ? `?${params.toString()}` : "",
      hash: location.hash,
    }, { replace: true });
    void requestOtp();
  }, [autoRequestOtp, location.hash, location.pathname, location.search, navigate, requestOtp]);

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
      setError(apiErrorMessage(error, "Không thể chấp nhận lời mời."));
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
