import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, orderField, publishFields, verificationFields, type VerificationStatus } from "./common";

export const EVENT_SERIES = ["lekompo_balcony_mix", "lekompo_culture_chillas", "appearance", "other"] as const;
export type EventSeries = (typeof EVENT_SERIES)[number];

export const EVENT_STATUSES = ["scheduled", "cancelled", "postponed"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export interface IEvent extends Document {
  title: string;
  slug: string;
  series: EventSeries;
  date: Date;
  endDate?: Date | null;
  venue: string;
  city: string;
  province: string;
  country: string;
  description: string;
  posterImage: string;
  ticketUrl: string;
  eventStatus: EventStatus;
  featured: boolean;
  order: number;
  published: boolean;
  publishAt?: Date | null;
  verificationStatus: VerificationStatus;
  sourceUrl: string;
  verificationNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    series: { type: String, enum: EVENT_SERIES, default: "appearance", index: true },
    date: { type: Date, required: true },
    endDate: { type: Date, default: null },
    venue: { type: String, default: "", trim: true, maxlength: 200 },
    city: { type: String, default: "", trim: true, maxlength: 120 },
    province: { type: String, default: "Limpopo", trim: true, maxlength: 120 },
    country: { type: String, default: "South Africa", trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 4000 },
    posterImage: { type: String, default: "" },
    ticketUrl: { type: String, default: "", trim: true },
    eventStatus: { type: String, enum: EVENT_STATUSES, default: "scheduled" },
    featured: { type: Boolean, default: false, index: true },
    ...orderField,
    ...publishFields,
    ...verificationFields,
  },
  baseSchemaOptions
);

eventSchema.index({ published: 1, date: 1 });
eventSchema.index({ published: 1, series: 1, date: -1 });

export const Event = model<IEvent>("Event", eventSchema);
