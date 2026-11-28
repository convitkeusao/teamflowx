import { ArrowRight, LoaderCircle, LogOut, Users } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

type Props = {
  user: { fullName: string | null; email: string | null };
  busy: boolean;
  error?: string;
  onAccept: () => void;
  onSwitchAccount?: () => void;
  outlineActions?: boolean;
};

export default function InvitationAcceptancePanel({
  user,
  busy,
  error,
  onAccept,
  onSwitchAccount,
  outlineActions = false,
}: Props) {
  const outlineClass = "w-full";

  return (
    <div className="space-y-4 rounded-md border border-border bg-muted p-4 text-center">
      <div className="mx-auto grid size-9 place-items-center rounded-md border border-border bg-card text-brand-text">
        <Users className="size-5" />
      </div>
      <div className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">
          Bạn được mời tham gia một dự án
        </h2>
        <p className="text-sm leading-5 text-muted-foreground">
          Chấp nhận lời mời để bắt đầu cộng tác cùng đội ngũ trên TeamflowX.
        </p>
      </div>
      <div className="rounded-md border border-border bg-card px-3 py-2.5">
        <p className="text-sm font-medium text-foreground">
          {user.fullName || "Tài khoản của bạn"}
        </p>
        {user.email && (
          <p className="mt-1 break-all text-xs text-muted-foreground">{user.email}</p>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-status-overdue/20 bg-status-overdue-muted px-3 py-2 text-left text-sm text-status-overdue-foreground">
          {error}
        </p>
      )}
      <Button
        type="button"
        variant={outlineActions ? "ghost" : "default"}
        className={outlineActions
          ? outlineClass
          : "w-full"}
        disabled={busy}
        onClick={onAccept}
      >
        {busy ? (
          <>
            <LoaderCircle className="mr-2 size-4 animate-spin" />
            Đang chấp nhận...
          </>
        ) : (
          <>
            Tham gia dự án <ArrowRight className="ml-2 size-4" />
          </>
        )}
      </Button>
      {onSwitchAccount && (
        <Button
          type="button"
          variant={outlineActions ? "ghost" : "outline"}
          className={outlineActions ? outlineClass : "w-full"}
          disabled={busy}
          onClick={onSwitchAccount}
        >
          <LogOut className="mr-2 size-4" />
          Đổi tài khoản
        </Button>
      )}
    </div>
  );
}
