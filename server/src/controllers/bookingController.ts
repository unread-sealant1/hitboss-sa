import crypto from "node:crypto";
import { Booking } from "../models/Booking";
import { hashIp } from "../utils/tokens";
import { logger } from "../config/logger";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";

/** Human-friendly, hard-to-guess reference such as HB-261220-A1B2C3D4. */
export function createBookingReference(): string {
  const now = new Date();
  const datePart = `${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(
    now.getUTCDate()
  ).padStart(2, "0")}`;
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `HB-${datePart}-${randomPart}`;
}

/**
 * Public booking / contact enquiry endpoint.
 * Spam protection: layered rate limiting + hidden honeypot + minimum completion time,
 * plus short-window duplicate suppression for double-clicks.
 */
export const createBooking = asyncHandler(async (req, res) => {
  const data = req.body as {
    name: string;
    email: string;
    phone: string;
    organisation: string;
    category: string;
    eventDate?: Date | null;
    eventLocation: string;
    budget: string;
    message: string;
    consent: boolean;
    website?: string;
    startedAt?: number;
  };

  const elapsed = typeof data.startedAt === "number" ? Date.now() - data.startedAt : null;
  const honeypotFilled = Boolean(data.website && data.website.trim());
  const submittedTooFast = elapsed !== null && elapsed >= 0 && elapsed < 1200;

  if (honeypotFilled || submittedTooFast) {
    // Silently accept so bots cannot tell they were filtered; nothing is stored.
    logger.warn(`Booking submission discarded by spam filter (honeypot=${honeypotFilled}, tooFast=${submittedTooFast}).`);
    return sendSuccess(res, { reference: createBookingReference(), createdAt: new Date().toISOString() }, 201);
  }

  // Double-submit protection: identical enquiry from the same email within 10 minutes.
  const recentCutoff = new Date(Date.now() - 10 * 60 * 1000);
  const duplicate = await Booking.findOne({
    email: data.email,
    message: data.message,
    createdAt: { $gte: recentCutoff },
  });
  if (duplicate) {
    return sendSuccess(res, { reference: duplicate.reference, createdAt: duplicate.createdAt }, 200);
  }

  const booking = await Booking.create({
    reference: createBookingReference(),
    name: data.name,
    email: data.email,
    phone: data.phone,
    organisation: data.organisation,
    category: data.category,
    eventDate: data.eventDate ?? null,
    eventLocation: data.eventLocation,
    budget: data.budget,
    message: data.message,
    consent: data.consent,
    status: "new",
    meta: {
      ipHash: hashIp(req.ip),
      userAgent: String(req.headers["user-agent"] || "").slice(0, 300),
    },
  });

  logger.info(`New booking enquiry ${booking.reference} (${booking.category}) received.`);
  return sendSuccess(res, { reference: booking.reference, createdAt: booking.createdAt }, 201);
});
