import { configureStore } from "@reduxjs/toolkit";
import { baseApi } from "@/lib/base-api";
import { kanbanMovesReducer } from "@/features/board";

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    kanbanMoves: kanbanMovesReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;
