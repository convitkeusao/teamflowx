import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import { api, ApiError, type RequestOptions } from "./http";

type ApiRequest = RequestOptions & { url: string };
type QueryError = { status: number | "FETCH_ERROR"; message: string };

const baseQuery: BaseQueryFn<string | ApiRequest, unknown, QueryError> = async (
  request,
  { signal },
) => {
  const { url, ...options } =
    typeof request === "string" ? { url: request } : request;
  try {
    return { data: await api(url, { ...options, signal }) };
  } catch (cause) {
    return {
      error: {
        status: cause instanceof ApiError ? cause.status : "FETCH_ERROR",
        message:
          cause instanceof Error
            ? cause.message
            : "Không thể thực hiện yêu cầu.",
      },
    };
  }
};

export const baseApi = createApi({
  reducerPath: "teamflowApi",
  baseQuery,
  tagTypes: ["GroupDetails", "Boards", "KanbanTasks", "KanbanLabels", "TaskDetails", "TaskComments", "TaskChecklist", "MyTasks", "ProjectActivity"],
  endpoints: () => ({}),
});

export type ApiEndpointBuilder = Parameters<Parameters<typeof baseApi.injectEndpoints>[0]["endpoints"]>[0];

export function queryErrorMessage(
  error: unknown,
  fallback = "Đã xảy ra lỗi. Vui lòng thử lại.",
) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}
