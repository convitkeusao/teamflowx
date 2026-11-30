import { createEntityAdapter } from "@reduxjs/toolkit";
import type { BoardColumn } from "../types/kanban-api.types";

export type Lane = Omit<BoardColumn, "tasks">;

export const columnsAdapter = createEntityAdapter<Lane>({
  sortComparer: (left, right) => left.position - right.position,
});
