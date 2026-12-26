import crypto from "node:crypto";
import path from "node:path";
import { env } from "../config/env";
import { Admin, hashPassword } from "../models/Admin";
import { Biography } from "../models/Biography";
import { Booking } from "../models/Booking";
import { CareerMilestone } from "../models/CareerMilestone";
import { Collaborator } from "../models/Collaborator";
import { Event } from "../models/Event";
import { MediaItem } from "../models/MediaItem";
import { MusicRelease } from "../models/MusicRelease";
import { PressPublication } from "../models/PressPublication";
import { Production } from "../models/Production";
import { SiteSetting } from "../models/SiteSetting";
import { SocialLink } from "../models/SocialLink";
import { Subscriber } from "../models/Subscriber";
import {
  biographySeed,
  buildMediaSeed,
  buildReleasesSeed,
  collaboratorsSeed,
  eventsSeed,
  milestonesSeed,
  pressSeed,
  productionsSeed,
  settingsSeed,
  socialsSeed,
} from "./data";

export interface SeedOptions {
  /** Wipe all collections before seeding (full reset). */
  fresh?: boolean;
  verbose?: boolean;
  /** Explicit password for a newly created admin (falls back to ADMIN_PASSWORD env). */
  adminPassword?: string;
}

export interface SeedResult {
  adminEmail: string;
  adminCreated: boolean;
  generatedAdminPassword?: string;
  counts: Record<string, number>;
}

function generatePassword(): string {
  // Guaranteed letter + digit, 20 characters — fits the password policy.
  return `Hb-${crypto.randomBytes(8).toString("hex")}-${crypto.randomInt(10, 100)}`;
}

/**
 * Idempotent seed: content is upserted by a natural key, so running it again
 * refreshes seeded documents without creating duplicates. Existing admin
 * passwords are never overwritten unless `fresh` is used.
 */
export async function seedDatabase(options: SeedOptions = {}): Promise<SeedResult> {
  const { fresh = false, verbose = false, adminPassword } = options;
  const log = (...args: unknown[]) => {
    // eslint-disable-next-line no-console
    if (verbose) console.log(...args);
  };

  if (fresh) {
    log("→ Clearing existing collections (--fresh)…");
    await Promise.all([
      Admin.deleteMany({}),
      Biography.deleteMany({}),
      Booking.deleteMany({}),
      CareerMilestone.deleteMany({}),
      Collaborator.deleteMany({}),
      Event.deleteMany({}),
      MediaItem.deleteMany({}),
      MusicRelease.deleteMany({}),
      PressPublication.deleteMany({}),
      Production.deleteMany({}),
      SiteSetting.deleteMany({}),
      SocialLink.deleteMany({}),
      Subscriber.deleteMany({}),
    ]);
  }

  /* ------------------------------- Releases ------------------------------ */
  const releases = buildReleasesSeed();
  for (const release of releases) {
    const { slug, ...rest } = release;
    await MusicRelease.updateOne({ slug }, { $set: { ...rest, slug } }, { upsert: true });
  }
  log(`  ✓ Music releases: ${releases.length}`);

  /* ------------------------------ Productions ---------------------------- */
  for (const production of productionsSeed) {
    await Production.updateOne({ slug: production.slug }, { $set: production }, { upsert: true });
  }
  log(`  ✓ Productions: ${productionsSeed.length}`);

  /* ----------------------------- Collaborators --------------------------- */
  for (const collaborator of collaboratorsSeed) {
    await Collaborator.updateOne({ slug: collaborator.slug }, { $set: collaborator }, { upsert: true });
  }
  log(`  ✓ Collaborators: ${collaboratorsSeed.length}`);

  /* -------------------------------- Events ------------------------------- */
  for (const event of eventsSeed) {
    await Event.updateOne({ slug: event.slug }, { $set: event }, { upsert: true });
  }
  log(`  ✓ Events: ${eventsSeed.length}`);

  /* -------------------------------- Media -------------------------------- */
  const media = buildMediaSeed();
  for (const item of media) {
    await MediaItem.updateOne({ title: item.title }, { $set: item }, { upsert: true });
  }
  log(`  ✓ Media items: ${media.length}`);

  /* ------------------------------ Milestones ----------------------------- */
  for (const milestone of milestonesSeed) {
    await CareerMilestone.updateOne({ title: milestone.title }, { $set: milestone }, { upsert: true });
  }
  log(`  ✓ Career milestones: ${milestonesSeed.length}`);

  /* --------------------------------- Press ------------------------------- */
  for (const item of pressSeed) {
    await PressPublication.updateOne({ title: item.title }, { $set: item }, { upsert: true });
  }
  log(`  ✓ Press items: ${pressSeed.length}`);

  /* -------------------------------- Socials ------------------------------ */
  for (const social of socialsSeed) {
    await SocialLink.updateOne({ platform: social.platform }, { $set: social }, { upsert: true });
  }
  log(`  ✓ Social links: ${socialsSeed.length}`);

  /* ------------------------------- Biography ----------------------------- */
  await Biography.updateOne({ key: "main" }, { $set: biographySeed }, { upsert: true });
  log("  ✓ Biography");

  /* -------------------------------- Settings ----------------------------- */
  for (const [key, value] of Object.entries(settingsSeed)) {
    await SiteSetting.updateOne({ key }, { $set: { key, value } }, { upsert: true });
  }
  log("  ✓ Site settings (site, seo, balconyMix)");

  /* --------------------------------- Admin ------------------------------- */
  const adminEmail = env.adminEmail;
  let admin = await Admin.findOne({ email: adminEmail });
  let adminCreated = false;
  let generatedAdminPassword: string | undefined;

  if (!admin) {
    let password = adminPassword || env.adminPassword;
    if (!password) {
      password = generatePassword();
      generatedAdminPassword = password;
    }
    admin = await Admin.create({
      name: env.adminName,
      email: adminEmail,
      passwordHash: await hashPassword(password),
      role: "super_admin",
      isActive: true,
    });
    adminCreated = true;
    log(`  ✓ Administrator created: ${adminEmail}`);
  } else {
    log(`  • Administrator already exists: ${adminEmail} (unchanged)`);
  }

  return {
    adminEmail,
    adminCreated,
    generatedAdminPassword,
    counts: {
      releases: releases.length,
      productions: productionsSeed.length,
      collaborators: collaboratorsSeed.length,
      events: eventsSeed.length,
      media: media.length,
      milestones: milestonesSeed.length,
      press: pressSeed.length,
      socials: socialsSeed.length,
    },
  };
}

/** Helper used by scripts to describe the runtime environment. */
export function describeTarget(): string {
  if (env.mongoUri) {
    try {
      const parsed = new URL(env.mongoUri);
      return `${parsed.hostname}${parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : ""}`;
    } catch {
      return "(configured MONGODB_URI)";
    }
  }
  return env.isProd ? "(missing MONGODB_URI)" : "in-memory demo database";
}

// Keep `path` referenced for bundlers/platforms that tree-shake aggressively.
void path;
