import { useState, type ReactNode } from "react";
import { useNotification } from "@/app/providers/useNotification";
import { ArrowLeft, ShieldCheck, MonitorSmartphone, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProfileSection } from "@/features/profile";
import { TwoFactorSection } from "@/features/profile";
import { SessionsSection } from "@/features/profile";
import { DangerZoneSection } from "@/features/profile";
import type { User } from "@/features/profile";

const sections = [
  { id: "profile", label: "Hồ sơ", icon: UserRound },
  { id: "security", label: "Bảo mật", icon: ShieldCheck },
  { id: "sessions", label: "Phiên đăng nhập", icon: MonitorSmartphone },
] as const;

type AccountSection = (typeof sections)[number]["id"];

export default function AccountPage({
  user,
  accountActions,
}: {
  user: User;
  accountActions?: ReactNode;
}) {
  const [section, setSection] = useState<AccountSection>("profile");
  const [busy, setBusy] = useState(false);
  const notify = useNotification();
  const navigate = useNavigate();

  const handleFeedback = ({
    error: nextError,
    notice: nextNotice,
  }: {
    error?: string;
    notice?: string;
  }) => {
    if (nextError) notify(nextError, "error");
    else if (nextNotice) notify(nextNotice, "success");
  };

  return (
    <div className="flex min-h-full w-full flex-col">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 flex-1 content-start gap-4 md:items-start md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)] xl:gap-6">
        <header className="md:col-span-2">
          <h1 className="text-2xl font-semibold tracking-tight">Tài khoản</h1>
          <p className="mt-1 text-sm text-muted-foreground">Quản lý hồ sơ, bảo mật và thiết bị đã đăng nhập.</p>
        </header>

        <nav aria-label="Cài đặt tài khoản" className="flex h-fit flex-col self-start border border-border bg-card p-1">
          {sections.map(({ id, label, icon: Icon }) => (
            <Button variant="ghost"
              key={id}
              type="button"
              aria-pressed={section === id}
              onClick={() => setSection(id)}
              className={`flex min-h-9 w-full justify-start items-center gap-2.5 px-3 text-left text-sm font-medium transition-colors ${
                section === id
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" /> {label}
            </Button>
          ))}
          <div className="mt-1 border-t border-border pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(-1)}
              className="w-full justify-start gap-2.5 px-3 text-muted-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Quay lại
            </Button>
          </div>
          {accountActions && (
            <div className="mt-1 border-t border-border pt-2">{accountActions}</div>
          )}
        </nav>

        <div className="min-w-0">
          <div hidden={section !== "profile"} className="space-y-4">
            <ProfileSection user={user} />
            <DangerZoneSection disabled={busy} />
          </div>
          <div hidden={section !== "security"} className="space-y-4">
            <TwoFactorSection disabled={busy} onBusyChange={setBusy} onFeedback={handleFeedback} />
          </div>
          <div hidden={section !== "sessions"}>
            {section === "sessions" && <SessionsSection />}
          </div>
        </div>
      </div>
    </div>
  );
}
