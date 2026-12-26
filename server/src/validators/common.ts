import { z } from "zod";
import { VERIFICATION_STATUSES } from "../models/common";

/* -------------------------------------------------------------------------- */
/*  Text helpers                                                              */
/* -------------------------------------------------------------------------- */

export const requiredText = (label: string, max = 200) =>
  z
    .string({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be text`,
    })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);

export const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .default("");

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Full http(s) URL, or empty string when left blank. */
export const urlOrEmpty = (max = 700) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => v === "" || isHttpUrl(v), "Enter a full URL beginning with http:// or https://")
    .default("");

export const requiredUrl = (label = "URL", max = 700) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .min(1, `${label} is required`)
    .max(max)
    .refine(isHttpUrl, "Enter a full URL beginning with http:// or https://");

/** Accepts an uploaded/site path (e.g. /assets/...) or an absolute http(s) URL. */
export const assetField = (label = "Image") =>
  z
    .string()
    .trim()
    .max(900)
    .refine(
      (v) => v === "" || (v.startsWith("/") && !v.startsWith("//")) || isHttpUrl(v),
      `${label} must be an uploaded image, a site path (/assets/...) or an http(s) URL`
    )
    .default("");

/** Accepts a site-relative path (/book) or an absolute http(s) URL. */
export const linkTargetField = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (v) => v === "" || (v.startsWith("/") && !v.startsWith("//")) || isHttpUrl(v),
      "Enter a site path (/...) or a full http(s) URL"
    )
    .default("");

/* -------------------------------------------------------------------------- */
/*  Date helpers                                                              */
/* -------------------------------------------------------------------------- */

const emptyToNull = (value: unknown) => (value === "" || value === null || value === undefined ? null : value);

/** A date, or null when cleared. Omitted stays undefined (safe for PATCH/partial updates). */
export const nullableDateField = z
  .preprocess(emptyToNull, z.coerce.date({ invalid_type_error: "Enter a valid date" }).nullable())
  .optional();

/** Required date (rejects empty strings). */
export const requiredDateField = (label = "Date") =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : value),
    z.coerce.date({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a valid date`,
    })
  );

/* -------------------------------------------------------------------------- */
/*  Lists & nested collections                                                */
/* -------------------------------------------------------------------------- */

export const stringList = (maxItems = 80, maxLen = 160) =>
  z
    .array(
      z.string().trim().max(maxLen, `Each entry must be ${maxLen} characters or fewer`),
      { invalid_type_error: "Must be a list of text values" }
    )
    .max(maxItems, `No more than ${maxItems} entries are allowed`)
    .transform((items) => items.map((s) => s.trim()).filter(Boolean))
    .default([]);

export const linkItemSchema = z.object({
  platform: z.string().trim().max(40).default("other"),
  label: optionalText(80),
  url: requiredUrl("Link URL"),
});

export const linkList = (maxItems = 30) =>
  z.array(linkItemSchema).max(maxItems, `No more than ${maxItems} links are allowed`).default([]);

export const orderField = z.coerce
  .number({ invalid_type_error: "Order must be a number" })
  .int("Order must be a whole number")
  .min(0, "Order cannot be negative")
  .max(99999)
  .default(0);

/* -------------------------------------------------------------------------- */
/*  Publishing & provenance (shared shapes across content models)             */
/* -------------------------------------------------------------------------- */

export const publishShape = {
  published: z.boolean().default(false),
  publishAt: nullableDateField,
};

export const verificationShape = {
  verificationStatus: z.enum(VERIFICATION_STATUSES).default("pending"),
  sourceUrl: urlOrEmpty(),
  verificationNote: optionalText(1000),
};
