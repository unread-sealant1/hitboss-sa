/**
 * Visibility helpers for content that supports drafts and scheduled publishing.
 * A document is public when: published === true AND (publishAt is empty OR publishAt <= now).
 */
export function publishedFilter(now: Date = new Date()) {
  return {
    $or: [{ publishAt: null }, { publishAt: { $exists: false } }, { publishAt: { $lte: now } }],
    published: true,
  };
}

/** Safely combines the published/scheduled filter with any extra query (which may itself use $or). */
export function withPublished(extra: Record<string, unknown> = {}, now: Date = new Date()) {
  return { $and: [publishedFilter(now), extra] };
}

export function getPagination(
  query: Record<string, unknown>,
  defaultLimit = 12,
  maxLimit = 60
): { page: number; limit: number; skip: number } {
  const rawPage = parseInt(String(query.page ?? "1"), 10);
  const rawLimit = parseInt(String(query.limit ?? String(defaultLimit)), 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Math.min(maxLimit, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}
