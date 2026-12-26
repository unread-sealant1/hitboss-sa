import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions } from "./common";

export const SUBSCRIBER_STATUSES = ["subscribed", "unsubscribed"] as const;
export type SubscriberStatus = (typeof SUBSCRIBER_STATUSES)[number];

export interface ISubscriber extends Document {
  email: string;
  status: SubscriberStatus;
  unsubscribeToken: string;
  consent: boolean;
  consentText: string;
  source: string;
  ipHash: string;
  unsubscribedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const subscriberSchema = new Schema<ISubscriber>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    status: { type: String, enum: SUBSCRIBER_STATUSES, default: "subscribed", index: true },
    unsubscribeToken: { type: String, required: true, unique: true },
    consent: { type: Boolean, default: true },
    consentText: { type: String, default: "" },
    source: { type: String, default: "website", maxlength: 80 },
    ipHash: { type: String, default: "" },
    unsubscribedAt: { type: Date, default: null },
  },
  baseSchemaOptions
);

export const Subscriber = model<ISubscriber>("Subscriber", subscriberSchema);
