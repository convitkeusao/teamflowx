import { Loader2 } from "lucide-react";
import { useEffect, useRef, type FormEvent } from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

type Props = {
  step: "email" | "otp";
  email: string;
  code: string;
  busy: boolean;
  resendSeconds: number;
  error?: string;

  onEmailChange: (email: string) => void;
  onCodeChange: (code: string) => void;
  onRequestOtp: () => void;
  onVerifyOtp: (event: FormEvent<HTMLFormElement>) => void;
  onChangeEmail: () => void;
};

export default function EmailOtpForms({
  step, email, code, busy, resendSeconds, error, onEmailChange, onCodeChange, onRequestOtp, onVerifyOtp, onChangeEmail,
}: Props) {
  const isOtpStep = step === "otp";
  const otpInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOtpStep && !busy) otpInput.current?.focus();
  }, [isOtpStep, busy]);

  return (
    <form
      onSubmit={(event) => {
        if (isOtpStep) return onVerifyOtp(event);
        event.preventDefault();
        onRequestOtp();
      }}
      aria-busy={busy}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor={isOtpStep ? "otp-code" : "email"} className="text-foreground">
          {isOtpStep ? "Mã xác thực" : "Email"}
        </Label>
        {isOtpStep ? (
          <Input
            key="otp"
            id="otp-code"
            ref={otpInput}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            placeholder="000000"
            value={code}
            onChange={(event) => onCodeChange(event.target.value.normalize("NFKC").replace(/\D/g, "").slice(0, 6))}
            required
            readOnly={busy}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "auth-field-error" : undefined}
            className="auth-field h-10 rounded-sm text-center font-mono text-base tracking-[0.45em]"
          />
        ) : (
          <Input
            key="email"
            id="email"
            type="email"
            autoComplete="email"
            placeholder="az@host.com"
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            required
            disabled={busy}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "auth-field-error" : undefined}
            className="auth-field rounded-sm"
          />
        )}
      </div>
      {error && <p id="auth-field-error" role="alert" className="text-sm text-destructive">{error}</p>}

      <Button
        type="submit"
        className="auth-submit-button w-full gap-2 rounded-sm font-semibold"
        disabled={busy || (isOtpStep ? code.length !== 6 : !email.trim() || resendSeconds > 0)}
      >
        {busy ? (
          <><Loader2 className="size-4 animate-spin" /> Đang xử lý…</>
        ) : (
          <>{isOtpStep
            ? "Xác nhận mã"
            : resendSeconds > 0 ? `Thử lại sau ${resendSeconds}s` : "Gửi mã đăng nhập"}</>
        )}
      </Button>

      {isOtpStep && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" disabled={busy} className="text-muted-foreground hover:text-foreground" onClick={onChangeEmail}>Đổi email</Button>
          <Button type="button" variant="ghost" size="sm" disabled={busy || resendSeconds > 0} className="text-muted-foreground hover:text-foreground" onClick={onRequestOtp}>
            {resendSeconds > 0 ? `Gửi lại sau ${resendSeconds}s` : "Gửi lại mã"}
          </Button>
        </div>
      )}
    </form>
  );
}
