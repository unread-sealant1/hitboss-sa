import type { NextFunction, Request, Response } from "express";
import { sanitizeObject } from "../utils/sanitize";

/**
 * Strips dangerous keys ($, dotted paths) from JSON bodies before they reach
 * controllers, as an extra layer alongside zod validation and strict schemas.
 */
export function sanitizeBody(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeObject(req.body);
  }
  next();
}
