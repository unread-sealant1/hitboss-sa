import type { SchemaOptions } from "mongoose";

function transformDoc(_doc: any, ret: any) {
  ret.id = String(ret._id);
  delete ret._id;
  return ret;
}

/** Shared schema options: timestamps, no __v, and `id` instead of `_id` in JSON. */
export const baseSchemaOptions: SchemaOptions<any> = {
  timestamps: true,
  versionKey: false,
  toJSON: { virtuals: true, transform: transformDoc },
  toObject: { virtuals: true, transform: transformDoc },
};

/** Draft / scheduled publishing fields. */
export const publishFields = {
  published: { type: Boolean, default: false, index: true },
  publishAt: { type: Date, default: null },
};

export const VERIFICATION_STATUSES = ["verified", "reported", "pending"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

/** Provenance fields used across content that must be verifiable. */
export const verificationFields = {
  verificationStatus: {
    type: String,
    enum: VERIFICATION_STATUSES,
    default: "pending" as VerificationStatus,
  },
  sourceUrl: { type: String, default: "", trim: true },
  verificationNote: { type: String, default: "", trim: true },
};

export const orderField = { order: { type: Number, default: 0 } };
