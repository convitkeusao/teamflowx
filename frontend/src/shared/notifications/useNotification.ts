import { createContext, useContext } from "react";

export type NotificationTone = "success" | "error" | "info";
export type Notify = (message: string, tone: NotificationTone) => void;

export const NotificationContext = createContext<Notify | null>(null);

export function useNotification() {
  const notify = useContext(NotificationContext);
  if (!notify) throw new Error("NotificationProvider is required.");
  return notify;
}
