import { Subscriber } from "../models/Subscriber";
import { logger } from "../config/logger";
import { ApiError } from "../utils/ApiError";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { hashIp, randomToken } from "../utils/tokens";

export const CONSENT_TEXT =
  "I agree to receive occasional news, release updates and event announcements from Hitboss SA. I can unsubscribe at any time.";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"*".repeat(Math.max(1, local.length - visible.length))}@${domain}`;
}

function isFilteredSubmission(website?: string, startedAt?: number): boolean {
  if (website && website.trim()) return true;
  const elapsed = typeof startedAt === "number" ? Date.now() - startedAt : null;
  return elapsed !== null && elapsed >= 0 && elapsed < 1200;
}

/**
 * Newsletter subscribe.
 * - Validates + normalises the email (zod middleware).
 * - De-duplicates: an existing active subscriber gets an idempotent 200 response.
 * - An unsubscribed address is reactivated rather than duplicated.
 * - Records consent text, source and a hashed IP for the audit trail.
 *
 * Note: transactional email delivery is not configured in this build, so the
 * unsubscribe token is returned to the browser (and visible to admins) so the
 * unsubscribe flow can be used immediately. With an email provider configured
 * this token would be emailed instead.
 */
export const subscribe = asyncHandler(async (req, res) => {
  const data = req.body as { email: string; consent: boolean; source: string; website?: string; startedAt?: number };

  if (isFilteredSubmission(data.website, data.startedAt)) {
    logger.warn("Newsletter signup discarded by spam filter.");
    return sendSuccess(res, { status: "subscribed", message: "You're on the list. Welcome to the movement." }, 201);
  }

  const email = data.email.toLowerCase().trim();
  const source = (data.source || "website").slice(0, 80);
  const ipHash = hashIp(req.ip);
  const existing = await Subscriber.findOne({ email });

  if (existing) {
    if (existing.status === "subscribed") {
      return sendSuccess(res, {
        status: "subscribed",
        alreadySubscribed: true,
        unsubscribeToken: existing.unsubscribeToken,
        message: "You're already on the list — thank you for following Hitboss SA.",
      });
    }
    existing.status = "subscribed";
    existing.unsubscribedAt = null;
    existing.consent = true;
    existing.consentText = CONSENT_TEXT;
    existing.source = source || existing.source;
    existing.ipHash = ipHash;
    await existing.save();
    logger.info("Newsletter subscription reactivated.");
    return sendSuccess(res, {
      status: "subscribed",
      alreadySubscribed: false,
      unsubscribeToken: existing.unsubscribeToken,
      message: "Welcome back — your subscription has been reactivated.",
    });
  }

  const subscriber = await Subscriber.create({
    email,
    status: "subscribed",
    unsubscribeToken: randomToken(24),
    consent: true,
    consentText: CONSENT_TEXT,
    source,
    ipHash,
  });
  logger.info("New newsletter subscriber added.");

  return sendSuccess(
    res,
    {
      status: "subscribed",
      alreadySubscribed: false,
      unsubscribeToken: subscriber.unsubscribeToken,
      message: "You're on the list. Welcome to the movement.",
    },
    201
  );
});

/** Unsubscribe with the token issued at signup. Idempotent for already-unsubscribed tokens. */
export const unsubscribe = asyncHandler(async (req, res) => {
  const { token } = req.body as { token: string };
  const subscriber = await Subscriber.findOne({ unsubscribeToken: token });
  if (!subscriber) {
    throw ApiError.notFound("This unsubscribe link is invalid. Please use the link from your subscription confirmation.");
  }
  const masked = maskEmail(subscriber.email);
  if (subscriber.status === "unsubscribed") {
    return sendSuccess(res, {
      status: "unsubscribed",
      email: masked,
      alreadyUnsubscribed: true,
      message: "This address is already unsubscribed.",
    });
  }
  subscriber.status = "unsubscribed";
  subscriber.unsubscribedAt = new Date();
  await subscriber.save();
  logger.info("Newsletter subscriber unsubscribed.");
  return sendSuccess(res, {
    status: "unsubscribed",
    email: masked,
    alreadyUnsubscribed: false,
    message: "You've been unsubscribed. You will not receive further newsletter emails.",
  });
});
