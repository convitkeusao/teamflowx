import { useMemo } from "react";

export function useFilteredItems<Item>(items: readonly Item[], search: string, getText: (item: Item) => string) {
  const query = search.trim().toLocaleLowerCase("vi");
  return useMemo(
    () => query ? items.filter((item) => getText(item).toLocaleLowerCase("vi").includes(query)) : items,
    [items, getText, query],
  );
}
