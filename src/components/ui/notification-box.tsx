import { useEffect, useState } from "react";
import { Check, Clock, TriangleAlert, X } from "lucide-react";
import type { NotificationTone } from "@/app/providers/useNotification";

const appearance = {
  error: {
    Icon: TriangleAlert,
    title: "Không thể hoàn tất",
    iconClass: "bg-status-overdue-muted text-status-overdue-foreground",
    borderClass: "border-l-status-overdue",
    progressClass: "bg-status-overdue",
  },
  success: {
    Icon: Check,
    title: "Đã hoàn tất",
    iconClass: "bg-status-done-muted text-status-done-foreground",
    borderClass: "border-l-status-done",
    progressClass: "bg-status-done",
  },
  info: {
    Icon: Clock,
    title: "Công việc sắp đến hạn",
    iconClass: "bg-status-progress-muted text-status-progress-foreground",
    borderClass: "border-l-status-progress",
    progressClass: "bg-status-progress",
  },
};

export function NotificationBox({ message, tone, dismissible = true, autoHideMs, squareCorners = false }: {
  message: string;
  tone: NotificationTone;
  dismissible?: boolean;
  autoHideMs?: number;
  squareCorners?: boolean;
}) {
  const [dismissed, setDismissed] = useState(false);
  const isError = tone === "error";
  const { Icon, title, iconClass, borderClass, progressClass } = appearance[tone];

  useEffect(() => {
    if (autoHideMs === undefined) return;
    const timeout = window.setTimeout(() => setDismissed(true), autoHideMs);
    return () => window.clearTimeout(timeout);
  }, [autoHideMs]);

  if (dismissed) return null;

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`relative flex w-full max-w-md items-start gap-3 overflow-hidden ${squareCorners ? "rounded-none" : "rounded-lg"} border border-l-4 border-border bg-card px-3.5 py-3 text-sm leading-5 text-card-foreground shadow-lg shadow-foreground/10 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1 sm:px-4 ${borderClass}`}
    >
      <div className={`grid size-9 shrink-0 place-items-center ${squareCorners ? "rounded-none" : "rounded-md"} ${iconClass}`}>
        <Icon className="size-[1.125rem]" strokeWidth={2.25} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <p className="font-semibold tracking-tight">
          {title}
        </p>
        <p className="mt-0.5 wrap-anywhere text-muted-foreground">
          {message}
        </p>
      </div>
      {dismissible && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Đóng thông báo"
          className={`-my-1 -mr-1 grid size-11 shrink-0 place-items-center ${squareCorners ? "rounded-none" : "rounded-button"} text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring`}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
      {autoHideMs !== undefined && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-muted motion-reduce:hidden">
          <div
            className={`h-full origin-left opacity-70 ${progressClass}`}
            style={{ animation: `notification-countdown ${autoHideMs}ms linear forwards` }}
          />
        </div>
      )}
    </div>
  );
}
