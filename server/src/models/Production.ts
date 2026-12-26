import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions, orderField, publishFields, verificationFields, type VerificationStatus } from "./common";
import { linkSchema, type ILink } from "./subSchemas";

export interface IProduction extends Document {
  title: string;
  slug: string;
  role: string;
  releaseDate?: Date | null;
  artwork: string;
  creditedArtists: string[];
  collaborators: string[];
  description: string;
  highlights: string[];
  externalLinks: ILink[];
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

const productionSchema = new Schema<IProduction>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, default: "Producer", trim: true },
    releaseDate: { type: Date, default: null },
    artwork: { type: String, default: "" },
    creditedArtists: { type: [String], default: [] },
    collaborators: { type: [String], default: [] },
    description: { type: String, default: "", maxlength: 4000 },
    highlights: { type: [String], default: [] },
    externalLinks: { type: [linkSchema], default: [] },
    featured: { type: Boolean, default: false, index: true },
    ...orderField,
    ...publishFields,
    ...verificationFields,
  },
  baseSchemaOptions
);

productionSchema.index({ published: 1, order: 1 });

export const Production = model<IProduction>("Production", productionSchema);
