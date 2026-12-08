import { LoaderCircle } from "lucide-react";
import { InvitationAcceptancePanel } from "@/features/invitations";
import BrandLockup from "@/components/layout/BrandLockup";
import TeamflowWorm from "@/components/layout/TeamflowWorm";
import { useAuth } from "../hooks/useAuth";
import AuthHeader from "./AuthHeader";
import AuthMethods from "./AuthMethods";
import EmailOtpForms from "./EmailOtpForms";
import MfaForm from "./MfaForm";

type Props = Parameters<typeof useAuth>[0];

export default function AuthScreen(options: Props) {
  const {
    email, setEmail, code, setCode, step, busy, error,
    resendSeconds, user, invitationToken,
    requestOtp, verifyOtp, verifyMfa, logout, acceptInvitation, startOAuth, changeEmail,
  } = useAuth(options);

  if (step === "callback") {
    return (
      <div role="status" className="flex h-40 items-center justify-center gap-2 text-sm">
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Đang đăng nhập…
      </div>
    );
  }

  const title = {
    email: invitationToken ? "Tham gia dự án" : "Wellcome to TeamflowX",
    otp: "Kiểm tra email",
    mfa: "Xác thực hai bước",
    authenticated: "Tham gia dự án",
  }[step];

  const description = {
    email: "Đăng nhập bằng mã OTP email, Google hoặc GitHub.",
    otp: `Nhập mã 6 số đã gửi đến ${email}.`,
    mfa: "Nhập mã xác thực hoặc mã khôi phục.",
    authenticated: undefined,
  }[step];
  const titleContent = step === "email" && !invitationToken
    ? (
      <span className="flex flex-wrap items-center justify-center gap-2">
        <span>Welcome to</span>
        <BrandLockup />
      </span>
    )
    : title;

  return (
    <div className="auth-panel w-full rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-6">
      <TeamflowWorm className="mx-auto mb-5 block h-auto w-28" />
      <AuthHeader
        title={titleContent}
        description={description}
      />

      {(step === "email" || step === "otp") && (
        <EmailOtpForms
          step={step}
          email={email}
          code={code}
          busy={busy}
          resendSeconds={resendSeconds}
          error={error}
          onEmailChange={setEmail}
          onCodeChange={setCode}
          onRequestOtp={requestOtp}
          onVerifyOtp={verifyOtp}
          onChangeEmail={changeEmail}
        />
      )}

      {step === "email" && <AuthMethods busy={busy} onSelect={startOAuth} />}

      {step === "mfa" && (
        <MfaForm
          code={code}
          busy={busy}
          error={error}
          onCodeChange={setCode}
          onSubmit={verifyMfa}
        />
      )}

      {step === "authenticated" && invitationToken && user && (
        <InvitationAcceptancePanel
          outlineActions
          user={user}
          busy={busy}
          error={error}
          onAccept={acceptInvitation}
          onSwitchAccount={logout}
        />
      )}
    </div>
  );
}
