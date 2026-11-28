import { useEffect, useState } from "react";
import { Check, Clock, TriangleAlert, X } from "lucide-react";
import type { NotificationTone } from "@/shared/notifications/useNotification";

const appearance = {
  error: { Icon: TriangleAlert, title: "Không thể hoàn tất", className: "border-status-overdue/20 bg-status-overdue-muted text-status-overdue-foreground" },
  success: { Icon: Check, title: "Đã hoàn tất", className: "border-status-done/20 bg-status-done-muted text-status-done-foreground" },
  info: { Icon: Clock, title: "Công việc sắp đến hạn", className: "border-status-progress/20 bg-status-progress-muted text-status-progress-foreground" },
};

export function NotificationBox({ message, tone, dismissible = true, autoHideMs }: {
  message: string;
  tone: NotificationTone;
  dismissible?: boolean;
  autoHideMs?: number;
}) {
  const [dismissed, setDismissed] = useState(false);
  const isError = tone === "error";
  const { Icon, title, className: toneClass } = appearance[tone];

  useEffect(() => {
    if (autoHideMs === undefined) return;
    const timeout = window.setTimeout(() => setDismissed(true), autoHideMs);
    return () => window.clearTimeout(timeout);
  }, [autoHideMs]);

  if (dismissed) return null;

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`relative flex w-full max-w-md items-center gap-3 overflow-hidden rounded-none border px-4 py-3 text-sm leading-5 shadow-lg ${toneClass}`}
    >
      <div className="grid size-10 shrink-0 place-items-center border border-current/25 bg-current/10">
        <Icon className="size-5" strokeWidth={2.25} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <p className="font-semibold">
          {title}
        </p>
        <p className="mt-0.5 break-words">
          {message}
        </p>
      </div>
      {dismissible && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Đóng thông báo"
          className="-mr-1 grid size-9 shrink-0 place-items-center rounded-none text-current/60 transition-colors hover:bg-foreground/5 hover:text-current focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-foreground/10"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
      {autoHideMs !== undefined && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-current/10 motion-reduce:hidden">
          <div
            className="h-full origin-left bg-current/60"
            style={{ animation: `notification-countdown ${autoHideMs}ms linear forwards` }}
          />
        </div>
      )}
    </div>
  );
}
