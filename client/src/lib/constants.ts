import type {
  BalconyMixConfig,
  BookingCategory,
  BookingStatus,
  EventSeries,
  EventStatus,
  MediaCategory,
  MediaType,
  MilestoneCategory,
  PressCategory,
  ReleaseType,
  SeoConfig,
  SiteConfig,
  SocialPlatform,
  VerificationStatus,
} from "../types";

/* -------------------------------------------------------------------------- */
/*  Fallback settings (used only until /api/site responds, or if it fails)    */
/* -------------------------------------------------------------------------- */

export const FALLBACK_SITE: SiteConfig = {
  brandName: "Hitboss SA",
  artistName: "Clarence Mangena",
  tagline: "THE SOUND. THE CULTURE. THE MOVEMENT.",
  subTagline:
    "Official home of Hitboss SA — Lekompo producer, DJ and founder of the Lekompo Balcony Mix.",
  bookingEmail: "",
  bookingNote: "",
  location: "Polokwane, Limpopo, South Africa",
  credit: "Developed by CM Software Solutions",
  creditUrl: "",
  availabilityNote: "",
};

export const FALLBACK_SEO: SeoConfig = {
  defaultTitle: "Hitboss SA — Official Website | The Sound. The Culture. The Movement.",
  titleTemplate: "%s | Hitboss SA",
  description:
    "Official website of Hitboss SA (Clarence Mangena) — Lekompo producer, DJ and founder of the Lekompo Balcony Mix. Explore the music, productions, events, media and booking enquiries.",
  keywords: ["Hitboss SA", "Lekompo", "Lekompo Balcony Mix", "Limpopo music", "South African producer"],
  ogImage: "/assets/images/og-image.jpg",
  siteUrl: "",
};

export const FALLBACK_BALCONY_MIX: BalconyMixConfig = {
  title: "Lekompo Balcony Mix",
  kicker: "A Hitboss SA platform",
  subtitle: "From the balcony to the Rugby Field.",
  intro:
    "Lekompo Balcony Mix is the event and mix series founded by Hitboss SA — a platform for the Lekompo sound with live editions and a catalogue of Balcony Mix EPs.",
  highlights: [],
  note: "",
  ctaLabel: "Enquire about the next edition",
  ctaUrl: "/book",
};

/* -------------------------------------------------------------------------- */
/*  Navigation                                                                */
/* -------------------------------------------------------------------------- */

export interface NavLink {
  label: string;
  to: string;
}

export const NAV_LINKS: NavLink[] = [
  { label: "Music", to: "/music" },
  { label: "About", to: "/about" },
  { label: "Productions", to: "/productions" },
  { label: "Events", to: "/events" },
  { label: "Media", to: "/media" },
  { label: "Balcony Mix", to: "/lekompo-balcony-mix" },
];

export const FOOTER_EXPLORE_LINKS: NavLink[] = [
  { label: "Home", to: "/" },
  ...NAV_LINKS,
  { label: "Book Hitboss", to: "/book" },
];

/* -------------------------------------------------------------------------- */
/*  Labels & option lists                                                     */
/* -------------------------------------------------------------------------- */

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

export const RELEASE_TYPE_LABELS: Record<ReleaseType, string> = {
  single: "Single",
  ep: "EP",
  album: "Album",
  mixtape: "Mixtape",
  dj_mix: "DJ Mix",
};

export const RELEASE_TYPE_OPTIONS: Option<ReleaseType>[] = (
  Object.keys(RELEASE_TYPE_LABELS) as ReleaseType[]
).map((value) => ({ value, label: RELEASE_TYPE_LABELS[value] }));

export const EVENT_SERIES_LABELS: Record<EventSeries, string> = {
  lekompo_balcony_mix: "Lekompo Balcony Mix",
  lekompo_culture_chillas: "Lekompo Culture Chillas Mix",
  appearance: "Appearance",
  other: "Other",
};

export const EVENT_SERIES_OPTIONS: Option<EventSeries>[] = (
  Object.keys(EVENT_SERIES_LABELS) as EventSeries[]
).map((value) => ({ value, label: EVENT_SERIES_LABELS[value] }));

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  scheduled: "Scheduled",
  cancelled: "Cancelled",
  postponed: "Postponed",
};

export const EVENT_STATUS_OPTIONS: Option<EventStatus>[] = (
  Object.keys(EVENT_STATUS_LABELS) as EventStatus[]
).map((value) => ({ value, label: EVENT_STATUS_LABELS[value] }));

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  image: "Image",
  video: "Video",
};

export const MEDIA_CATEGORY_LABELS: Record<MediaCategory, string> = {
  brand: "Artwork",
  visualiser: "Visualisers",
  "behind-the-scenes": "Behind the scenes",
  studio: "Studio",
  live: "Live",
  event: "Events",
  press: "Press",
};

export const MEDIA_CATEGORY_OPTIONS: Option<MediaCategory>[] = (
  Object.keys(MEDIA_CATEGORY_LABELS) as MediaCategory[]
).map((value) => ({ value, label: MEDIA_CATEGORY_LABELS[value] }));

export const PRESS_CATEGORY_LABELS: Record<PressCategory, string> = {
  feature: "Feature",
  interview: "Interview",
  news: "News",
  profile: "Profile",
  review: "Review",
  other: "Other",
};

export const PRESS_CATEGORY_OPTIONS: Option<PressCategory>[] = (
  Object.keys(PRESS_CATEGORY_LABELS) as PressCategory[]
).map((value) => ({ value, label: PRESS_CATEGORY_LABELS[value] }));

export const MILESTONE_CATEGORY_LABELS: Record<MilestoneCategory, string> = {
  dance: "Dance",
  dj: "DJ",
  production: "Production",
  lekompo: "Lekompo",
  recognition: "Recognition",
  other: "Other",
};

export const MILESTONE_CATEGORY_OPTIONS: Option<MilestoneCategory>[] = (
  Object.keys(MILESTONE_CATEGORY_LABELS) as MilestoneCategory[]
).map((value) => ({ value, label: MILESTONE_CATEGORY_LABELS[value] }));

export const BOOKING_CATEGORY_LABELS: Record<BookingCategory, string> = {
  performance: "Performance booking",
  production: "Music production",
  collaboration: "Artist collaboration",
  partnership: "Event partnership",
  general: "General enquiry",
};

export const BOOKING_CATEGORY_OPTIONS: Option<BookingCategory>[] = (
  Object.keys(BOOKING_CATEGORY_LABELS) as BookingCategory[]
).map((value) => ({ value, label: BOOKING_CATEGORY_LABELS[value] }));

export const BOOKING_CATEGORY_DESCRIPTIONS: Record<BookingCategory, string> = {
  performance: "Festivals, clubs, private events and headline appearances.",
  production: "Beats, features, mixing and full record production.",
  collaboration: "Artist features, writing rooms and joint releases.",
  partnership: "Brands, promoters, venues and event series.",
  general: "Press, speaking, mentorship and everything else.",
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  new: "New",
  in_review: "In review",
  responded: "Responded",
  closed: "Closed",
  spam: "Spam",
};

export const BOOKING_STATUS_OPTIONS: Option<BookingStatus>[] = (
  Object.keys(BOOKING_STATUS_LABELS) as BookingStatus[]
).map((value) => ({ value, label: BOOKING_STATUS_LABELS[value] }));

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  verified: "Verified",
  reported: "Reported",
  pending: "Awaiting confirmation",
};

export const VERIFICATION_OPTIONS: Option<VerificationStatus>[] = [
  { value: "verified", label: "Verified — confirmed by a primary source" },
  { value: "reported", label: "Reported — published by a credible outlet" },
  { value: "pending", label: "Pending — awaiting artist confirmation" },
];

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  "instagram",
  "tiktok",
  "youtube",
  "facebook",
  "spotify",
  "apple_music",
  "audiomack",
  "x",
  "other",
];

export const SOCIAL_PLATFORM_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  facebook: "Facebook",
  spotify: "Spotify",
  apple_music: "Apple Music",
  audiomack: "Audiomack",
  x: "X",
  other: "Other",
};

export const SOCIAL_PLATFORM_OPTIONS: Option<SocialPlatform>[] = SOCIAL_PLATFORMS.map((value) => ({
  value,
  label: SOCIAL_PLATFORM_LABELS[value],
}));

export const STREAMING_PLATFORMS: Option[] = [
  { value: "spotify", label: "Spotify" },
  { value: "apple_music", label: "Apple Music" },
  { value: "youtube", label: "YouTube" },
  { value: "audiomack", label: "Audiomack" },
  { value: "deezer", label: "Deezer" },
  { value: "boomplay", label: "Boomplay" },
  { value: "soundcloud", label: "SoundCloud" },
  { value: "tidal", label: "TIDAL" },
  { value: "other", label: "Other" },
];

export const ADMIN_ROLE_LABELS: Record<string, string> = {
  super_admin: "Super admin",
  editor: "Editor",
};
