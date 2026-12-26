import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, orderField, publishFields, verificationFields, type VerificationStatus } from "./common";

export interface ICollaborator extends Document {
  name: string;
  slug: string;
  role: string;
  description: string;
  image: string;
  notableCredits: string[];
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

const collaboratorSchema = new Schema<ICollaborator>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, default: "", trim: true },
    description: { type: String, default: "", maxlength: 2000 },
    image: { type: String, default: "" },
    notableCredits: { type: [String], default: [] },
    featured: { type: Boolean, default: false, index: true },
    ...orderField,
    ...publishFields,
    ...verificationFields,
  },
  baseSchemaOptions
);

collaboratorSchema.index({ published: 1, order: 1 });

export const Collaborator = model<ICollaborator>("Collaborator", collaboratorSchema);
