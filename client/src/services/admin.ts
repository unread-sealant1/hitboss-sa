import { API_BASE, ApiError, apiRequest, apiUpload, type QueryValue } from "../lib/api";
import type {
  AdminAccount,
  AdminListMeta,
  AdminRole,
  AdminUser,
  Biography,
  Booking,
  BookingStatus,
  FieldError,
  LoginResult,
  Overview,
  ResourceKey,
  SettingKey,
  SettingsMap,
  Subscriber,
  SubscriberStatus,
  UploadResult,
} from "../types";

/* ---------------------------------- Auth ---------------------------------- */

export async function login(email: string, password: string): Promise<LoginResult> {
  return (await apiRequest<LoginResult>("/admin/auth/login", { method: "POST", body: { email, password } })).data;
}

export async function fetchMe(token: string): Promise<AdminUser> {
  return (await apiRequest<AdminUser>("/admin/auth/me", { token })).data;
}

export interface UpdateMePayload {
  name?: string;
  currentPassword?: string;
  newPassword?: string;
}

export async function updateMe(token: string, payload: UpdateMePayload): Promise<AdminUser> {
  return (await apiRequest<AdminUser>("/admin/auth/me", { method: "PUT", token, body: payload })).data;
}

/* -------------------------------- Overview -------------------------------- */

export async function getOverview(token: string, signal?: AbortSignal): Promise<Overview> {
  return (await apiRequest<Overview>("/admin/overview", { token, signal })).data;
}

/* ----------------------------- Generic resources -------------------------- */

export interface ResourceListResult<T> {
  items: T[];
  meta: AdminListMeta;
}

export async function listResource<T>(
  token: string,
  resource: ResourceKey,
  query: Record<string, QueryValue>,
  signal?: AbortSignal
): Promise<ResourceListResult<T>> {
  const result = await apiRequest<T[]>(`/admin/${resource}`, { token, query, signal });
  return { items: result.data, meta: (result.meta as AdminListMeta) ?? { page: 1, limit: result.data.length, total: result.data.length, totalPages: 1, hasMore: false } };
}

export async function getResource<T>(token: string, resource: ResourceKey, id: string): Promise<T> {
  return (await apiRequest<T>(`/admin/${resource}/${id}`, { token })).data;
}

export async function createResource<T>(token: string, resource: ResourceKey, data: Record<string, unknown>): Promise<T> {
  return (await apiRequest<T>(`/admin/${resource}`, { method: "POST", token, body: data })).data;
}

export async function updateResource<T>(
  token: string,
  resource: ResourceKey,
  id: string,
  data: Record<string, unknown>
): Promise<T> {
  return (await apiRequest<T>(`/admin/${resource}/${id}`, { method: "PUT", token, body: data })).data;
}

export async function deleteResource(token: string, resource: ResourceKey, id: string): Promise<void> {
  await apiRequest(`/admin/${resource}/${id}`, { method: "DELETE", token });
}

export async function uploadImage(token: string, file: File): Promise<UploadResult> {
  return (await apiUpload(file, token)) as UploadResult;
}

/* -------------------------------- Biography ------------------------------- */

export async function getBiographyAdmin(token: string, signal?: AbortSignal): Promise<Biography> {
  return (await apiRequest<Biography>("/admin/biography", { token, signal })).data;
}

export async function updateBiographyAdmin(token: string, payload: Record<string, unknown>): Promise<Biography> {
  return (await apiRequest<Biography>("/admin/biography", { method: "PUT", token, body: payload })).data;
}

/* --------------------------------- Settings ------------------------------- */

export async function getSettingsAdmin(token: string, signal?: AbortSignal): Promise<SettingsMap> {
  return (await apiRequest<SettingsMap>("/admin/settings", { token, signal })).data;
}

export async function updateSettingAdmin<K extends SettingKey>(
  token: string,
  key: K,
  value: Record<string, unknown>
): Promise<SettingsMap[K]> {
  return (await apiRequest<SettingsMap[K]>(`/admin/settings/${key}`, { method: "PUT", token, body: value })).data;
}

/* --------------------------------- Bookings ------------------------------- */

export interface BookingsQuery {
  status?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
  [key: string]: QueryValue;
}

export async function listBookings(token: string, query: BookingsQuery, signal?: AbortSignal): Promise<ResourceListResult<Booking>> {
  const result = await apiRequest<Booking[]>("/admin/bookings", { token, query, signal });
  return { items: result.data, meta: (result.meta as AdminListMeta) ?? { page: 1, limit: 15, total: result.data.length, totalPages: 1, hasMore: false } };
}

export async function getBookingAdmin(token: string, id: string): Promise<Booking> {
  return (await apiRequest<Booking>(`/admin/bookings/${id}`, { token })).data;
}

export async function updateBookingAdmin(
  token: string,
  id: string,
  payload: { status?: BookingStatus; adminNotes?: string }
): Promise<Booking> {
  return (await apiRequest<Booking>(`/admin/bookings/${id}`, { method: "PATCH", token, body: payload })).data;
}

export async function deleteBookingAdmin(token: string, id: string): Promise<void> {
  await apiRequest(`/admin/bookings/${id}`, { method: "DELETE", token });
}

/* -------------------------------- Subscribers ----------------------------- */

export interface SubscribersQuery {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
  [key: string]: QueryValue;
}

export async function listSubscribers(
  token: string,
  query: SubscribersQuery,
  signal?: AbortSignal
): Promise<ResourceListResult<Subscriber>> {
  const result = await apiRequest<Subscriber[]>("/admin/subscribers", { token, query, signal });
  return { items: result.data, meta: (result.meta as AdminListMeta) ?? { page: 1, limit: 20, total: result.data.length, totalPages: 1, hasMore: false } };
}

export async function updateSubscriberAdmin(token: string, id: string, status: SubscriberStatus): Promise<Subscriber> {
  return (await apiRequest<Subscriber>(`/admin/subscribers/${id}`, { method: "PATCH", token, body: { status } })).data;
}

export async function deleteSubscriberAdmin(token: string, id: string): Promise<void> {
  await apiRequest(`/admin/subscribers/${id}`, { method: "DELETE", token });
}

/** Downloads the subscribers CSV (authenticated request → blob → browser download). */
export async function downloadSubscribersCsv(token: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/admin/subscribers/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new ApiError(0, "Unable to reach the server. Check your connection and try again.");
  }
  if (!response.ok) {
    let message = `Export failed (${response.status}).`;
    try {
      const payload = (await response.json()) as { message?: string };
      if (payload?.message) message = payload.message;
    } catch {
      /* ignore */
    }
    throw new ApiError(response.status, message);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "hitboss-sa-subscribers.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ---------------------------- Administrator accounts ---------------------- */

export async function listAccounts(token: string, signal?: AbortSignal): Promise<AdminAccount[]> {
  return (await apiRequest<AdminAccount[]>("/admin/accounts", { token, signal })).data;
}

export interface AccountPayload {
  name?: string;
  email?: string;
  password?: string;
  role?: AdminRole;
  isActive?: boolean;
}

export async function createAccount(token: string, payload: AccountPayload): Promise<AdminAccount> {
  return (await apiRequest<AdminAccount>("/admin/accounts", { method: "POST", token, body: payload })).data;
}

export async function updateAccount(token: string, id: string, payload: AccountPayload): Promise<AdminAccount> {
  return (await apiRequest<AdminAccount>(`/admin/accounts/${id}`, { method: "PUT", token, body: payload })).data;
}

export async function deleteAccount(token: string, id: string): Promise<void> {
  await apiRequest(`/admin/accounts/${id}`, { method: "DELETE", token });
}

/** Maps API field errors into a { field: message } dictionary. */
export function fieldErrorMap(errors: FieldError[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const error of errors) {
    if (error.field && !map[error.field]) map[error.field] = error.message;
  }
  return map;
}
