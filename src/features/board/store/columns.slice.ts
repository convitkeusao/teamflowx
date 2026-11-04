import { createEntityAdapter } from "@reduxjs/toolkit";
import type { BoardColumn } from "../types/kanban-api.types";
import type { ColumnDivider } from "../types/index";

export type Lane = Omit<BoardColumn, "tasks" | "dividers"> & { dividers: ColumnDivider[] };

export const columnsAdapter = createEntityAdapter<Lane>({
  sortComparer: (left, right) => left.position - right.position,
});
