import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions } from "./common";

export const SETTING_KEYS = ["site", "seo", "balconyMix"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export interface ISiteSetting extends Document {
  key: SettingKey;
  value: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const siteSettingSchema = new Schema<ISiteSetting>(
  {
    key: { type: String, enum: SETTING_KEYS, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  baseSchemaOptions
);

export const SiteSetting = model<ISiteSetting>("SiteSetting", siteSettingSchema);
