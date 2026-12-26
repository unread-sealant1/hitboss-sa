import { newRowKey, type AdminFieldDef, type TrackRowValue } from "../components/admin/fields";
import type { FieldError } from "../types";
import { ApiError } from "./api";
import { fromDateInput, toDateInput } from "./format";

/* -------------------------------------------------------------------------- */
/*  Admin form <-> API payload helpers                                        */
/*  Form state uses "YYYY-MM-DD" strings for dates and stringified numbers.    */
/* -------------------------------------------------------------------------- */

function cloneDefault(value: unknown): unknown {
  if (Array.isArray(value)) return [...value];
  return value;
}

/** Builds the initial form state for a resource from its field definitions. */
export function defaultsFromFields(fields: AdminFieldDef[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const def of fields) {
    if (def.defaultValue !== undefined) {
      out[def.name] = cloneDefault(def.defaultValue);
      continue;
    }
    switch (def.type) {
      case "checkbox":
        out[def.name] = false;
        break;
      case "tags":
      case "links":
      case "tracks":
        out[def.name] = [];
        break;
      case "select":
        out[def.name] = def.options?.[0]?.value ?? "";
        break;
      default:
        out[def.name] = "";
    }
  }
  return out;
}

/** Converts an API document into controlled form state. */
export function formFromDoc(doc: Record<string, unknown>, fields: AdminFieldDef[]): Record<string, unknown> {
  const form: Record<string, unknown> = {};
  for (const def of fields) {
    const raw = doc[def.name];
    switch (def.type) {
      case "date":
        form[def.name] = toDateInput(raw as string | null | undefined);
        break;
      case "checkbox":
        form[def.name] = Boolean(raw);
        break;
      case "number":
        form[def.name] = raw === null || raw === undefined ? "" : String(raw);
        break;
      case "tags":
        form[def.name] = Array.isArray(raw) ? raw.map(String) : [];
        break;
      case "tracks":
        form[def.name] = Array.isArray(raw)
          ? (raw as Array<Record<string, unknown>>).map((track) => ({
              title: String(track.title ?? ""),
              featuredArtists: Array.isArray(track.featuredArtists) ? track.featuredArtists.map(String) : [],
              duration: String(track.duration ?? ""),
              _key: newRowKey(),
            }))
          : [];
        break;
      case "links":
        form[def.name] = Array.isArray(raw)
          ? (raw as Array<Record<string, unknown>>).map((link) => ({
              platform: String(link.platform ?? "other"),
              label: String(link.label ?? ""),
              url: String(link.url ?? ""),
            }))
          : [];
        break;
      default:
        form[def.name] = raw === null || raw === undefined ? "" : String(raw);
    }
  }
  return form;
}

/** Converts form state into the JSON payload expected by the API validators. */
export function payloadFromForm(form: Record<string, unknown>, fields: AdminFieldDef[]): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const def of fields) {
    const value = form[def.name];
    switch (def.type) {
      case "checkbox":
        payload[def.name] = Boolean(value);
        break;
      case "number": {
        const str = value === null || value === undefined ? "" : String(value).trim();
        if (str === "") {
          if (def.name === "order") payload[def.name] = 0;
          break;
        }
        payload[def.name] = Number(str);
        break;
      }
      case "date":
        payload[def.name] = fromDateInput(typeof value === "string" ? value : "");
        break;
      case "tags":
        payload[def.name] = Array.isArray(value) ? value.map(String) : [];
        break;
      case "tracks":
        payload[def.name] = (Array.isArray(value) ? (value as TrackRowValue[]) : []).map((track) => ({
          title: track.title,
          featuredArtists: track.featuredArtists ?? [],
          duration: track.duration ?? "",
        }));
        break;
      case "links":
        payload[def.name] = (Array.isArray(value) ? (value as Array<Record<string, unknown>>) : []).map((link) => ({
          platform: String(link.platform ?? "other"),
          label: String(link.label ?? ""),
          url: String(link.url ?? ""),
        }));
        break;
      default:
        payload[def.name] = value === null || value === undefined ? "" : String(value);
    }
  }
  return payload;
}

/** Lightweight client-side required checks; the server remains the source of truth. */
export function validateRequired(form: Record<string, unknown>, fields: AdminFieldDef[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const def of fields) {
    if (!def.required) continue;
    const value = form[def.name];
    const empty =
      value === null ||
      value === undefined ||
      (typeof value === "string" && value.trim() === "") ||
      (Array.isArray(value) && value.length === 0);
    if (empty) errors[def.name] = `${def.label} is required.`;
  }
  return errors;
}

/** Maps API field errors to top-level form field names. */
export function toFieldErrors(errors: FieldError[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const error of errors) {
    if (!error.field) continue;
    const key = error.field.split(".")[0];
    if (key && !out[key]) out[key] = error.message;
  }
  return out;
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}
