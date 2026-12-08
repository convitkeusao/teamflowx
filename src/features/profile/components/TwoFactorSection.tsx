import { useState, type FormEvent } from "react";
import { accountApi } from "../api/account-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QRCodeSVG } from "qrcode.react";
import { apiErrorMessage } from "@/lib/api-error";

type TwoFactorSectionProps = {
    disabled: boolean;
    onBusyChange: (busy: boolean) => void;
    onFeedback: (feedback: { error?: string; notice?: string }) => void;
};

export function TwoFactorSection({
    disabled,
    onBusyChange,
    onFeedback,
}: TwoFactorSectionProps) {
    const [totpSetup, setTotpSetup] = useState<{
        otpauthUrl: string;
        manualKey: string;
    } | null>(null);
    const [totpCode, setTotpCode] = useState("");
    const [error, setError] = useState("");
    const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
    const setupTotp = async () => {
        onBusyChange(true);
        setError("");
        try {
            setTotpSetup(await accountApi.totpSetup());
        } catch (cause) {
            setError(apiErrorMessage(cause, "Không thể thiết lập 2FA."));
        } finally {
            onBusyChange(false);
        }
    };

    const enableTotp = async (event: FormEvent) => {
        event.preventDefault();
        onBusyChange(true);
        setError("");
        try {
            const result = await accountApi.totpEnable(totpCode.trim());
            setRecoveryCodes(result.recoveryCodes);
            setTotpSetup(null);
            setTotpCode("");
            onFeedback({ notice: "Đã bật xác thực hai lớp." });
        } catch (cause) {
            setError(apiErrorMessage(cause, "Mã xác thực không hợp lệ."));
        } finally {
            onBusyChange(false);
        }
    };

    return (
        <section className="account-grid-accent rounded-md border border-border bg-card text-card-foreground">
            <header className="border-b border-border px-4 py-4 sm:px-5">
                <h2 className="text-base font-semibold tracking-tight">Xác thực hai lớp</h2>
                <p className="mt-1 text-sm text-muted-foreground">Thêm một lớp bảo vệ khi đăng nhập.</p>
            </header>

            <div className="p-4 sm:p-5">
                {recoveryCodes.length > 0 ? (
                    <div>
                        <h3 className="font-medium">Mã khôi phục</h3>
                        <p className="mt-1 text-sm text-status-warning-foreground">
                            Lưu các mã này ở nơi an toàn. Chúng chỉ hiển thị một lần.
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            {recoveryCodes.map((code) => (
                                <code
                                    key={code}
                                    className="break-all border border-border bg-muted/50 px-2 py-2 text-center text-sm"
                                >
                                    {code}
                                </code>
                            ))}
                        </div>
                        <Button
                            className="mt-4"
                            variant="outline"
                            onClick={() => setRecoveryCodes([])}
                        >
                            Đã lưu mã
                        </Button>
                    </div>
                ) : totpSetup ? (
                    <form className="space-y-5" onSubmit={enableTotp}>
                        <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center">
                            <div className="grid w-fit place-items-center border border-border bg-white p-2">
                                <QRCodeSVG
                                    value={totpSetup.otpauthUrl}
                                    size={144}
                                    level="M"
                                    marginSize={1}
                                    bgColor="#ffffff"
                                    fgColor="#171717"
                                    className="size-36"
                                    title="Mã QR thiết lập xác thực hai lớp"
                                />
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-medium">Quét mã QR</h3>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Dùng ứng dụng xác thực trên điện thoại.
                                </p>
                                <p className="mt-4 text-sm font-medium">
                                    Hoặc nhập mã thiết lập
                                </p>
                                <code className="mt-1 block break-all border border-border bg-muted px-3 py-2 text-sm">
                                    {totpSetup.manualKey}
                                </code>
                            </div>
                        </div>

                        <div className="border-t border-border pt-4">
                            <label htmlFor="totp-code" className="block text-sm font-medium">
                                Nhập mã xác thực 6 số
                            </label>
                            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                                <Input
                                    id="totp-code"
                                    className="h-10 w-full text-center text-base font-semibold tracking-[0.4em] sm:w-40"
                                    value={totpCode}
                                    onChange={(event) => { setError(""); setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6)); }}
                                    inputMode="numeric"
                                    pattern="[0-9]{6}"
                                    maxLength={6}
                                    autoComplete="one-time-code"
                                    placeholder="000000"
                                    aria-invalid={Boolean(error)}
                                    aria-describedby={error ? "totp-setup-error" : undefined}
                                    required
                                />
                                <Button
                                    type="submit"
                                    className="w-full sm:w-auto"
                                    disabled={disabled || totpCode.length !== 6}
                                >
                                    Bật xác thực hai lớp
                                </Button>
                            </div>
                            {error && <p id="totp-setup-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
                        </div>
                    </form>
                ) : (
                    <div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-muted-foreground">Dùng mã từ ứng dụng xác thực khi đăng nhập.</p>
                            <Button onClick={() => void setupTotp()} disabled={disabled} className="w-full sm:w-auto">
                                Thiết lập xác thực hai lớp
                            </Button>
                        </div>
                        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
                    </div>
                )}
            </div>
        </section>
    );
}
