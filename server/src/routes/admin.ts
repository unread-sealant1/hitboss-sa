import { Router } from "express";
import {
  adminCreateAccount,
  adminDeleteAccount,
  adminDeleteBooking,
  adminDeleteSubscriber,
  adminExportSubscribers,
  adminGetBiography,
  adminGetBooking,
  adminGetSettings,
  adminListAccounts,
  adminListBookings,
  adminListSubscribers,
  adminUpdateAccount,
  adminUpdateBiography,
  adminUpdateBooking,
  adminUpdateSetting,
  adminUpdateSubscriber,
  getOverview,
  uploadImage,
} from "../controllers/adminController";
import { login, me, updateMe } from "../controllers/authController";
import { createCrudController, type CrudConfig } from "../controllers/crudFactory";
import { authenticate, requireRole } from "../middleware/auth";
import { authLimiter, uploadLimiter } from "../middleware/rateLimit";
import { upload } from "../middleware/upload";
import { validate } from "../middleware/validate";
import { CareerMilestone } from "../models/CareerMilestone";
import { Collaborator } from "../models/Collaborator";
import { Event } from "../models/Event";
import { MediaItem } from "../models/MediaItem";
import { MusicRelease } from "../models/MusicRelease";
import { PressPublication } from "../models/PressPublication";
import { Production } from "../models/Production";
import { SocialLink } from "../models/SocialLink";
import {
  adminCreateSchema,
  adminUpdateSchema,
  bookingAdminUpdateSchema,
  loginSchema,
  subscriberAdminUpdateSchema,
  updateMeSchema,
} from "../validators/admin";
import {
  collaboratorCreateSchema,
  collaboratorUpdateSchema,
  eventCreateSchema,
  eventUpdateSchema,
  mediaCreateSchema,
  mediaUpdateSchema,
  milestoneCreateSchema,
  milestoneUpdateSchema,
  musicReleaseCreateSchema,
  musicReleaseUpdateSchema,
  pressCreateSchema,
  pressUpdateSchema,
  productionCreateSchema,
  productionUpdateSchema,
  socialCreateSchema,
  socialUpdateSchema,
} from "../validators/content";

const router = Router();

/* -------------------------------------------------------------------------- */
/*  Publicly reachable admin endpoints                                         */
/* -------------------------------------------------------------------------- */

router.post("/auth/login", authLimiter, validate(loginSchema), login);

/* -------------------------------------------------------------------------- */
/*  Everything below requires a valid, active administrator                    */
/* -------------------------------------------------------------------------- */

router.use(authenticate);

router.get("/auth/me", me);
router.put("/auth/me", validate(updateMeSchema), updateMe);

router.get("/overview", getOverview);

/* Image uploads (multipart field: "file") */
router.post("/uploads", uploadLimiter, upload.single("file"), uploadImage);

/* Biography (singleton) */
router.get("/biography", adminGetBiography);
router.put("/biography", adminUpdateBiography);

/* Site settings (keyed: site | seo | balconyMix) */
router.get("/settings", adminGetSettings);
router.put("/settings/:key", adminUpdateSetting);

/* Bookings */
router.get("/bookings", adminListBookings);
router.get("/bookings/:id", adminGetBooking);
router.patch("/bookings/:id", validate(bookingAdminUpdateSchema), adminUpdateBooking);
router.delete("/bookings/:id", requireRole("super_admin"), adminDeleteBooking);

/* Newsletter subscribers */
router.get("/subscribers/export", adminExportSubscribers);
router.get("/subscribers", adminListSubscribers);
router.patch("/subscribers/:id", validate(subscriberAdminUpdateSchema), adminUpdateSubscriber);
router.delete("/subscribers/:id", requireRole("super_admin"), adminDeleteSubscriber);

/* Admin accounts — super admin only */
router.get("/accounts", requireRole("super_admin"), adminListAccounts);
router.post("/accounts", requireRole("super_admin"), validate(adminCreateSchema), adminCreateAccount);
router.put("/accounts/:id", requireRole("super_admin"), validate(adminUpdateSchema), adminUpdateAccount);
router.delete("/accounts/:id", requireRole("super_admin"), adminDeleteAccount);

/* -------------------------------------------------------------------------- */
/*  Content resources (CRUD)                                                   */
/* -------------------------------------------------------------------------- */

function mountResource(path: string, config: CrudConfig) {
  const controller = createCrudController(config);
  router
    .route(path)
    .get(controller.list)
    .post(validate(config.createSchema), controller.create);
  router
    .route(`${path}/:id`)
    .get(controller.getOne)
    .put(validate(config.updateSchema), controller.update)
    .patch(validate(config.updateSchema), controller.update)
    .delete(requireRole("super_admin"), controller.remove);
}

mountResource("/music", {
  model: MusicRelease,
  label: "Release",
  createSchema: musicReleaseCreateSchema,
  updateSchema: musicReleaseUpdateSchema,
  slugFrom: (data) => String(data.title || ""),
  filters: {
    strings: ["releaseType", "verificationStatus"],
    booleans: ["published", "featured"],
    searchFields: ["title", "artists", "featuredArtists", "tags"],
  },
  sorts: {
    newest: { releaseDate: -1 },
    oldest: { releaseDate: 1 },
    title: { title: 1 },
    updated: { updatedAt: -1 },
  },
  defaultSort: { releaseDate: -1 },
  defaultLimit: 15,
});

mountResource("/productions", {
  model: Production,
  label: "Production",
  createSchema: productionCreateSchema,
  updateSchema: productionUpdateSchema,
  slugFrom: (data) => String(data.title || ""),
  filters: {
    strings: ["verificationStatus"],
    booleans: ["published", "featured"],
    searchFields: ["title", "creditedArtists", "collaborators"],
  },
  sorts: { order: { order: 1, releaseDate: -1 }, newest: { releaseDate: -1 }, title: { title: 1 } },
  defaultSort: { order: 1, releaseDate: -1 },
  defaultLimit: 15,
});

mountResource("/collaborators", {
  model: Collaborator,
  label: "Collaborator",
  createSchema: collaboratorCreateSchema,
  updateSchema: collaboratorUpdateSchema,
  slugFrom: (data) => String(data.name || ""),
  filters: {
    booleans: ["published", "featured"],
    searchFields: ["name", "role", "notableCredits"],
  },
  sorts: { order: { order: 1, name: 1 }, name: { name: 1 }, newest: { createdAt: -1 } },
  defaultSort: { order: 1, name: 1 },
  defaultLimit: 20,
});

mountResource("/events", {
  model: Event,
  label: "Event",
  createSchema: eventCreateSchema,
  updateSchema: eventUpdateSchema,
  slugFrom: (data) => String(data.title || ""),
  filters: {
    strings: ["series", "eventStatus", "verificationStatus"],
    booleans: ["published", "featured"],
    searchFields: ["title", "venue", "city"],
  },
  sorts: { newest: { date: -1 }, oldest: { date: 1 }, title: { title: 1 } },
  defaultSort: { date: -1 },
  defaultLimit: 15,
});

mountResource("/media", {
  model: MediaItem,
  label: "Media item",
  createSchema: mediaCreateSchema,
  updateSchema: mediaUpdateSchema,
  filters: {
    strings: ["type", "category", "series", "verificationStatus"],
    booleans: ["published", "featured"],
    searchFields: ["title", "caption", "tags", "series"],
  },
  sorts: { order: { order: 1 }, newest: { date: -1 }, title: { title: 1 } },
  defaultSort: { order: 1, createdAt: -1 },
  defaultLimit: 20,
});

mountResource("/milestones", {
  model: CareerMilestone,
  label: "Milestone",
  createSchema: milestoneCreateSchema,
  updateSchema: milestoneUpdateSchema,
  filters: {
    strings: ["category", "verificationStatus"],
    booleans: ["published"],
    searchFields: ["title", "description", "year"],
  },
  sorts: { chronological: { sortYear: 1, order: 1 }, newest: { sortYear: -1 } },
  defaultSort: { sortYear: 1, order: 1 },
  defaultLimit: 30,
});

mountResource("/press", {
  model: PressPublication,
  label: "Press item",
  createSchema: pressCreateSchema,
  updateSchema: pressUpdateSchema,
  filters: {
    strings: ["category", "verificationStatus"],
    booleans: ["published", "featured"],
    searchFields: ["title", "publication", "excerpt"],
  },
  sorts: { newest: { date: -1 }, oldest: { date: 1 } },
  defaultSort: { date: -1 },
  defaultLimit: 15,
});

mountResource("/socials", {
  model: SocialLink,
  label: "Social link",
  createSchema: socialCreateSchema,
  updateSchema: socialUpdateSchema,
  filters: {
    strings: ["platform"],
    booleans: ["published"],
    searchFields: ["label", "handle", "platform"],
  },
  sorts: { order: { order: 1 }, newest: { createdAt: -1 } },
  defaultSort: { order: 1 },
  defaultLimit: 30,
});

export default router;
