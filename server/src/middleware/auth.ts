import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/ApiError";
import { verifyAdminToken } from "../utils/tokens";
import { Admin, type AdminRole } from "../models/Admin";
import { asyncHandler } from "../utils/asyncHandler";

/** Verifies the Bearer JWT and loads the current, active administrator. */
export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    throw ApiError.unauthorized("Authentication required. Please sign in.");
  }
  const token = header.slice(7).trim();
  if (!token) throw ApiError.unauthorized("Authentication required. Please sign in.");

  let payload;
  try {
    payload = verifyAdminToken(token);
  } catch {
    throw ApiError.unauthorized("Your session has expired. Please sign in again.");
  }

  const admin = await Admin.findById(payload.sub);
  if (!admin || !admin.isActive) {
    throw ApiError.unauthorized("This administrator account is no longer active.");
  }

  req.admin = { id: String(admin._id), name: admin.name, email: admin.email, role: admin.role };
  next();
});

/** Restricts a route to the given administrator roles. Must run after `authenticate`. */
export const requireRole =
  (...roles: AdminRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.admin) return next(ApiError.unauthorized());
    if (!roles.includes(req.admin.role)) {
      return next(ApiError.forbidden("You do not have permission to perform this action."));
    }
    return next();
  };
