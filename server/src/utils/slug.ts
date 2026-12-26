import slugifyLib from "slugify";
import type { Model } from "mongoose";

export function toSlug(input: string): string {
  return (
    slugifyLib(input, { lower: true, strict: true, trim: true, locale: "en" }) ||
    `item-${Date.now().toString(36)}`
  );
}

/**
 * Generates a collision-free slug for a model by appending -2, -3, … when needed.
 */
export async function ensureUniqueSlug(
  model: Model<any>,
  source: string,
  excludeId?: string,
  explicitSlug?: string
): Promise<string> {
  const base = toSlug(explicitSlug && explicitSlug.trim() ? explicitSlug : source);
  let candidate = base;
  let n = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await model.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    candidate = `${base}-${n++}`;
  }
  return candidate;
}

/** Escapes user input before using it inside a MongoDB RegExp query. */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
