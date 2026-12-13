import { API_BASE_URL } from "@/lib/constants";
import { ApiClientError, parseApiErrorResponse } from "./errors";

export type QueryParamValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  params?: Record<string, QueryParamValue>;
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
}

function buildUrl(path: string, params?: Record<string, QueryParamValue>): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

/**
 * Typed HTTP client targeting `NEXT_PUBLIC_API_BASE_URL` with safe `204`, `FormData`,
 * `AbortSignal`, and FastAPI error parsing.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { method = "GET", params, body, headers, signal } = options;
  const targetUrl = buildUrl(path, params);

  const requestHeaders = new Headers(headers);
  let requestBody: BodyInit | undefined;

  if (body instanceof FormData) {
    // Never set multipart Content-Type manually; the browser must append the boundary.
    requestHeaders.delete("Content-Type");
    requestBody = body;
  } else if (body !== undefined) {
    if (!requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }
    requestBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiClientError({
      message: `Cannot reach backend API at ${API_BASE_URL}. Confirm the FastAPI server is running.`,
      status: 0,
      isNetworkError: true,
      details: err,
    });
  }

  if (!response.ok) {
    throw await parseApiErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    const rawText = await response.text();
    return (rawText ? JSON.parse(rawText) : undefined) as T;
  }

  return (await response.json()) as T;
}
