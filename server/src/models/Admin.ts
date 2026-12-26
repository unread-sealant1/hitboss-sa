import bcrypt from "bcryptjs";
import mongoose, { Schema, model, type Document } from "mongoose";
import { baseSchemaOptions } from "./common";

export const ADMIN_ROLES = ["super_admin", "editor"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface IAdmin extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const adminSchema = new Schema<IAdmin>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ADMIN_ROLES, default: "editor" },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  baseSchemaOptions
);

adminSchema.methods.comparePassword = function (this: IAdmin, candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.passwordHash);
};

export const Admin = model<IAdmin>("Admin", adminSchema);

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}
