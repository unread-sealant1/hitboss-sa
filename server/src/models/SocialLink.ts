import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, orderField } from "./common";

export const SOCIAL_PLATFORMS = [
  "instagram",
  "tiktok",
  "youtube",
  "facebook",
  "spotify",
  "apple_music",
  "audiomack",
  "x",
  "other",
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export interface ISocialLink extends Document {
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  order: number;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const socialSchema = new Schema<ISocialLink>(
  {
    platform: { type: String, enum: SOCIAL_PLATFORMS, required: true },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    handle: { type: String, default: "", trim: true, maxlength: 120 },
    url: { type: String, required: true, trim: true },
    ...orderField,
    published: { type: Boolean, default: true },
  },
  baseSchemaOptions
);

export const SocialLink = model<ISocialLink>("SocialLink", socialSchema);
