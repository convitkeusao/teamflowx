export type ApiFailure = {
  status: number | "FETCH_ERROR" | "PARSING_ERROR";
  message: string;
  code?: string;
  details?: string[];
};

type ErrorMetadata = Pick<ApiFailure, "code" | "details"> & ErrorOptions;

export class ApiError extends Error {
  readonly status: ApiFailure["status"];
  readonly code?: string;
  readonly details?: string[];

  constructor(message: string, status: ApiFailure["status"], metadata: ErrorMetadata = {}) {
    super(message, metadata);
    this.name = "ApiError";
    this.status = status;
    this.code = metadata.code;
    this.details = metadata.details;
  }
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function messages(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => nonEmptyString(item) !== undefined)
    : [];
}

export function responseError(status: number, body: unknown): ApiError {
  const payload = typeof body === "object" && body !== null ? body : {};
  const message = "message" in payload ? payload.message : undefined;
  const messageList = messages(message);
  const details = "details" in payload ? messages(payload.details) : messageList;
  const error = "error" in payload ? nonEmptyString(payload.error) : undefined;
  const code = "code" in payload ? nonEmptyString(payload.code) : undefined;

  return new ApiError(
    nonEmptyString(message) ?? (messageList.join(" ") || error || `Yêu cầu thất bại (${status}).`),
    status,
    { code, details: details.length ? details : undefined },
  );
}

export function apiErrorMessage(error: unknown, fallback = "Đã xảy ra lỗi. Vui lòng thử lại."): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    return nonEmptyString(error.message) ?? fallback;
  }
  return fallback;
}

export function toApiFailure(cause: unknown): ApiFailure {
  if (cause instanceof ApiError) {
    const { status, message, code, details } = cause;
    return {
      status,
      message,
      ...(code === undefined ? {} : { code }),
      ...(details === undefined ? {} : { details }),
    };
  }
  return { status: "FETCH_ERROR", message: apiErrorMessage(cause, "Không thể thực hiện yêu cầu.") };
}
