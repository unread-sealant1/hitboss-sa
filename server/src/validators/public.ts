import { z } from "zod";
import { BOOKING_CATEGORIES } from "../models/Booking";
import { nullableDateField, optionalText, requiredText } from "./common";

const emailField = (label = "Email address") =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .toLowerCase()
    .email(`Enter a valid ${label.toLowerCase()}`)
    .max(180, `${label} is too long`);

/* -------------------------------------------------------------------------- */
/*  Booking / contact enquiries                                               */
/* -------------------------------------------------------------------------- */

export const bookingCreateSchema = z.object({
  name: requiredText("Full name", 120).min(2, "Please enter your full name"),
  email: emailField(),
  phone: optionalText(40).refine(
    (v) => v === "" || /^[+()\-\s0-9.]{6,40}$/.test(v),
    "Enter a valid phone number (digits, spaces, + and - only)"
  ),
  organisation: optionalText(160),
  category: z
    .enum(BOOKING_CATEGORIES, { errorMap: () => ({ message: "Choose an enquiry category" }) })
    .default("general"),
  eventDate: nullableDateField,
  eventLocation: optionalText(200),
  budget: optionalText(120),
  message: requiredText("Message", 4000).min(10, "Please share a little more detail (at least 10 characters)"),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Please confirm that you agree to be contacted about this enquiry" }),
  }),
  /** Honeypot — real visitors never fill this hidden field. */
  website: z.string().max(300).optional(),
  /** Client timestamp used to detect instant bot submissions. */
  startedAt: z.coerce.number().optional(),
});

/* -------------------------------------------------------------------------- */
/*  Newsletter                                                                */
/* -------------------------------------------------------------------------- */

export const newsletterSubscribeSchema = z.object({
  email: emailField(),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Please agree to receive occasional updates from Hitboss SA" }),
  }),
  source: optionalText(80),
  website: z.string().max(300).optional(),
  startedAt: z.coerce.number().optional(),
});

export const newsletterUnsubscribeSchema = z.object({
  token: z
    .string({ required_error: "Unsubscribe token is missing" })
    .trim()
    .min(10, "This unsubscribe link is invalid or incomplete")
    .max(200, "This unsubscribe link is invalid"),
});
