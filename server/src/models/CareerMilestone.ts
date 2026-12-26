import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, orderField, publishFields, verificationFields, type VerificationStatus } from "./common";

export const MILESTONE_CATEGORIES = ["dance", "dj", "production", "lekompo", "recognition", "other"] as const;
export type MilestoneCategory = (typeof MILESTONE_CATEGORIES)[number];

export interface ICareerMilestone extends Document {
  year: string;
  sortYear: number;
  title: string;
  description: string;
  category: MilestoneCategory;
  order: number;
  published: boolean;
  publishAt?: Date | null;
  verificationStatus: VerificationStatus;
  sourceUrl: string;
  verificationNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const milestoneSchema = new Schema<ICareerMilestone>(
  {
    year: { type: String, required: true, trim: true, maxlength: 20 },
    sortYear: { type: Number, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 3000 },
    category: { type: String, enum: MILESTONE_CATEGORIES, default: "other" },
    ...orderField,
    ...publishFields,
    ...verificationFields,
  },
  baseSchemaOptions
);

milestoneSchema.index({ published: 1, sortYear: 1, order: 1 });

export const CareerMilestone = model<ICareerMilestone>("CareerMilestone", milestoneSchema);
