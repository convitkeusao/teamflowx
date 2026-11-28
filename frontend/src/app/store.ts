import { configureStore } from "@reduxjs/toolkit";
import { useDispatch } from "react-redux";
import { baseApi } from "@/shared/api/base-api";
import { kanbanMovesReducer } from "@/features/kanban/state/kanban-moves";

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    kanbanMoves: kanbanMovesReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;
