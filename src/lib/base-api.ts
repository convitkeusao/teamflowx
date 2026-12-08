import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import { api, type RequestOptions } from "./http";
import { toApiFailure, type ApiFailure } from "./api-error";

export { apiErrorMessage as queryErrorMessage } from "./api-error";

type ApiRequest = RequestOptions & { url: string };
const baseQuery: BaseQueryFn<string | ApiRequest, unknown, ApiFailure> = async (
  request,
  { signal },
) => {
  const { url, ...options } =
    typeof request === "string" ? { url: request } : request;
  try {
    return { data: await api(url, { ...options, signal }) };
  } catch (cause) {
    return { error: toApiFailure(cause) };
  }
};

export const baseApi = createApi({
  reducerPath: "teamflowApi",
  baseQuery,
  tagTypes: ["GroupDetails", "Boards", "KanbanTasks", "KanbanLabels", "TaskDetails", "TaskComments", "TaskChecklist", "MyTasks", "ProjectActivity"],
  endpoints: () => ({}),
});

export type ApiEndpointBuilder = Parameters<Parameters<typeof baseApi.injectEndpoints>[0]["endpoints"]>[0];
