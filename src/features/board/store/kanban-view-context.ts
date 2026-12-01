import { createContext, useContext } from "react";

export type KanbanView = "board" | "list";
export const KanbanViewContext = createContext<{ view: KanbanView; setView: (view: KanbanView) => void } | null>(null);

export function useKanbanView() {
  const preference = useContext(KanbanViewContext);
  if (!preference) throw new Error("KanbanViewProvider is required.");
  return preference;
}
