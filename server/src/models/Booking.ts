import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions } from "./common";

export const BOOKING_CATEGORIES = ["performance", "production", "collaboration", "partnership", "general"] as const;
export type BookingCategory = (typeof BOOKING_CATEGORIES)[number];

export const BOOKING_STATUSES = ["new", "in_review", "responded", "closed", "spam"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface IBooking extends Document {
  reference: string;
  name: string;
  email: string;
  phone: string;
  organisation: string;
  category: BookingCategory;
  eventDate?: Date | null;
  eventLocation: string;
  budget: string;
  message: string;
  consent: boolean;
  status: BookingStatus;
  adminNotes: string;
  meta: { ipHash: string; userAgent: string };
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    reference: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    organisation: { type: String, default: "", trim: true, maxlength: 160 },
    category: { type: String, enum: BOOKING_CATEGORIES, default: "general", index: true },
    eventDate: { type: Date, default: null },
    eventLocation: { type: String, default: "", trim: true, maxlength: 200 },
    budget: { type: String, default: "", trim: true, maxlength: 120 },
    message: { type: String, required: true, maxlength: 4000 },
    consent: { type: Boolean, default: true },
    status: { type: String, enum: BOOKING_STATUSES, default: "new", index: true },
    adminNotes: { type: String, default: "", maxlength: 4000 },
    meta: {
      ipHash: { type: String, default: "" },
      userAgent: { type: String, default: "" },
    },
  },
  baseSchemaOptions
);

bookingSchema.index({ createdAt: -1 });

export const Booking = model<IBooking>("Booking", bookingSchema);
