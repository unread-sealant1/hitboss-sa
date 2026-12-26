import rateLimit from "express-rate-limit";
import type { Request, Response } from "express";

const tooMany = (message: string) => (_req: Request, res: Response) => {
  res.status(429).json({ success: false, message });
};

const shared = {
  standardHeaders: "draft-7" as const,
  legacyHeaders: false,
};

/** Baseline protection for all API routes. */
export const apiLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 900,
  handler: tooMany("Too many requests. Please slow down and try again shortly."),
});

/** Brute-force protection for the admin sign-in endpoint (only failed attempts count). */
export const authLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 12,
  skipSuccessfulRequests: true,
  handler: tooMany("Too many sign-in attempts. Please wait 15 minutes and try again."),
});

/** Stops enquiry-form spam floods. */
export const bookingLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 60 * 1000,
  limit: 10,
  handler: tooMany("Too many enquiries sent from this connection. Please try again later or email us directly."),
});

/** Stops newsletter subscription floods. */
export const newsletterLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 60 * 1000,
  limit: 25,
  handler: tooMany("Too many subscription attempts. Please try again later."),
});

/** Limits authenticated upload traffic. */
export const uploadLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 80,
  handler: tooMany("Upload limit reached. Please wait a few minutes."),
});
