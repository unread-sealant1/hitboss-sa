import crypto from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import type { AdminRole } from "../models/Admin";

export interface AdminTokenPayload {
  sub: string;
  role: AdminRole;
  email: string;
  name: string;
}

export function signAdminToken(payload: AdminTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
    issuer: "hitboss-sa",
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyAdminToken(token: string): AdminTokenPayload {
  return jwt.verify(token, env.jwtSecret, { issuer: "hitboss-sa" }) as AdminTokenPayload;
}

/** Consistent anonymous fingerprint for rate-limit analysis without storing raw IPs. */
export function hashIp(ip: string | undefined): string {
  if (!ip) return "";
  return crypto.createHash("sha256").update(`${ip}:${env.jwtSecret}`).digest("hex").slice(0, 24);
}

export function randomToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("hex");
}
