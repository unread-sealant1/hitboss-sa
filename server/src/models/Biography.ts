import { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions } from "./common";

export interface IBiographySection {
  heading: string;
  body: string;
}
export interface IFact {
  label: string;
  value: string;
}
export interface ISource {
  label: string;
  url: string;
}

export interface IBiography extends Document {
  key: string;
  headline: string;
  subheadline: string;
  introduction: string;
  paragraphs: IBiographySection[];
  pullQuote: { text: string; attribution: string };
  image: string;
  facts: IFact[];
  sources: ISource[];
  verificationStatus: "verified" | "reported" | "pending";
  verificationNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const sectionSchema = new Schema<IBiographySection>(
  {
    heading: { type: String, default: "", trim: true, maxlength: 160 },
    body: { type: String, default: "", maxlength: 6000 },
  },
  { _id: false }
);

const factSchema = new Schema<IFact>(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    value: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const sourceSchema = new Schema<ISource>(
  {
    label: { type: String, required: true, trim: true, maxlength: 200 },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const biographySchema = new Schema<IBiography>(
  {
    key: { type: String, default: "main", unique: true },
    headline: { type: String, default: "", trim: true, maxlength: 200 },
    subheadline: { type: String, default: "", trim: true, maxlength: 400 },
    introduction: { type: String, default: "", maxlength: 4000 },
    paragraphs: { type: [sectionSchema], default: [] },
    pullQuote: {
      text: { type: String, default: "", maxlength: 500 },
      attribution: { type: String, default: "", maxlength: 200 },
    },
    image: { type: String, default: "" },
    facts: { type: [factSchema], default: [] },
    sources: { type: [sourceSchema], default: [] },
    verificationStatus: { type: String, enum: ["verified", "reported", "pending"], default: "reported" },
    verificationNote: { type: String, default: "" },
  },
  baseSchemaOptions
);

export const Biography = model<IBiography>("Biography", biographySchema);
