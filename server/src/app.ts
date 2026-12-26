import fs from "node:fs";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { apiLimiter } from "./middleware/rateLimit";
import { sanitizeBody } from "./middleware/sanitize";
import adminRoutes from "./routes/admin";
import publicRoutes from "./routes/public";

export function createApp() {
  const app = express();

  // Behind Render / Vercel / any single reverse proxy: trust exactly one hop so
  // rate limiting sees the real client IP (X-Forwarded-For) without being spoofable.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  /* ------------------------------- CORS ---------------------------------- */
  const allowedOrigins = new Set(env.corsOrigins);
  app.use(
    cors({
      origin(origin, callback) {
        // Requests without an Origin header (curl, server-to-server, same-origin) are allowed.
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        logger.warn(`Blocked CORS request from disallowed origin: ${origin}`);
        return callback(null, false);
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      maxAge: 600,
    })
  );

  /* ------------------------------ Parsing -------------------------------- */
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(sanitizeBody);

  if (!env.isProd) app.use(morgan("dev"));

  /* --------------------------- Local uploads ----------------------------- */
  // Used only when Cloudinary is not configured (development fallback).
  fs.mkdirSync(env.uploadDir, { recursive: true });
  app.use(
    "/uploads",
    express.static(env.uploadDir, {
      index: false,
      fallthrough: true,
      maxAge: "7d",
      setHeaders(res) {
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    })
  );

  /* -------------------------------- Routes ------------------------------- */
  app.get("/", (_req, res) => {
    res.json({
      success: true,
      data: {
        name: "Hitboss SA Official Website API",
        version: "1.0.0",
        developer: "CM Software Solutions",
        health: "/api/health",
      },
    });
  });

  app.use("/api", apiLimiter);
  app.use("/api", publicRoutes);
  app.use("/api/admin", adminRoutes);

  /* ------------------------------- Errors -------------------------------- */
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
