import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError";
import { env } from "../config/env";
import { logger } from "../config/logger";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

interface FieldError {
  field: string;
  message: string;
}

/** Centralised error handler — every failure leaves the API in the same JSON shape. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return;

  let status = 500;
  let message = "Something went wrong on the server. Please try again.";
  let errors: FieldError[] | undefined;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    if (Array.isArray(err.details)) errors = err.details as FieldError[];
  } else if (err instanceof ZodError) {
    status = 422;
    message = "Please check the highlighted fields and try again.";
    errors = err.issues.map((issue) => ({
      field: issue.path.join(".") || "form",
      message: issue.message,
    }));
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 422;
    message = "Validation failed.";
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for "${err.path}".`;
  } else if (err instanceof TokenExpiredError || err instanceof JsonWebTokenError) {
    status = 401;
    message = "Your session has expired. Please sign in again.";
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large. The maximum upload size is 8 MB."
        : `Upload failed: ${err.message}`;
  } else if (typeof err === "object" && err !== null) {
    const anyErr = err as { code?: number | string; keyPattern?: Record<string, unknown>; type?: string; message?: string };
    if (anyErr.code === 11000) {
      status = 409;
      const fields = Object.keys(anyErr.keyPattern || {});
      message = `A record with this ${fields.length ? fields.join(", ") : "value"} already exists.`;
    } else if (anyErr.type === "entity.parse.failed") {
      status = 400;
      message = "Malformed JSON in request body.";
    } else if (anyErr.type === "entity.too.large") {
      status = 413;
      message = "Request body is too large.";
    }
  }

  if (status >= 500) {
    logger.error(err);
  }

  const body: Record<string, unknown> = { success: false, message };
  if (errors?.length) body.errors = errors;
  if (!env.isProd && status >= 500 && err instanceof Error) body.stack = err.stack;

  res.status(status).json(body);
}
