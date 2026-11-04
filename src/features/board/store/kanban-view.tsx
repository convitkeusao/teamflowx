import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type KanbanView = "board" | "list";
const KanbanViewContext = createContext<{ view: KanbanView; setView: (view: KanbanView) => void } | null>(null);

export function KanbanViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<KanbanView>("board");
  const preference = useMemo(() => ({ view, setView }), [view]);
  return <KanbanViewContext.Provider value={preference}>{children}</KanbanViewContext.Provider>;
}

export function useKanbanView() {
  const preference = useContext(KanbanViewContext);
  if (!preference) throw new Error("KanbanViewProvider is required.");
  return preference;
}
