import { useMemo, useState, type ReactNode } from "react";
import { KanbanViewContext, type KanbanView } from "./kanban-view-context";

export function KanbanViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<KanbanView>("board");
  const preference = useMemo(() => ({ view, setView }), [view]);
  return <KanbanViewContext.Provider value={preference}>{children}</KanbanViewContext.Provider>;
}
