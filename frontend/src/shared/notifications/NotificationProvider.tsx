import { useCallback, useState, type ReactNode } from "react";
import { NotificationBox } from "@/shared/components/ui/notification-box";
import { NotificationContext, type NotificationTone } from "./useNotification";

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notification, setNotification] = useState<{
    id: number;
    message: string;
    tone: NotificationTone;
  } | null>(null);

  const notify = useCallback((message: string, tone: NotificationTone) => {
    if (!message.trim()) return;
    setNotification((current) => ({ id: (current?.id ?? 0) + 1, message, tone }));
  }, []);

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      {notification && (
        <aside
          aria-label="Thông báo"
          className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[100] grid justify-items-center px-4 [&>*]:pointer-events-auto"
        >
          <NotificationBox
            key={notification.id}
            message={notification.message}
            tone={notification.tone}
            autoHideMs={notification.tone === "error" ? 8000 : 5000}
          />
        </aside>
      )}
    </NotificationContext.Provider>
  );
}
