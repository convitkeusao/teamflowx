import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type NewTaskDraft = {
  id: string;
  columnId: string;
  title: string;
  error?: string;
};

const drafts = createSlice({
  name: "kanbanTaskDrafts",
  initialState: {} as Record<string, NewTaskDraft[]>,
  reducers: {
    started(state, { payload }: PayloadAction<{ boardId: string; draft: NewTaskDraft }>) {
      const entries = state[payload.boardId] ??= [];
      const existing = entries.find(({ id }) => id === payload.draft.id);
      if (existing) delete existing.error;
      else entries.push(payload.draft);
    },
    failed(state, { payload }: PayloadAction<{ boardId: string; id: string; error: string }>) {
      const draft = state[payload.boardId]?.find(({ id }) => id === payload.id);
      if (draft) draft.error = payload.error;
    },
    removed(state, { payload }: PayloadAction<{ boardId: string; id: string }>) {
      const entries = state[payload.boardId];
      if (!entries) return;
      const remaining = entries.filter(({ id }) => id !== payload.id);
      if (remaining.length) state[payload.boardId] = remaining;
      else delete state[payload.boardId];
    },
  },
});

export const taskDraftActions = drafts.actions;
export const kanbanTaskDraftsReducer = drafts.reducer;
