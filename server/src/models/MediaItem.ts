import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, orderField, publishFields, verificationFields, type VerificationStatus } from "./common";

export const MEDIA_TYPES = ["image", "video"] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export const MEDIA_CATEGORIES = ["studio", "live", "behind-the-scenes", "visualiser", "event", "brand", "press"] as const;
export type MediaCategory = (typeof MEDIA_CATEGORIES)[number];

export interface IMediaItem extends Document {
  title: string;
  type: MediaType;
  category: MediaCategory;
  image: string;
  videoUrl: string;
  youtubeId: string;
  caption: string;
  credit: string;
  date?: Date | null;
  tags: string[];
  series: string;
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

const mediaSchema = new Schema<IMediaItem>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    type: { type: String, enum: MEDIA_TYPES, default: "image", index: true },
    category: { type: String, enum: MEDIA_CATEGORIES, default: "brand", index: true },
    image: { type: String, default: "" },
    videoUrl: { type: String, default: "", trim: true },
    youtubeId: { type: String, default: "", trim: true },
    caption: { type: String, default: "", maxlength: 1000 },
    credit: { type: String, default: "", trim: true, maxlength: 200 },
    date: { type: Date, default: null },
    tags: { type: [String], default: [], index: true },
    series: { type: String, default: "", trim: true, index: true },
    featured: { type: Boolean, default: false, index: true },
    ...orderField,
    ...publishFields,
    ...verificationFields,
  },
  baseSchemaOptions
);

mediaSchema.index({ published: 1, order: 1 });

export const MediaItem = model<IMediaItem>("MediaItem", mediaSchema);
