/* -------------------------------------------------------------------------- */
/*  Shared API contracts (mirrors server/src/models)                          */
/* -------------------------------------------------------------------------- */

export type VerificationStatus = "verified" | "reported" | "pending";
export type ReleaseType = "single" | "ep" | "album" | "mixtape" | "dj_mix";
export type EventSeries = "lekompo_balcony_mix" | "lekompo_culture_chillas" | "appearance" | "other";
export type EventStatus = "scheduled" | "cancelled" | "postponed";
export type MediaType = "image" | "video";
export type MediaCategory = "studio" | "live" | "behind-the-scenes" | "visualiser" | "event" | "brand" | "press";
export type PressCategory = "feature" | "interview" | "news" | "profile" | "review" | "other";
export type MilestoneCategory = "dance" | "dj" | "production" | "lekompo" | "recognition" | "other";
export type SocialPlatform =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "facebook"
  | "spotify"
  | "apple_music"
  | "audiomack"
  | "x"
  | "other";
export type BookingCategory = "performance" | "production" | "collaboration" | "partnership" | "general";
export type BookingStatus = "new" | "in_review" | "responded" | "closed" | "spam";
export type SubscriberStatus = "subscribed" | "unsubscribed";
export type AdminRole = "super_admin" | "editor";

export interface BaseDoc {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface LinkItem {
  platform: string;
  label?: string;
  url: string;
}

export interface Track {
  title: string;
  featuredArtists: string[];
  duration?: string;
}

export interface PublishFields {
  published: boolean;
  publishAt?: string | null;
}

export interface ProvenanceFields {
  verificationStatus: VerificationStatus;
  sourceUrl: string;
  verificationNote: string;
}

export interface MusicRelease extends BaseDoc, PublishFields, ProvenanceFields {
  title: string;
  slug: string;
  releaseType: ReleaseType;
  releaseDate: string;
  artists: string[];
  featuredArtists: string[];
  description: string;
  coverArtwork: string;
  tracks: Track[];
  streamingLinks: LinkItem[];
  previewAudioUrl: string;
  musicVideoUrl: string;
  musicVideoYouTubeId: string;
  tags: string[];
  featured: boolean;
}

export interface Production extends BaseDoc, PublishFields, ProvenanceFields {
  title: string;
  slug: string;
  role: string;
  releaseDate?: string | null;
  artwork: string;
  creditedArtists: string[];
  collaborators: string[];
  description: string;
  highlights: string[];
  externalLinks: LinkItem[];
  featured: boolean;
  order: number;
}

export interface Collaborator extends BaseDoc, PublishFields, ProvenanceFields {
  name: string;
  slug: string;
  role: string;
  description: string;
  image: string;
  notableCredits: string[];
  featured: boolean;
  order: number;
}

export interface MusicEvent extends BaseDoc, PublishFields, ProvenanceFields {
  title: string;
  slug: string;
  series: EventSeries;
  date: string;
  endDate?: string | null;
  venue: string;
  city: string;
  province: string;
  country: string;
  description: string;
  posterImage: string;
  ticketUrl: string;
  eventStatus: EventStatus;
  featured: boolean;
  order: number;
}

export interface MediaItem extends BaseDoc, PublishFields, ProvenanceFields {
  title: string;
  type: MediaType;
  category: MediaCategory;
  image: string;
  videoUrl: string;
  youtubeId: string;
  caption: string;
  credit: string;
  date?: string | null;
  tags: string[];
  series: string;
  featured: boolean;
  order: number;
}

export interface CareerMilestone extends BaseDoc, PublishFields, ProvenanceFields {
  year: string;
  sortYear: number;
  title: string;
  description: string;
  category: MilestoneCategory;
  order: number;
}

export interface PressPublication extends BaseDoc, PublishFields, ProvenanceFields {
  title: string;
  publication: string;
  author: string;
  date: string;
  excerpt: string;
  url: string;
  category: PressCategory;
  image: string;
  featured: boolean;
  order: number;
}

export interface SocialLink extends BaseDoc {
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  order: number;
  published: boolean;
}

export interface BiographySection {
  heading: string;
  body: string;
}

export interface BiographyFact {
  label: string;
  value: string;
}

export interface BiographySource {
  label: string;
  url: string;
}

export interface Biography {
  id: string;
  key: string;
  headline: string;
  subheadline: string;
  introduction: string;
  paragraphs: BiographySection[];
  pullQuote: { text: string; attribution: string };
  image: string;
  facts: BiographyFact[];
  sources: BiographySource[];
  verificationStatus: VerificationStatus;
  verificationNote: string;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------- Settings -------------------------------- */

export interface SiteConfig {
  brandName: string;
  artistName: string;
  tagline: string;
  subTagline: string;
  bookingEmail: string;
  bookingNote: string;
  location: string;
  credit: string;
  creditUrl: string;
  availabilityNote: string;
}

export interface SeoConfig {
  defaultTitle: string;
  titleTemplate: string;
  description: string;
  keywords: string[];
  ogImage: string;
  siteUrl: string;
}

export interface BalconyMixConfig {
  title: string;
  kicker: string;
  subtitle: string;
  intro: string;
  highlights: string[];
  note: string;
  ctaLabel: string;
  ctaUrl: string;
}

export interface SettingsMap {
  site: SiteConfig;
  seo: SeoConfig;
  balconyMix: BalconyMixConfig;
}

export type SettingKey = keyof SettingsMap;

/* ------------------------------ Public API ------------------------------- */

export interface SiteData {
  settings: SettingsMap;
  socials: SocialLink[];
}

export interface HomeData extends SiteData {
  heroRelease: MusicRelease | null;
  latestReleases: MusicRelease[];
  featuredProductions: Production[];
  videos: MediaItem[];
  upcomingEvents: MusicEvent[];
  recentEvents: MusicEvent[];
  collaborators: Collaborator[];
  press: PressPublication[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export type EventScope = "upcoming" | "past" | "all";

export interface BookingPayload {
  name: string;
  email: string;
  phone: string;
  organisation: string;
  category: BookingCategory;
  eventDate: string | null;
  eventLocation: string;
  budget: string;
  message: string;
  consent: boolean;
  website?: string;
  startedAt?: number;
}

export interface BookingResult {
  reference: string;
  createdAt: string;
}

export interface SubscribePayload {
  email: string;
  consent: boolean;
  source?: string;
  website?: string;
  startedAt?: number;
}

export interface SubscribeResult {
  status: SubscriberStatus;
  alreadySubscribed: boolean;
  unsubscribeToken: string;
  message: string;
}

export interface UnsubscribeResult {
  status: SubscriberStatus;
  email: string;
  alreadyUnsubscribed: boolean;
  message: string;
}

/* ------------------------------- Admin API ------------------------------- */

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: string | null;
}

export interface AdminAccount extends AdminUser {
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResult {
  token: string;
  expiresIn: string;
  admin: AdminUser;
}

export interface Overview {
  generatedAt: string;
  content: {
    releases: { total: number; published: number; drafts: number };
    productions: { total: number; published: number };
    collaborators: { total: number };
    events: { total: number; upcoming: number };
    media: { total: number };
    press: { total: number };
    milestones: { total: number };
  };
  bookings: { total: number; new: number };
  subscribers: { subscribed: number; unsubscribed: number };
  recentBookings: Booking[];
  recentSubscribers: Array<Pick<Subscriber, "id" | "email" | "status" | "source" | "createdAt">>;
  upcomingEvents: MusicEvent[];
  latestReleases: MusicRelease[];
}

export interface Booking extends BaseDoc {
  reference: string;
  name: string;
  email: string;
  phone: string;
  organisation: string;
  category: BookingCategory;
  eventDate?: string | null;
  eventLocation: string;
  budget: string;
  message: string;
  consent: boolean;
  status: BookingStatus;
  adminNotes: string;
  meta?: { ipHash?: string; userAgent?: string };
}

export interface Subscriber extends BaseDoc {
  email: string;
  status: SubscriberStatus;
  unsubscribeToken: string;
  consent: boolean;
  consentText: string;
  source: string;
  ipHash: string;
  unsubscribedAt?: string | null;
}

export interface UploadResult {
  url: string;
  publicId: string;
  provider: "cloudinary" | "local";
}

export interface FieldError {
  field: string;
  message: string;
}

export interface AdminListMeta extends PaginationMeta {
  newCount?: number;
  counts?: { subscribed: number; unsubscribed: number };
}

/* ------------------------------- Helpers --------------------------------- */

export type ResourceKey =
  | "music"
  | "productions"
  | "collaborators"
  | "events"
  | "media"
  | "milestones"
  | "press"
  | "socials";
