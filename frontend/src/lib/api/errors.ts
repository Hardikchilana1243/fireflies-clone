import type { ApiErrorResponse, ApiValidationIssue } from "./types";

export class ApiClientError extends Error {
  readonly status: number;
  readonly isNetworkError: boolean;
  readonly details?: unknown;

  constructor({
    message,
    status = 0,
    isNetworkError = false,
    details,
  }: {
    message: string;
    status?: number;
    isNetworkError?: boolean;
    details?: unknown;
  }) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.isNetworkError = isNetworkError;
    this.details = details;
  }
}

export function isApiClientError(error: unknown): error is ApiClientError {
  return error instanceof ApiClientError;
}

function formatValidationIssue(issue: ApiValidationIssue): string {
  const field = issue.loc
    .filter((segment) => segment !== "body" && segment !== "query")
    .join(".");
  return field ? `${field}: ${issue.msg}` : issue.msg;
}

/** Extract readable FastAPI error details without exposing raw payloads. */
export async function parseApiErrorResponse(response: Response): Promise<ApiClientError> {
  let message = `Request failed (${response.status} ${response.statusText || "Error"}).`;
  let details: unknown;

  try {
    const text = await response.text();
    if (text) {
      try {
        const parsed = JSON.parse(text) as Partial<ApiErrorResponse>;
        details = parsed;
        if (typeof parsed.detail === "string" && parsed.detail.trim()) {
          message = parsed.detail.trim();
        } else if (Array.isArray(parsed.detail) && parsed.detail.length > 0) {
          message = parsed.detail.map(formatValidationIssue).join("; ");
        }
      } catch {
        message = text.slice(0, 240);
      }
    }
  } catch {
    // Keep fallback status message when response body cannot be read.
  }

  return new ApiClientError({
    message,
    status: response.status,
    isNetworkError: false,
    details,
  });
}

export function getUserFriendlyErrorMessage(
  error: unknown,
  fallback = "Unable to complete the request. Please verify the backend API is running."
): string {
  if (isApiClientError(error)) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
