import { baseApi } from "@/shared/api/base-api";
import type { AccountSession, User } from "../types";

export const accountQuery = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAccount: build.query<{ user: User }, void>({
      query: () => "/users/me",
    }),
    getAccountSessions: build.query<{ sessions: AccountSession[] }, void>({
      query: () => "/auth/sessions",
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useGetAccountQuery, useGetAccountSessionsQuery } = accountQuery;
