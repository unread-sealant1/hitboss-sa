import { apiRequest, type QueryValue } from "../lib/api";
import type {
  Biography,
  BookingPayload,
  BookingResult,
  CareerMilestone,
  Collaborator,
  EventScope,
  HomeData,
  MediaItem,
  MusicEvent,
  MusicRelease,
  PaginationMeta,
  PressPublication,
  Production,
  SiteData,
  SubscribePayload,
  SubscribeResult,
  UnsubscribeResult,
} from "../types";

async function list<T>(
  path: string,
  query?: Record<string, QueryValue>,
  signal?: AbortSignal
): Promise<{ items: T[]; meta: PaginationMeta }> {
  const result = await apiRequest<T[]>(path, { query, signal });
  return { items: result.data, meta: (result.meta as PaginationMeta) ?? { page: 1, limit: result.data.length, total: result.data.length, totalPages: 1, hasMore: false } };
}

/* ------------------------------- Site & home ------------------------------ */

export async function getSite(signal?: AbortSignal): Promise<SiteData> {
  return (await apiRequest<SiteData>("/site", { signal })).data;
}

export async function getHome(signal?: AbortSignal): Promise<HomeData> {
  return (await apiRequest<HomeData>("/home", { signal })).data;
}

/* --------------------------------- Music ---------------------------------- */

export interface MusicQuery {
  type?: string;
  q?: string;
  sort?: string;
  featured?: string;
  tag?: string;
  page?: number;
  limit?: number;
  [key: string]: QueryValue;
}

export function listMusic(query: MusicQuery = {}, signal?: AbortSignal) {
  return list<MusicRelease>("/music", query, signal);
}

export async function getMusicRelease(slug: string, signal?: AbortSignal): Promise<MusicRelease> {
  return (await apiRequest<MusicRelease>(`/music/${encodeURIComponent(slug)}`, { signal })).data;
}

/* ------------------------------ Productions ------------------------------- */

export interface ProductionsQuery {
  featured?: string;
  q?: string;
  page?: number;
  limit?: number;
  [key: string]: QueryValue;
}

export function listProductions(query: ProductionsQuery = {}, signal?: AbortSignal) {
  return list<Production>("/productions", query, signal);
}

/* ------------------------------ Collaborators ----------------------------- */

export async function listCollaborators(signal?: AbortSignal): Promise<Collaborator[]> {
  return (await apiRequest<Collaborator[]>("/collaborators", { signal })).data;
}

/* --------------------------------- Events --------------------------------- */

export interface EventsQuery {
  scope?: EventScope;
  series?: string;
  page?: number;
  limit?: number;
  [key: string]: QueryValue;
}

export function listEvents(query: EventsQuery = {}, signal?: AbortSignal) {
  return list<MusicEvent>("/events", query, signal);
}

export async function getEvent(slug: string, signal?: AbortSignal): Promise<MusicEvent> {
  return (await apiRequest<MusicEvent>(`/events/${encodeURIComponent(slug)}`, { signal })).data;
}

/* ---------------------------------- Media --------------------------------- */

export interface MediaQuery {
  type?: string;
  category?: string;
  series?: string;
  featured?: string;
  page?: number;
  limit?: number;
  [key: string]: QueryValue;
}

export function listMedia(query: MediaQuery = {}, signal?: AbortSignal) {
  return list<MediaItem>("/media", query, signal);
}

/* --------------------------- Biography & heritage ------------------------- */

export async function getBiography(signal?: AbortSignal): Promise<Biography> {
  return (await apiRequest<Biography>("/biography", { signal })).data;
}

export async function listMilestones(signal?: AbortSignal): Promise<CareerMilestone[]> {
  return (await apiRequest<CareerMilestone[]>("/milestones", { signal })).data;
}

export function listPress(query: { page?: number; limit?: number } = {}, signal?: AbortSignal) {
  return list<PressPublication>("/press", query, signal);
}

/* ------------------------------ Public forms ------------------------------ */

export async function submitBooking(payload: BookingPayload): Promise<BookingResult> {
  return (await apiRequest<BookingResult>("/bookings", { method: "POST", body: payload })).data;
}

export async function subscribeNewsletter(payload: SubscribePayload): Promise<SubscribeResult> {
  return (await apiRequest<SubscribeResult>("/newsletter/subscribe", { method: "POST", body: payload })).data;
}

export async function unsubscribeNewsletter(token: string): Promise<UnsubscribeResult> {
  return (await apiRequest<UnsubscribeResult>("/newsletter/unsubscribe", { method: "POST", body: { token } })).data;
}
