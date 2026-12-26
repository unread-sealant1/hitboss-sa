import { z } from "zod";
import { ADMIN_ROLES } from "../models/Admin";
import { BOOKING_STATUSES } from "../models/Booking";
import { SUBSCRIBER_STATUSES } from "../models/Subscriber";
import { optionalText, requiredText } from "./common";

/* -------------------------------------------------------------------------- */
/*  Passwords & auth                                                          */
/* -------------------------------------------------------------------------- */

export const passwordSchema = z
  .string({ required_error: "Password is required", invalid_type_error: "Password must be text" })
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be 128 characters or fewer")
  .regex(/[A-Za-z]/, "Password must include at least one letter")
  .regex(/[0-9]/, "Password must include at least one number");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(180),
  password: z.string({ required_error: "Password is required" }).min(1, "Password is required").max(128),
});

export const updateMeSchema = z
  .object({
    name: requiredText("Name", 120).optional(),
    currentPassword: z.string().max(128).optional(),
    newPassword: z.union([passwordSchema, z.literal("")]).optional(),
  })
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    message: "Enter your current password to set a new one",
    path: ["currentPassword"],
  });

/* -------------------------------------------------------------------------- */
/*  Admin accounts (super_admin only)                                         */
/* -------------------------------------------------------------------------- */

const emailField = z.string().trim().toLowerCase().email("Enter a valid email address").max(180);

export const adminCreateSchema = z.object({
  name: requiredText("Name", 120),
  email: emailField,
  password: passwordSchema,
  role: z.enum(ADMIN_ROLES, { errorMap: () => ({ message: "Choose a valid role" }) }).default("editor"),
  isActive: z.boolean().default(true),
});

export const adminUpdateSchema = z.object({
  name: requiredText("Name", 120).optional(),
  email: emailField.optional(),
  password: z.union([passwordSchema, z.literal("")]).optional(),
  role: z.enum(ADMIN_ROLES, { errorMap: () => ({ message: "Choose a valid role" }) }).optional(),
  isActive: z.boolean().optional(),
});

/* -------------------------------------------------------------------------- */
/*  Bookings (admin)                                                          */
/* -------------------------------------------------------------------------- */

export const bookingAdminUpdateSchema = z.object({
  status: z
    .enum(BOOKING_STATUSES, { errorMap: () => ({ message: "Choose a valid booking status" }) })
    .optional(),
  adminNotes: optionalText(4000).optional(),
});

/* -------------------------------------------------------------------------- */
/*  Subscribers (admin)                                                       */
/* -------------------------------------------------------------------------- */

export const subscriberAdminUpdateSchema = z.object({
  status: z
    .enum(SUBSCRIBER_STATUSES, { errorMap: () => ({ message: "Choose a valid subscriber status" }) })
    .optional(),
});
