import crypto from "node:crypto";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

const isProd = process.env.NODE_ENV === "production";

let jwtSecret = (process.env.JWT_SECRET || "").trim();
if (!jwtSecret) {
  if (isProd) {
    throw new Error("JWT_SECRET must be configured in production.");
  }
  jwtSecret = crypto.randomBytes(48).toString("hex");
  // eslint-disable-next-line no-console
  console.warn("[config] JWT_SECRET is not set — generated an ephemeral development secret (sessions reset on restart).");
}

const mongoUri = (process.env.MONGODB_URI || "").trim();

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri,
  /** Development convenience: boot an in-memory MongoDB when no URI is configured. */
  useMemoryDb: !isProd && !mongoUri,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:4173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  adminEmail: (process.env.ADMIN_EMAIL || "admin@hitbosssa.local").trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || "",
  adminName: (process.env.ADMIN_NAME || "Site Administrator").trim(),
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || "").trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || "").trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || "").trim(),
    folder: (process.env.CLOUDINARY_FOLDER || "hitboss-sa").trim(),
  },
  /** Works whether the process is started from server/ or the repository root. */
  uploadDir: path.resolve(__dirname, "../../uploads"),
  siteUrl: (process.env.SITE_URL || "http://localhost:5173").replace(/\/$/, ""),
};

export const cloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);
