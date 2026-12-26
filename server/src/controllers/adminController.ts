import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Request, Response } from "express";
import { cloudinary, cloudinaryConfigured } from "../config/cloudinary";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { Admin, hashPassword } from "../models/Admin";
import { Biography } from "../models/Biography";
import { BOOKING_CATEGORIES, BOOKING_STATUSES, Booking } from "../models/Booking";
import { CareerMilestone } from "../models/CareerMilestone";
import { Collaborator } from "../models/Collaborator";
import { Event } from "../models/Event";
import { MediaItem } from "../models/MediaItem";
import { MusicRelease } from "../models/MusicRelease";
import { PressPublication } from "../models/PressPublication";
import { Production } from "../models/Production";
import { SiteSetting } from "../models/SiteSetting";
import { SUBSCRIBER_STATUSES, Subscriber } from "../models/Subscriber";
import { ALLOWED_IMAGE_TYPES } from "../middleware/upload";
import { ApiError } from "../utils/ApiError";
import { buildMeta, sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { escapeRegex } from "../utils/slug";
import { getPagination, withPublished } from "../utils/visibility";
import { biographyUpdateSchema, settingValueSchemas, type SettingKey } from "../validators/content";
import { getSettingsMap } from "./publicController";

/* -------------------------------------------------------------------------- */
/*  Overview / analytics                                                      */
/* -------------------------------------------------------------------------- */

export const getOverview = asyncHandler(async (_req, res) => {
  const now = new Date();
  const [
    releases,
    publishedReleases,
    productions,
    publishedProductions,
    collaborators,
    events,
    upcomingEventsCount,
    media,
    press,
    milestones,
    totalBookings,
    newBookings,
    subscribed,
    unsubscribed,
    recentBookings,
    recentSubscribers,
    upcomingEvents,
    latestReleases,
  ] = await Promise.all([
    MusicRelease.countDocuments(),
    MusicRelease.countDocuments(withPublished({}, now)),
    Production.countDocuments(),
    Production.countDocuments(withPublished({}, now)),
    Collaborator.countDocuments(),
    Event.countDocuments(),
    Event.countDocuments(withPublished({ date: { $gte: now }, eventStatus: { $ne: "cancelled" } }, now)),
    MediaItem.countDocuments(),
    PressPublication.countDocuments(),
    CareerMilestone.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: "new" }),
    Subscriber.countDocuments({ status: "subscribed" }),
    Subscriber.countDocuments({ status: "unsubscribed" }),
    Booking.find().sort({ createdAt: -1 }).limit(5),
    Subscriber.find().sort({ createdAt: -1 }).limit(5),
    Event.find(withPublished({ date: { $gte: now }, eventStatus: { $ne: "cancelled" } }, now)).sort({ date: 1 }).limit(5),
    MusicRelease.find(withPublished({}, now)).sort({ releaseDate: -1 }).limit(5),
  ]);

  return sendSuccess(res, {
    generatedAt: now.toISOString(),
    content: {
      releases: { total: releases, published: publishedReleases, drafts: releases - publishedReleases },
      productions: { total: productions, published: publishedProductions },
      collaborators: { total: collaborators },
      events: { total: events, upcoming: upcomingEventsCount },
      media: { total: media },
      press: { total: press },
      milestones: { total: milestones },
    },
    bookings: { total: totalBookings, new: newBookings },
    subscribers: { subscribed, unsubscribed },
    recentBookings: recentBookings.map((b) => b.toJSON()),
    recentSubscribers: recentSubscribers.map((s) => ({
      id: String(s._id),
      email: s.email,
      status: s.status,
      source: s.source,
      createdAt: s.createdAt,
    })),
    upcomingEvents: upcomingEvents.map((e) => e.toJSON()),
    latestReleases: latestReleases.map((r) => r.toJSON()),
  });
});

/* -------------------------------------------------------------------------- */
/*  Image uploads (Cloudinary when configured, local disk fallback otherwise)  */
/* -------------------------------------------------------------------------- */

function isLikelyImage(buffer: Buffer, mimetype: string): boolean {
  if (buffer.length < 12) return false;
  switch (mimetype) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    case "image/gif":
      return buffer.subarray(0, 4).toString("ascii") === "GIF8";
    case "image/webp":
      return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
    case "image/avif":
      return (
        buffer.subarray(4, 8).toString("ascii") === "ftyp" &&
        ["avif", "avis", "mif1"].includes(buffer.subarray(8, 12).toString("ascii"))
      );
    default:
      return false;
  }
}

/** POST /api/admin/uploads — multipart field name: "file". */
export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) throw ApiError.badRequest("Please choose an image file to upload (field name: file).");
  if (!isLikelyImage(file.buffer, file.mimetype)) {
    throw ApiError.badRequest("That file does not look like a valid image. Please upload a JPG, PNG, WebP, AVIF or GIF.");
  }

  if (cloudinaryConfigured) {
    try {
      const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: env.cloudinary.folder, resource_type: "image" },
          (error, uploaded) => {
            if (error || !uploaded) return reject(error || new Error("Cloudinary upload failed"));
            resolve(uploaded as { secure_url: string; public_id: string });
          }
        );
        stream.end(file.buffer);
      });
      return sendSuccess(res, { url: result.secure_url, publicId: result.public_id, provider: "cloudinary" }, 201);
    } catch (error) {
      logger.error("Cloudinary upload failed:", error);
      throw new ApiError(502, "The media storage service is unavailable right now. Please try again shortly.");
    }
  }

  await fs.promises.mkdir(env.uploadDir, { recursive: true });
  const extension = ALLOWED_IMAGE_TYPES[file.mimetype] || ".img";
  const filename = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}${extension}`;
  await fs.promises.writeFile(path.join(env.uploadDir, filename), file.buffer);
  return sendSuccess(res, { url: `/uploads/${filename}`, publicId: filename, provider: "local" }, 201);
});

/* -------------------------------------------------------------------------- */
/*  Bookings                                                                  */
/* -------------------------------------------------------------------------- */

export const adminListBookings = asyncHandler(async (req, res) => {
  const q = req.query as Record<string, any>;
  const { page, limit, skip } = getPagination(q, 15, 60);
  const filter: Record<string, any> = {};
  if (typeof q.status === "string" && (BOOKING_STATUSES as readonly string[]).includes(q.status)) filter.status = q.status;
  if (typeof q.category === "string" && (BOOKING_CATEGORIES as readonly string[]).includes(q.category)) {
    filter.category = q.category;
  }
  if (typeof q.search === "string" && q.search.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim().slice(0, 80)), "i");
    filter.$or = [{ name: rx }, { email: rx }, { organisation: rx }, { reference: rx }, { message: rx }, { eventLocation: rx }];
  }
  const [docs, total, newCount] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Booking.countDocuments(filter),
    Booking.countDocuments({ status: "new" }),
  ]);
  return sendSuccess(res, docs.map((d) => d.toJSON()), 200, { ...buildMeta(total, page, limit), newCount });
});

export const adminGetBooking = asyncHandler(async (req, res) => {
  const doc = await Booking.findById(req.params.id);
  if (!doc) throw ApiError.notFound("Booking not found.");
  return sendSuccess(res, doc.toJSON());
});

export const adminUpdateBooking = asyncHandler(async (req, res) => {
  const doc = await Booking.findById(req.params.id);
  if (!doc) throw ApiError.notFound("Booking not found.");
  const { status, adminNotes } = req.body as { status?: string; adminNotes?: string };
  if (status !== undefined) doc.status = status as typeof doc.status;
  if (adminNotes !== undefined) doc.adminNotes = adminNotes;
  await doc.save();
  return sendSuccess(res, doc.toJSON());
});

export const adminDeleteBooking = asyncHandler(async (req, res) => {
  const doc = await Booking.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound("Booking not found.");
  return sendSuccess(res, { id: String(req.params.id), deleted: true });
});

/* -------------------------------------------------------------------------- */
/*  Subscribers                                                               */
/* -------------------------------------------------------------------------- */

export const adminListSubscribers = asyncHandler(async (req, res) => {
  const q = req.query as Record<string, any>;
  const { page, limit, skip } = getPagination(q, 20, 100);
  const filter: Record<string, any> = {};
  if (typeof q.status === "string" && (SUBSCRIBER_STATUSES as readonly string[]).includes(q.status)) filter.status = q.status;
  if (typeof q.search === "string" && q.search.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim().slice(0, 80)), "i");
    filter.$or = [{ email: rx }, { source: rx }];
  }
  const [docs, total, subscribed, unsubscribed] = await Promise.all([
    Subscriber.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Subscriber.countDocuments(filter),
    Subscriber.countDocuments({ status: "subscribed" }),
    Subscriber.countDocuments({ status: "unsubscribed" }),
  ]);
  return sendSuccess(res, docs.map((d) => d.toJSON()), 200, {
    ...buildMeta(total, page, limit),
    counts: { subscribed, unsubscribed },
  });
});

export const adminUpdateSubscriber = asyncHandler(async (req, res) => {
  const doc = await Subscriber.findById(req.params.id);
  if (!doc) throw ApiError.notFound("Subscriber not found.");
  const { status } = req.body as { status?: "subscribed" | "unsubscribed" };
  if (status) {
    doc.status = status;
    doc.unsubscribedAt = status === "unsubscribed" ? new Date() : null;
    await doc.save();
  }
  return sendSuccess(res, doc.toJSON());
});

export const adminDeleteSubscriber = asyncHandler(async (req, res) => {
  const doc = await Subscriber.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound("Subscriber not found.");
  return sendSuccess(res, { id: String(req.params.id), deleted: true });
});

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  // Guard against spreadsheet formula injection.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** GET /api/admin/subscribers/export — downloads all subscribers as CSV. */
export const adminExportSubscribers = asyncHandler(async (_req, res) => {
  const subscribers = await Subscriber.find({}).sort({ createdAt: -1 });
  const header = ["email", "status", "source", "consent", "created_at", "unsubscribed_at"].join(",");
  const rows = subscribers.map((s) =>
    [
      csvCell(s.email),
      csvCell(s.status),
      csvCell(s.source),
      csvCell(s.consent ? "yes" : "no"),
      csvCell(s.createdAt.toISOString()),
      csvCell(s.unsubscribedAt ? s.unsubscribedAt.toISOString() : ""),
    ].join(",")
  );
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="hitboss-sa-subscribers.csv"');
  return res.send([header, ...rows].join("\r\n"));
});

/* -------------------------------------------------------------------------- */
/*  Settings                                                                  */
/* -------------------------------------------------------------------------- */

export const adminGetSettings = asyncHandler(async (_req, res) => {
  return sendSuccess(res, await getSettingsMap());
});

export const adminUpdateSetting = asyncHandler(async (req, res) => {
  const key = req.params.key as SettingKey;
  const schema = settingValueSchemas[key];
  if (!schema) throw ApiError.notFound("Unknown settings section.");

  // Throws ZodError → formatted as a 422 field-level response by the error middleware.
  const value = await schema.parseAsync(req.body ?? {});
  const doc = await SiteSetting.findOneAndUpdate(
    { key },
    { $set: { value } },
    { upsert: true, new: true, runValidators: true }
  );
  return sendSuccess(res, doc.value);
});

/* -------------------------------------------------------------------------- */
/*  Biography                                                                 */
/* -------------------------------------------------------------------------- */

export const adminGetBiography = asyncHandler(async (_req, res) => {
  const doc = await Biography.findOne({ key: "main" });
  return sendSuccess(res, doc ? doc.toJSON() : { key: "main" });
});

export const adminUpdateBiography = asyncHandler(async (req, res) => {
  const value = await biographyUpdateSchema.parseAsync(req.body ?? {});
  const doc = await Biography.findOneAndUpdate(
    { key: "main" },
    { $set: { ...value, key: "main" } },
    { upsert: true, new: true, runValidators: true }
  );
  return sendSuccess(res, doc.toJSON());
});

/* -------------------------------------------------------------------------- */
/*  Administrator accounts (super_admin only)                                 */
/* -------------------------------------------------------------------------- */

function serializeAccount(admin: {
  _id: unknown;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive,
    lastLoginAt: admin.lastLoginAt ?? null,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
  };
}

export const adminListAccounts = asyncHandler(async (_req, res) => {
  const admins = await Admin.find({}).sort({ createdAt: 1 });
  return sendSuccess(res, admins.map((a) => serializeAccount(a)));
});

export const adminCreateAccount = asyncHandler(async (req, res) => {
  const { name, email, password, role, isActive } = req.body as {
    name: string;
    email: string;
    password: string;
    role: "super_admin" | "editor";
    isActive: boolean;
  };
  const existing = await Admin.findOne({ email });
  if (existing) throw ApiError.conflict("An administrator with this email already exists.");

  const admin = await Admin.create({
    name,
    email,
    role,
    isActive,
    passwordHash: await hashPassword(password),
  });
  return sendSuccess(res, serializeAccount(admin), 201);
});

export const adminUpdateAccount = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.params.id).select("+passwordHash");
  if (!admin) throw ApiError.notFound("Administrator not found.");

  const { name, email, password, role, isActive } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: "super_admin" | "editor";
    isActive?: boolean;
  };
  const isSelf = String(admin._id) === req.admin!.id;

  if (isSelf && isActive === false) throw ApiError.badRequest("You cannot deactivate your own account.");
  if (isSelf && role && role !== admin.role) throw ApiError.badRequest("You cannot change your own role.");

  const nextRole = role ?? admin.role;
  const nextActive = isActive ?? admin.isActive;
  if (admin.role === "super_admin" && admin.isActive && !(nextRole === "super_admin" && nextActive)) {
    const otherActiveSupers = await Admin.countDocuments({
      role: "super_admin",
      isActive: true,
      _id: { $ne: admin._id },
    });
    if (otherActiveSupers < 1) throw ApiError.badRequest("At least one active super admin must remain.");
  }

  if (email && email !== admin.email) {
    const duplicate = await Admin.findOne({ email, _id: { $ne: admin._id } });
    if (duplicate) throw ApiError.conflict("An administrator with this email already exists.");
    admin.email = email;
  }
  if (name !== undefined) admin.name = name;
  admin.role = nextRole;
  admin.isActive = nextActive;
  if (password) admin.passwordHash = await hashPassword(password);

  await admin.save();
  return sendSuccess(res, serializeAccount(admin));
});

export const adminDeleteAccount = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.params.id);
  if (!admin) throw ApiError.notFound("Administrator not found.");
  if (String(admin._id) === req.admin!.id) throw ApiError.badRequest("You cannot delete your own account.");

  if (admin.role === "super_admin" && admin.isActive) {
    const otherActiveSupers = await Admin.countDocuments({
      role: "super_admin",
      isActive: true,
      _id: { $ne: admin._id },
    });
    if (otherActiveSupers < 1) throw ApiError.badRequest("At least one active super admin must remain.");
  }

  await admin.deleteOne();
  return sendSuccess(res, { id: String(req.params.id), deleted: true });
});
