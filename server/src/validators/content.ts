import { z } from "zod";
import { MILESTONE_CATEGORIES } from "../models/CareerMilestone";
import { EVENT_SERIES, EVENT_STATUSES } from "../models/Event";
import { MEDIA_CATEGORIES, MEDIA_TYPES } from "../models/MediaItem";
import { RELEASE_TYPES } from "../models/MusicRelease";
import { PRESS_CATEGORIES } from "../models/PressPublication";
import { SOCIAL_PLATFORMS } from "../models/SocialLink";
import {
  assetField,
  linkList,
  linkTargetField,
  nullableDateField,
  optionalText,
  orderField,
  publishShape,
  requiredDateField,
  requiredText,
  requiredUrl,
  stringList,
  verificationShape,
} from "./common";

/* -------------------------------------------------------------------------- */
/*  Music releases                                                            */
/* -------------------------------------------------------------------------- */

const trackSchema = z.object({
  title: requiredText("Track title", 200),
  featuredArtists: stringList(20, 120),
  duration: optionalText(20),
});

export const musicReleaseCreateSchema = z.object({
  title: requiredText("Release title", 200),
  releaseType: z.enum(RELEASE_TYPES, {
    errorMap: () => ({ message: "Choose a valid release type" }),
  }).default("single"),
  releaseDate: requiredDateField("Release date"),
  artists: stringList(20, 120),
  featuredArtists: stringList(20, 120),
  description: optionalText(4000),
  coverArtwork: assetField("Cover artwork"),
  tracks: z.array(trackSchema).max(60, "No more than 60 tracks are allowed").default([]),
  streamingLinks: linkList(20),
  previewAudioUrl: requiredUrl("Preview audio URL").or(z.literal("")).default(""),
  musicVideoUrl: requiredUrl("Music video URL").or(z.literal("")).default(""),
  musicVideoYouTubeId: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9_-]*$/, "YouTube video ID contains invalid characters")
    .default(""),
  tags: stringList(20, 60),
  featured: z.boolean().default(false),
  ...publishShape,
  ...verificationShape,
});

export const musicReleaseUpdateSchema = musicReleaseCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Productions                                                               */
/* -------------------------------------------------------------------------- */

export const productionCreateSchema = z.object({
  title: requiredText("Title", 200),
  role: optionalText(80).default("Producer"),
  releaseDate: nullableDateField,
  artwork: assetField("Artwork"),
  creditedArtists: stringList(30, 120),
  collaborators: stringList(40, 120),
  description: optionalText(4000),
  highlights: stringList(20, 300),
  externalLinks: linkList(20),
  featured: z.boolean().default(false),
  order: orderField,
  ...publishShape,
  ...verificationShape,
});

export const productionUpdateSchema = productionCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Collaborators                                                             */
/* -------------------------------------------------------------------------- */

export const collaboratorCreateSchema = z.object({
  name: requiredText("Name", 120),
  role: optionalText(80),
  description: optionalText(2000),
  image: assetField("Image"),
  notableCredits: stringList(40, 160),
  featured: z.boolean().default(false),
  order: orderField,
  ...publishShape,
  ...verificationShape,
});

export const collaboratorUpdateSchema = collaboratorCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Events                                                                    */
/* -------------------------------------------------------------------------- */

export const eventCreateSchema = z.object({
  title: requiredText("Event title", 200),
  series: z
    .enum(EVENT_SERIES, { errorMap: () => ({ message: "Choose a valid event series" }) })
    .default("appearance"),
  date: requiredDateField("Event date"),
  endDate: nullableDateField,
  venue: optionalText(200),
  city: optionalText(120),
  province: optionalText(120).default("Limpopo"),
  country: optionalText(120).default("South Africa"),
  description: optionalText(4000),
  posterImage: assetField("Poster image"),
  ticketUrl: requiredUrl("Ticket URL").or(z.literal("")).default(""),
  eventStatus: z
    .enum(EVENT_STATUSES, { errorMap: () => ({ message: "Choose a valid event status" }) })
    .default("scheduled"),
  featured: z.boolean().default(false),
  order: orderField,
  ...publishShape,
  ...verificationShape,
});

export const eventUpdateSchema = eventCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Media gallery                                                             */
/* -------------------------------------------------------------------------- */

export const mediaCreateSchema = z.object({
  title: requiredText("Title", 200),
  type: z.enum(MEDIA_TYPES, { errorMap: () => ({ message: "Choose image or video" }) }).default("image"),
  category: z
    .enum(MEDIA_CATEGORIES, { errorMap: () => ({ message: "Choose a valid category" }) })
    .default("brand"),
  image: assetField("Thumbnail / image"),
  videoUrl: requiredUrl("Video URL").or(z.literal("")).default(""),
  youtubeId: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9_-]*$/, "YouTube video ID contains invalid characters")
    .default(""),
  caption: optionalText(1000),
  credit: optionalText(200),
  date: nullableDateField,
  tags: stringList(20, 60),
  series: optionalText(80),
  featured: z.boolean().default(false),
  order: orderField,
  ...publishShape,
  ...verificationShape,
});

export const mediaUpdateSchema = mediaCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Career milestones                                                         */
/* -------------------------------------------------------------------------- */

export const milestoneCreateSchema = z.object({
  year: requiredText("Year", 20),
  sortYear: z.coerce
    .number({ required_error: "Sort year is required", invalid_type_error: "Sort year must be a number" })
    .int("Sort year must be a whole number")
    .min(1950, "Sort year looks too early")
    .max(2100, "Sort year looks too late"),
  title: requiredText("Title", 200),
  description: requiredText("Description", 3000),
  category: z
    .enum(MILESTONE_CATEGORIES, { errorMap: () => ({ message: "Choose a valid category" }) })
    .default("other"),
  order: orderField,
  ...publishShape,
  ...verificationShape,
});

export const milestoneUpdateSchema = milestoneCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Press                                                                     */
/* -------------------------------------------------------------------------- */

export const pressCreateSchema = z.object({
  title: requiredText("Headline", 300),
  publication: requiredText("Publication", 160),
  author: optionalText(160),
  date: requiredDateField("Publication date"),
  excerpt: optionalText(2000),
  url: requiredUrl("Article URL"),
  category: z
    .enum(PRESS_CATEGORIES, { errorMap: () => ({ message: "Choose a valid category" }) })
    .default("feature"),
  image: assetField("Image"),
  featured: z.boolean().default(false),
  order: orderField,
  ...publishShape,
  ...verificationShape,
});

export const pressUpdateSchema = pressCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Social links                                                              */
/* -------------------------------------------------------------------------- */

export const socialCreateSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS, { errorMap: () => ({ message: "Choose a valid platform" }) }),
  label: requiredText("Label", 80),
  handle: optionalText(120),
  url: requiredUrl("Profile URL"),
  order: orderField,
  published: z.boolean().default(true),
});

export const socialUpdateSchema = socialCreateSchema.partial();

/* -------------------------------------------------------------------------- */
/*  Biography (singleton)                                                     */
/* -------------------------------------------------------------------------- */

const quoteSchema = z.object({
  text: optionalText(500),
  attribution: optionalText(200),
});

export const biographyUpdateSchema = z.object({
  headline: optionalText(200),
  subheadline: optionalText(400),
  introduction: optionalText(4000),
  paragraphs: z
    .array(z.object({ heading: optionalText(160), body: optionalText(6000) }))
    .max(30, "No more than 30 sections are allowed")
    .transform((rows) => rows.filter((row) => row.heading || row.body))
    .default([]),
  pullQuote: quoteSchema.default({ text: "", attribution: "" }),
  image: assetField("Portrait / image"),
  facts: z
    .array(z.object({ label: optionalText(80), value: optionalText(300) }))
    .max(30, "No more than 30 facts are allowed")
    .transform((rows) => rows.filter((row) => row.label || row.value))
    .default([]),
  sources: z.array(z.object({ label: requiredText("Source label", 200), url: requiredUrl("Source URL") })).max(40).default([]),
  verificationStatus: z.enum(["verified", "reported", "pending"]).default("reported"),
  verificationNote: optionalText(1000),
});

/* -------------------------------------------------------------------------- */
/*  Site settings (keyed documents)                                           */
/* -------------------------------------------------------------------------- */

export const settingValueSchemas = {
  site: z.object({
    brandName: requiredText("Brand name", 80),
    artistName: requiredText("Artist name", 120),
    tagline: requiredText("Tagline", 160),
    subTagline: optionalText(400),
    bookingEmail: z.string().trim().toLowerCase().email("Enter a valid booking email").max(180),
    bookingNote: optionalText(400),
    location: optionalText(160),
    credit: optionalText(120),
    creditUrl: linkTargetField(300),
    availabilityNote: optionalText(400),
  }),
  seo: z.object({
    defaultTitle: requiredText("Default title", 160),
    titleTemplate: requiredText("Title template", 120),
    description: requiredText("Meta description", 320),
    keywords: stringList(40, 80),
    ogImage: assetField("Share image"),
    siteUrl: requiredUrl("Site URL").or(z.literal("")).default(""),
  }),
  balconyMix: z.object({
    title: requiredText("Title", 120),
    kicker: optionalText(120),
    subtitle: optionalText(200),
    intro: optionalText(2000),
    highlights: stringList(20, 300),
    note: optionalText(800),
    ctaLabel: optionalText(60),
    ctaUrl: linkTargetField(300),
  }),
};

export type SettingKey = keyof typeof settingValueSchemas;
export const SETTING_KEYS = Object.keys(settingValueSchemas) as SettingKey[];
