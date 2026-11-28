import { useEffect, useRef } from "react";
import { useNotification } from "@/app/providers/useNotification";
import { useGetMyDueSoonQuery } from "../../board/api/kanban-query";

export function useDueSoonNotification(userId: string | undefined) {
  const { currentData } = useGetMyDueSoonQuery(undefined, { skip: !userId, pollingInterval: 60_000 });
  const notify = useNotification();
  const previous = useRef<{ userId: string; count: number } | undefined>(undefined);

  useEffect(() => {
    if (!userId || !currentData) return;
    const { count } = currentData;
    const lastCount = previous.current?.userId === userId ? previous.current.count : 0;
    previous.current = { userId, count };
    if (count > lastCount) notify(`Bạn có ${count} công việc đến hạn trong 24 giờ tới.`, "info");
  }, [currentData, notify, userId]);
}
