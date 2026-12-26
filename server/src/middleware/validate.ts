import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";

/**
 * Validates and coerces request input with a zod schema.
 * - body: replaced with the parsed (and stripped) object.
 * - query: available as `req.validatedQuery` (Express query is a getter).
 * - params: replaced with parsed params.
 */
export const validate =
  (schema: ZodTypeAny, source: "body" | "query" | "params" = "body"): RequestHandler =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (source === "body") {
        req.body = await schema.parseAsync(req.body);
      } else if (source === "query") {
        req.validatedQuery = await schema.parseAsync(req.query) as Record<string, unknown>;
      } else {
        req.params = (await schema.parseAsync(req.params)) as typeof req.params;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
