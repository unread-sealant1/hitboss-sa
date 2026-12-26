import type { FieldError } from "../types";

/** Origin of the API server. Empty in local development (Vite proxies /api and /uploads). */
export const API_ORIGIN = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
export const API_BASE = `${API_ORIGIN}/api`;

export class ApiError extends Error {
  status: number;
  errors: FieldError[];

  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
  query?: Record<string, QueryValue>;
}

export interface ApiResult<T> {
  data: T;
  meta?: T extends unknown ? unknown : never;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  let url = `${API_BASE}${path}`;
  if (query) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      params.set(key, String(value));
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }
  return url;
}

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: unknown;
  message?: string;
  errors?: FieldError[];
}

/** Low-level JSON request helper. Throws ApiError with a friendly message. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<{ data: T; meta?: unknown }> {
  const { method = "GET", body, token, signal, query } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(0, "Unable to reach the server. Check your connection and try again.");
  }

  const text = await response.text();
  let payload: Envelope<T> | null = null;
  if (text) {
    try {
      payload = JSON.parse(text) as Envelope<T>;
    } catch {
      payload = null;
    }
  }

  if (!response.ok || !payload || payload.success !== true) {
    const message =
      payload?.message ||
      (response.status === 429
        ? "Too many requests. Please wait a moment and try again."
        : `Request failed (${response.status}). Please try again.`);
    throw new ApiError(response.status, message, Array.isArray(payload?.errors) ? payload.errors : []);
  }

  return { data: payload.data, meta: payload.meta };
}

/** Multipart upload used by the admin media fields. Field name must be "file". */
export async function apiUpload(file: File, token: string): Promise<{ url: string; publicId: string; provider: string }> {
  const form = new FormData();
  form.append("file", file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/admin/uploads`, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw new ApiError(0, "Unable to reach the server. Check your connection and try again.");
  }

  let payload: Envelope<{ url: string; publicId: string; provider: string }> | null = null;
  try {
    payload = (await response.json()) as Envelope<{ url: string; publicId: string; provider: string }>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.success !== true) {
    throw new ApiError(
      response.status,
      payload?.message || (response.status === 413 ? "That image is too large (maximum 8 MB)." : `Upload failed (${response.status}).`)
    );
  }
  return payload.data;
}

/**
 * Resolves a stored asset path for use in <img src> / <a href>.
 * - Absolute URLs and data URIs pass through.
 * - "/uploads/..." (local disk fallback) is served by the API origin.
 * - "/assets/..." lives in the client's public directory.
 */
export function assetUrl(path?: string | null): string {
  if (!path) return "";
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) return path;
  if (path.startsWith("/uploads/")) return `${API_ORIGIN}${path}`;
  return path;
}

/** Extracts the 11-character YouTube video ID from a URL or raw ID. */
export function parseYouTubeId(urlOrId?: string | null): string {
  if (!urlOrId) return "";
  const value = urlOrId.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  const match = value.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
  return match ? match[1] : "";
}
