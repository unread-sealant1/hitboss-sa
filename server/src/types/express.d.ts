import type { AdminRole } from "../models/Admin";

declare global {
  namespace Express {
    interface Request {
      admin?: {
        id: string;
        name: string;
        email: string;
        role: AdminRole;
      };
      /** Parsed query produced by the zod validation middleware. */
      validatedQuery?: Record<string, unknown>;
    }
  }
}

export {};
