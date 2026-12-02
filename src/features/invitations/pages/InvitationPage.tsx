import SiteFooter from "@/components/layout/SiteFooter";
import { useEffect, useState } from "react";
import { projectPath } from "@/app/project-path";
import { ArrowRight, MailCheck } from "lucide-react";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { accountApi } from "@/features/profile";
import { ApiError, api } from "@/lib/http";
import Brand from "@/components/layout/Brand";
import { InvitationAcceptancePanel } from "@/features/invitations";
import { Button } from "@/components/ui/button";
import type { User } from "@/features/profile";
import { INVITATION_TOKEN_STORAGE_KEY } from "@/features/invitations";

export default function InvitationPage() {
  const [token] = useState(
    () => new URLSearchParams(window.location.search).get("token")?.trim() ?? "",
  );
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    window.sessionStorage.setItem(INVITATION_TOKEN_STORAGE_KEY, token);
    accountApi
      .me()
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((cause: unknown) => {
        if (cause instanceof ApiError && cause.status === 401) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Không thể kiểm tra lời mời.",
        );
      })
      .finally(() => setLoading(false));
  }, [token]);

  const acceptInvitation = async () => {
    setBusy(true);
    setError("");
    try {
      const { group } = await accountApi.acceptInvitation(token);
      window.sessionStorage.removeItem(INVITATION_TOKEN_STORAGE_KEY);
      window.location.assign(projectPath(group.id));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Không thể chấp nhận lời mời.",
      );
    } finally {
      setBusy(false);
    }
  };

  const switchAccount = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không thể đăng xuất.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="activity-grid-surface grid flex-1 place-items-center px-4 py-8 text-foreground">
        <section className="w-full max-w-md rounded-md border border-border bg-card p-4 shadow-sm sm:p-6">
          <header className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4">
              <Brand />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Lời mời tham gia dự án
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Cùng đội ngũ của bạn tổ chức công việc và theo dõi tiến độ tại một
              nơi.
            </p>
          </header>

          <div className="border-t border-border pt-5">
            {loading ? (
              <LoadingRows label="Đang kiểm tra lời mời…" rows={2} />
            ) : !token ? (
              <div className="space-y-4 text-center">
                <p role="alert" className="text-sm text-destructive">
                  Liên kết lời mời không hợp lệ hoặc đã hết hạn.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => window.location.assign("/")}
                >
                  Về trang chủ
                </Button>
              </div>
            ) : error && !user ? (
              <div className="space-y-4 text-center">
                <p role="alert" className="text-sm text-destructive">{error}</p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => window.location.reload()}
                >
                  Thử lại
                </Button>
              </div>
            ) : user ? (
              <InvitationAcceptancePanel
                user={user}
                busy={busy}
                error={error}
                onAccept={() => void acceptInvitation()}
                onSwitchAccount={() => void switchAccount()}
              />
            ) : (
              <div className="space-y-4 rounded-md border border-border bg-muted p-4 text-center">
                <div className="mx-auto grid size-9 place-items-center rounded-md border border-border bg-card text-muted-foreground">
                  <MailCheck className="size-5" />
                </div>
                <h2 className="text-base font-semibold">
                  Bạn đã được mời tham gia
                </h2>
                <p className="text-sm leading-5 text-muted-foreground">
                  Đăng nhập bằng đúng email đã nhận lời mời để xác nhận tham gia
                  project.
                </p>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => window.location.assign("/auth")}
                >
                  Đăng nhập để tiếp tục <ArrowRight className="ml-2 size-4" />
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
