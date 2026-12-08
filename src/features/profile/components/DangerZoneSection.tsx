import { useState, type FormEvent } from "react";
import { accountApi } from "../api/account-api";
import { Button } from "@/components/ui/button";
import { useConfirmation } from "@/components/ui/confirmation-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiErrorMessage } from "@/lib/api-error";

type DangerZoneSectionProps = {
  disabled: boolean;
};

export function DangerZoneSection({ disabled }: DangerZoneSectionProps) {
  const [pending, setPending] = useState<"request" | "delete" | null>(null);
  const [challenge, setChallenge] = useState<Awaited<ReturnType<typeof accountApi.requestDeletionOtp>> | null>(null);
  const [code, setCode] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [error, setError] = useState("");
  const confirm = useConfirmation();
  const busy = disabled || pending !== null;

  async function requestCode() {
    setPending("request");
    setError("");
    try {
      setChallenge(await accountApi.requestDeletionOtp());
      setCode("");
      setTotpCode("");
    } catch (cause) {
      setError(apiErrorMessage(cause, "Không thể yêu cầu mã xác nhận."));
    } finally {
      setPending(null);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !challenge || code.length !== 6 || (challenge.totpRequired && totpCode.length !== 6)) {
      return;
    }
    const confirmed = await confirm({
      title: "Xóa vĩnh viễn tài khoản?",
      description: "Tài khoản và dữ liệu cá nhân của bạn sẽ bị xóa vĩnh viễn. Dữ liệu dùng chung của project được giữ lại.",
      actionLabel: "Xóa tài khoản",
      destructive: true,
    });
    if (!confirmed) return;

    setPending("delete");
    setError("");
    try {
      await accountApi.deleteAccount({ code, ...(challenge.totpRequired ? { totpCode } : {}) });
      window.location.assign("/");
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "TOTP_REQUIRED") {
        setChallenge((current) => current && { ...current, totpRequired: true });
      }
      setError(apiErrorMessage(cause, "Không thể xóa tài khoản."));
      setPending(null);
    }
  }

  return (
    <section className="account-grid-accent rounded-md border border-border bg-status-overdue-muted p-4 text-foreground sm:p-5">
      <h2 className="text-base font-semibold">Xóa tài khoản</h2>
      <p className="mt-2 max-w-2xl text-sm leading-5 text-muted-foreground">
        Bạn cần rời tất cả các project trước khi xóa tài khoản. Dữ liệu dùng chung của các project được giữ lại.
      </p>
      {challenge ? (
        <form className="mt-4 max-w-sm space-y-3" aria-busy={pending !== null} onSubmit={deleteAccount}>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <p className="text-sm">
            Kiểm tra email để lấy mã xác nhận. Mã có hiệu lực trong {challenge.expiresIn / 60} phút.
          </p>
          <div className="space-y-2">
            <Label htmlFor="account-deletion-otp">Mã xác nhận qua email</Label>
            <Input
              id="account-deletion-otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              required
              disabled={busy}
            />
          </div>
          {challenge.totpRequired && (
            <div className="space-y-2">
              <Label htmlFor="account-deletion-totp">Mã từ ứng dụng xác thực (2FA)</Label>
              <Input
                id="account-deletion-totp"
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]{6}"
                maxLength={6}
                value={totpCode}
                onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, ""))}
                required
                disabled={busy}
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="destructive"
              disabled={busy || code.length !== 6 || (challenge.totpRequired && totpCode.length !== 6)}
            >
              {pending === "delete" ? "Đang xóa tài khoản…" : "Xóa tài khoản"}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void requestCode()}>
              {pending === "request" ? "Đang yêu cầu…" : "Gửi lại mã"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 grid justify-items-start gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => void requestCode()}
          >
            {pending === "request" ? "Đang yêu cầu…" : "Yêu cầu mã xác nhận"}
          </Button>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
      )}
    </section>
  );
}
