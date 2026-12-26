import type { Request } from "express";
import { Biography } from "../models/Biography";
import { CareerMilestone } from "../models/CareerMilestone";
import { Collaborator } from "../models/Collaborator";
import { EVENT_SERIES, Event } from "../models/Event";
import { MEDIA_CATEGORIES, MEDIA_TYPES, MediaItem } from "../models/MediaItem";
import { RELEASE_TYPES, MusicRelease } from "../models/MusicRelease";
import { PressPublication } from "../models/PressPublication";
import { Production } from "../models/Production";
import { SiteSetting } from "../models/SiteSetting";
import { SocialLink } from "../models/SocialLink";
import { settingValueSchemas, type SettingKey } from "../validators/content";
import { ApiError } from "../utils/ApiError";
import { buildMeta, sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { escapeRegex } from "../utils/slug";
import { getPagination, withPublished } from "../utils/visibility";

const SETTING_KEYS: SettingKey[] = ["site", "seo", "balconyMix"];

function queryOf(req: Request): Record<string, any> {
  return req.query as Record<string, any>;
}

/** Loads the keyed settings documents and fills any missing key with schema defaults. */
export async function getSettingsMap(): Promise<Record<SettingKey, Record<string, any>>> {
  const docs = await SiteSetting.find({ key: { $in: SETTING_KEYS } });
  const result = {} as Record<SettingKey, Record<string, any>>;
  for (const key of SETTING_KEYS) {
    const found = docs.find((doc) => doc.key === key);
    const parsed = settingValueSchemas[key].safeParse(found?.value ?? {});
    result[key] = parsed.success ? (parsed.data as Record<string, any>) : {};
  }
  return result;
}

/* -------------------------------------------------------------------------- */
/*  Site & home aggregates                                                    */
/* -------------------------------------------------------------------------- */

export const getSite = asyncHandler(async (_req, res) => {
  const [settings, socials] = await Promise.all([
    getSettingsMap(),
    SocialLink.find({ published: true }).sort({ order: 1, label: 1 }),
  ]);
  return sendSuccess(res, { settings, socials: socials.map((s) => s.toJSON()) });
});

export const getHome = asyncHandler(async (_req, res) => {
  const now = new Date();
  const [settings, socials, latestReleases, featuredProductions, videos, upcomingEvents, recentEvents, collaborators, press] =
    await Promise.all([
      getSettingsMap(),
      SocialLink.find({ published: true }).sort({ order: 1, label: 1 }),
      MusicRelease.find(withPublished({}, now)).sort({ releaseDate: -1 }).limit(6),
      Production.find(withPublished({ featured: true }, now)).sort({ order: 1, releaseDate: -1 }).limit(6),
      MediaItem.find(withPublished({ type: "video" }, now)).sort({ order: 1, date: -1 }).limit(6),
      Event.find(withPublished({ date: { $gte: now }, eventStatus: { $ne: "cancelled" } }, now)).sort({ date: 1 }).limit(4),
      Event.find(withPublished({ date: { $lt: now } }, now)).sort({ date: -1 }).limit(3),
      Collaborator.find(withPublished({ featured: true }, now)).sort({ order: 1, name: 1 }).limit(12),
      PressPublication.find(withPublished({}, now)).sort({ featured: -1, date: -1 }).limit(4),
    ]);

  let heroRelease = await MusicRelease.findOne(withPublished({ featured: true }, now)).sort({ releaseDate: -1 });
  if (!heroRelease) heroRelease = latestReleases[0] ?? null;

  return sendSuccess(res, {
    settings,
    socials: socials.map((s) => s.toJSON()),
    heroRelease: heroRelease ? heroRelease.toJSON() : null,
    latestReleases: latestReleases.map((d) => d.toJSON()),
    featuredProductions: featuredProductions.map((d) => d.toJSON()),
    videos: videos.map((d) => d.toJSON()),
    upcomingEvents: upcomingEvents.map((d) => d.toJSON()),
    recentEvents: recentEvents.map((d) => d.toJSON()),
    collaborators: collaborators.map((d) => d.toJSON()),
    press: press.map((d) => d.toJSON()),
  });
});

/* -------------------------------------------------------------------------- */
/*  Music                                                                     */
/* -------------------------------------------------------------------------- */

export const listMusic = asyncHandler(async (req, res) => {
  const q = queryOf(req);
  const { page, limit, skip } = getPagination(q, 12, 48);
  const extra: Record<string, unknown> = {};
  if (typeof q.type === "string" && (RELEASE_TYPES as readonly string[]).includes(q.type)) extra.releaseType = q.type;
  if (q.featured === "true") extra.featured = true;
  if (typeof q.tag === "string" && q.tag.trim()) extra.tags = q.tag.trim();
  if (typeof q.q === "string" && q.q.trim()) {
    const rx = new RegExp(escapeRegex(q.q.trim().slice(0, 80)), "i");
    extra.$or = [{ title: rx }, { artists: rx }, { featuredArtists: rx }, { tags: rx }];
  }
  const filter = withPublished(extra);
  const sort: Record<string, 1 | -1> = q.sort === "oldest" ? { releaseDate: 1 } : q.sort === "title" ? { title: 1 } : { releaseDate: -1 };

  const [docs, total] = await Promise.all([
    MusicRelease.find(filter).sort(sort).skip(skip).limit(limit),
    MusicRelease.countDocuments(filter),
  ]);
  return sendSuccess(res, docs.map((d) => d.toJSON()), 200, buildMeta(total, page, limit));
});

export const getMusicRelease = asyncHandler(async (req, res) => {
  const doc = await MusicRelease.findOne(withPublished({ slug: req.params.slug }));
  if (!doc) throw ApiError.notFound("That release could not be found or is not published yet.");
  return sendSuccess(res, doc.toJSON());
});

/* -------------------------------------------------------------------------- */
/*  Productions                                                               */
/* -------------------------------------------------------------------------- */

export const listProductions = asyncHandler(async (req, res) => {
  const q = queryOf(req);
  const { page, limit, skip } = getPagination(q, 12, 48);
  const extra: Record<string, unknown> = {};
  if (q.featured === "true") extra.featured = true;
  if (typeof q.q === "string" && q.q.trim()) {
    const rx = new RegExp(escapeRegex(q.q.trim().slice(0, 80)), "i");
    extra.$or = [{ title: rx }, { creditedArtists: rx }, { collaborators: rx }];
  }
  const filter = withPublished(extra);
  const [docs, total] = await Promise.all([
    Production.find(filter).sort({ order: 1, releaseDate: -1, createdAt: -1 }).skip(skip).limit(limit),
    Production.countDocuments(filter),
  ]);
  return sendSuccess(res, docs.map((d) => d.toJSON()), 200, buildMeta(total, page, limit));
});

export const getProduction = asyncHandler(async (req, res) => {
  const doc = await Production.findOne(withPublished({ slug: req.params.slug }));
  if (!doc) throw ApiError.notFound("That production could not be found or is not published yet.");
  return sendSuccess(res, doc.toJSON());
});

/* -------------------------------------------------------------------------- */
/*  Collaborators                                                             */
/* -------------------------------------------------------------------------- */

export const listCollaborators = asyncHandler(async (req, res) => {
  const q = queryOf(req);
  const extra: Record<string, unknown> = {};
  if (q.featured === "true") extra.featured = true;
  const docs = await Collaborator.find(withPublished(extra)).sort({ order: 1, name: 1 });
  return sendSuccess(res, docs.map((d) => d.toJSON()));
});

/* -------------------------------------------------------------------------- */
/*  Events                                                                    */
/* -------------------------------------------------------------------------- */

export const listEvents = asyncHandler(async (req, res) => {
  const q = queryOf(req);
  const { page, limit, skip } = getPagination(q, 24, 48);
  const now = new Date();
  const scope = q.scope === "upcoming" || q.scope === "past" ? q.scope : "all";
  const extra: Record<string, unknown> = {};
  if (scope === "upcoming") {
    extra.date = { $gte: now };
    extra.eventStatus = { $ne: "cancelled" };
  } else if (scope === "past") {
    extra.date = { $lt: now };
  }
  if (typeof q.series === "string" && (EVENT_SERIES as readonly string[]).includes(q.series)) extra.series = q.series;

  const filter = withPublished(extra, now);
  const sort: Record<string, 1 | -1> = scope === "upcoming" ? { date: 1 } : { date: -1 };

  const [docs, total] = await Promise.all([
    Event.find(filter).sort(sort).skip(skip).limit(limit),
    Event.countDocuments(filter),
  ]);
  return sendSuccess(res, docs.map((d) => d.toJSON()), 200, buildMeta(total, page, limit));
});

export const getEvent = asyncHandler(async (req, res) => {
  const doc = await Event.findOne(withPublished({ slug: req.params.slug }));
  if (!doc) throw ApiError.notFound("That event could not be found or is not published yet.");
  return sendSuccess(res, doc.toJSON());
});

/* -------------------------------------------------------------------------- */
/*  Media gallery                                                             */
/* -------------------------------------------------------------------------- */

export const listMedia = asyncHandler(async (req, res) => {
  const q = queryOf(req);
  const { page, limit, skip } = getPagination(q, 24, 60);
  const extra: Record<string, unknown> = {};
  if (typeof q.type === "string" && (MEDIA_TYPES as readonly string[]).includes(q.type)) extra.type = q.type;
  if (typeof q.category === "string" && (MEDIA_CATEGORIES as readonly string[]).includes(q.category)) extra.category = q.category;
  if (typeof q.series === "string" && q.series.trim()) extra.series = q.series.trim();
  if (q.featured === "true") extra.featured = true;

  const filter = withPublished(extra);
  const [docs, total] = await Promise.all([
    MediaItem.find(filter).sort({ order: 1, date: -1, createdAt: -1 }).skip(skip).limit(limit),
    MediaItem.countDocuments(filter),
  ]);
  return sendSuccess(res, docs.map((d) => d.toJSON()), 200, buildMeta(total, page, limit));
});

/* -------------------------------------------------------------------------- */
/*  Biography, milestones, press                                              */
/* -------------------------------------------------------------------------- */

export const getBiography = asyncHandler(async (_req, res) => {
  const doc = await Biography.findOne({ key: "main" });
  if (!doc) throw ApiError.notFound("Biography has not been published yet.");
  return sendSuccess(res, doc.toJSON());
});

export const listMilestones = asyncHandler(async (_req, res) => {
  const docs = await CareerMilestone.find(withPublished()).sort({ sortYear: 1, order: 1, createdAt: 1 });
  return sendSuccess(res, docs.map((d) => d.toJSON()));
});

export const listPress = asyncHandler(async (req, res) => {
  const q = queryOf(req);
  const { page, limit, skip } = getPagination(q, 30, 60);
  const filter = withPublished();
  const [docs, total] = await Promise.all([
    PressPublication.find(filter).sort({ featured: -1, date: -1 }).skip(skip).limit(limit),
    PressPublication.countDocuments(filter),
  ]);
  return sendSuccess(res, docs.map((d) => d.toJSON()), 200, buildMeta(total, page, limit));
});
