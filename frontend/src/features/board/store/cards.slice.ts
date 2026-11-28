import { createEntityAdapter } from "@reduxjs/toolkit";
import type { Task } from "../types/index";

export type BoardTask = Omit<Task, "column">;

export const tasksAdapter = createEntityAdapter<BoardTask>();
