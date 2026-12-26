import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, orderField, publishFields, verificationFields, type VerificationStatus } from "./common";

export const PRESS_CATEGORIES = ["feature", "interview", "news", "profile", "review", "other"] as const;
export type PressCategory = (typeof PRESS_CATEGORIES)[number];

export interface IPressPublication extends Document {
  title: string;
  publication: string;
  author: string;
  date: Date;
  excerpt: string;
  url: string;
  category: PressCategory;
  image: string;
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

const pressSchema = new Schema<IPressPublication>(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    publication: { type: String, required: true, trim: true, maxlength: 160 },
    author: { type: String, default: "", trim: true, maxlength: 160 },
    date: { type: Date, required: true },
    excerpt: { type: String, default: "", maxlength: 2000 },
    url: { type: String, required: true, trim: true },
    category: { type: String, enum: PRESS_CATEGORIES, default: "feature" },
    image: { type: String, default: "" },
    featured: { type: Boolean, default: false, index: true },
    ...orderField,
    ...publishFields,
    ...verificationFields,
  },
  baseSchemaOptions
);

pressSchema.index({ published: 1, date: -1 });

export const PressPublication = model<IPressPublication>("PressPublication", pressSchema);
