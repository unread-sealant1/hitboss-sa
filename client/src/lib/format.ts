/** Formatting helpers. Event/release dates are stored at midday UTC and always displayed in UTC. */

const DATE_LOCALE = "en-GB";

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "11 December 2026" (UTC). */
export function formatDate(value: string | Date | null | undefined, fallback = "Date TBC"): string {
  const date = toDate(value);
  if (!date) return fallback;
  return date.toLocaleDateString(DATE_LOCALE, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** "11 Dec 2026" (UTC). */
export function formatDateShort(value: string | Date | null | undefined, fallback = "TBC"): string {
  const date = toDate(value);
  if (!date) return fallback;
  return date.toLocaleDateString(DATE_LOCALE, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

/** "December 2026" (UTC). */
export function formatMonthYear(value: string | Date | null | undefined, fallback = ""): string {
  const date = toDate(value);
  if (!date) return fallback;
  return date.toLocaleDateString(DATE_LOCALE, { month: "long", year: "numeric", timeZone: "UTC" });
}

export function formatYear(value: string | Date | null | undefined, fallback = ""): string {
  const date = toDate(value);
  if (!date) return fallback;
  return String(date.getUTCFullYear());
}

/** Splits a date into editorial fragments: { day: "05", month: "DEC", year: "2026" } (UTC). */
export function dateParts(value: string | Date | null | undefined): { day: string; month: string; monthLong: string; year: string } {
  const date = toDate(value);
  if (!date) return { day: "--", month: "---", monthLong: "Date", year: "TBC" };
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleDateString(DATE_LOCALE, { month: "short", timeZone: "UTC" }).toUpperCase();
  const monthLong = date.toLocaleDateString(DATE_LOCALE, { month: "long", timeZone: "UTC" });
  return { day, month, monthLong, year: String(date.getUTCFullYear()) };
}

/** "21 Dec 2026, 14:05" in the viewer's local timezone (used for admin timestamps). */
export function formatDateTime(value: string | Date | null | undefined, fallback = "—"): string {
  const date = toDate(value);
  if (!date) return fallback;
  return date.toLocaleString(DATE_LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** ISO date → "YYYY-MM-DD" in UTC for <input type="date">. */
export function toDateInput(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" → midday UTC ISO string, so the calendar date never shifts between timezones. */
export function fromDateInput(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  return `${trimmed}T12:00:00.000Z`;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function initials(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function joinNames(names: string[], limit?: number): string {
  const list = limit ? names.slice(0, limit) : names;
  if (list.length <= 1) return list[0] ?? "";
  if (list.length === 2) return `${list[0]} & ${list[1]}`;
  return `${list.slice(0, -1).join(", ")} & ${list[list.length - 1]}`;
}

/** Billing line for a release: "A & B feat. C", skipping featured names already listed as primary artists. */
export function releaseArtistsLine(release: { artists: string[]; featuredArtists: string[] }): string {
  const primary = release.artists.length ? release.artists : release.featuredArtists;
  const primaryKeys = new Set(primary.map((name) => name.trim().toLowerCase()));
  const featured = release.featuredArtists.filter((name) => !primaryKeys.has(name.trim().toLowerCase()));
  const base = joinNames(primary);
  return featured.length ? `${base} feat. ${joinNames(featured)}` : base;
}

/** Returns a human label for a link platform key. */
export function linkPlatformLabel(platform: string): string {
  const map: Record<string, string> = {
    spotify: "Spotify",
    apple_music: "Apple Music",
    apple: "Apple Music",
    youtube: "YouTube",
    audiomack: "Audiomack",
    deezer: "Deezer",
    boomplay: "Boomplay",
    tidal: "TIDAL",
    soundcloud: "SoundCloud",
    instagram: "Instagram",
    tiktok: "TikTok",
    facebook: "Facebook",
    x: "X",
    website: "Website",
    other: "Link",
  };
  return map[platform?.toLowerCase()] ?? (platform ? platform.charAt(0).toUpperCase() + platform.slice(1) : "Link");
}

/** Truncates text on a word boundary. */
export function truncate(text: string, max: number): string {
  if (!text || text.length <= max) return text || "";
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).trimEnd()}…`;
}

/** Smoothly scrolls to an element id (respecting reduced motion). */
export function scrollToId(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}
