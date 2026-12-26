import { env } from "../config/env";
import { logger } from "../config/logger";
import { Admin, hashPassword } from "../models/Admin";
import { ApiError } from "../utils/ApiError";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { signAdminToken } from "../utils/tokens";

function serializeAdmin(admin: { _id: unknown; name: string; email: string; role: string; isActive?: boolean; lastLoginAt?: Date | null }) {
  return {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive ?? true,
    lastLoginAt: admin.lastLoginAt ?? null,
  };
}

/** POST /api/admin/auth/login — rate limited, generic error messages. */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  const admin = await Admin.findOne({ email }).select("+passwordHash");
  const passwordOk = admin ? await admin.comparePassword(password) : false;

  if (!admin || !passwordOk || !admin.isActive) {
    throw ApiError.unauthorized("Invalid email or password.");
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signAdminToken({ sub: String(admin._id), role: admin.role, email: admin.email, name: admin.name });
  logger.info(`Admin sign-in: ${admin.email} (${admin.role}).`);

  return sendSuccess(res, {
    token,
    expiresIn: env.jwtExpiresIn,
    admin: serializeAdmin(admin),
  });
});

/** GET /api/admin/auth/me — current administrator (loaded fresh from the database). */
export const me = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin!.id);
  if (!admin) throw ApiError.unauthorized("Your account could not be found.");
  return sendSuccess(res, serializeAdmin(admin));
});

/** PUT /api/admin/auth/me — update own display name and/or password. */
export const updateMe = asyncHandler(async (req, res) => {
  const { name, currentPassword, newPassword } = req.body as {
    name?: string;
    currentPassword?: string;
    newPassword?: string;
  };
  const admin = await Admin.findById(req.admin!.id).select("+passwordHash");
  if (!admin) throw ApiError.unauthorized("Your account could not be found.");

  if (newPassword) {
    const matches = currentPassword ? await admin.comparePassword(currentPassword) : false;
    if (!matches) {
      throw ApiError.badRequest("Your current password is incorrect.", [
        { field: "currentPassword", message: "Your current password is incorrect." },
      ]);
    }
    admin.passwordHash = await hashPassword(newPassword);
  }
  if (name && name.trim()) admin.name = name.trim();

  await admin.save();
  return sendSuccess(res, serializeAdmin(admin));
});
