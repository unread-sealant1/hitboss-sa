import type { Model, SortOrder } from "mongoose";
import type { Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { ApiError } from "../utils/ApiError";
import { buildMeta, sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { ensureUniqueSlug, escapeRegex } from "../utils/slug";
import { getPagination } from "../utils/visibility";

export interface CrudConfig {
  /** Mongoose model managed by this controller. */
  model: Model<any>;
  /** Human label used in error messages, e.g. "Release". */
  label: string;
  createSchema: ZodTypeAny;
  updateSchema: ZodTypeAny;
  /** When provided, a collision-free slug is generated from this source on create. */
  slugFrom?: (data: Record<string, any>) => string;
  /** Query-string filters accepted on the list endpoint. */
  filters?: {
    strings?: string[];
    booleans?: string[];
    searchFields?: string[];
  };
  /** Whitelisted named sort options (?sort=newest). */
  sorts?: Record<string, Record<string, SortOrder>>;
  defaultSort?: Record<string, SortOrder>;
  defaultLimit?: number;
  maxLimit?: number;
}

function parsedQuery(req: Request): Record<string, any> {
  return req.query as Record<string, any>;
}

function stripUndefined(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
}

/**
 * Builds consistent list / create / read / update / delete handlers for a content model.
 * Request bodies are validated & coerced by the `validate` middleware before reaching here.
 */
export function createCrudController(config: CrudConfig) {
  const list = asyncHandler(async (req: Request, res: Response) => {
    const query = parsedQuery(req);
    const { page, limit, skip } = getPagination(query, config.defaultLimit ?? 12, config.maxLimit ?? 60);

    const filter: Record<string, any> = {};
    for (const field of config.filters?.strings ?? []) {
      const value = query[field];
      if (typeof value === "string" && value.trim()) filter[field] = value.trim();
    }
    for (const field of config.filters?.booleans ?? []) {
      if (query[field] === "true" || query[field] === "false") filter[field] = query[field] === "true";
    }
    if (typeof query.search === "string" && query.search.trim() && config.filters?.searchFields?.length) {
      const rx = new RegExp(escapeRegex(query.search.trim().slice(0, 80)), "i");
      filter.$or = config.filters.searchFields.map((field) => ({ [field]: rx }));
    }

    const sortKey = typeof query.sort === "string" ? query.sort : "";
    const sort = (config.sorts && config.sorts[sortKey]) || config.defaultSort || { createdAt: -1 };

    const [docs, total] = await Promise.all([
      config.model.find(filter).sort(sort).skip(skip).limit(limit),
      config.model.countDocuments(filter),
    ]);

    return sendSuccess(res, docs.map((doc) => doc.toJSON()), 200, buildMeta(total, page, limit));
  });

  const getOne = asyncHandler(async (req: Request, res: Response) => {
    const doc = await config.model.findById(req.params.id);
    if (!doc) throw ApiError.notFound(`${config.label} not found.`);
    return sendSuccess(res, doc.toJSON());
  });

  const create = asyncHandler(async (req: Request, res: Response) => {
    const data: Record<string, any> = { ...(req.body as Record<string, any>) };
    if (config.slugFrom) {
      data.slug = await ensureUniqueSlug(config.model, config.slugFrom(data) || config.label);
    }
    const doc = await config.model.create(data);
    return sendSuccess(res, doc.toJSON(), 201);
  });

  const update = asyncHandler(async (req: Request, res: Response) => {
    const data = stripUndefined((req.body ?? {}) as Record<string, unknown>);
    if (!Object.keys(data).length) throw ApiError.badRequest("No changes were provided.");
    // Slugs are generated once and stay stable so shared links never break.
    delete data.slug;

    const doc = await config.model.findById(req.params.id);
    if (!doc) throw ApiError.notFound(`${config.label} not found.`);

    Object.assign(doc, data);
    await doc.save();
    return sendSuccess(res, doc.toJSON());
  });

  const remove = asyncHandler(async (req: Request, res: Response) => {
    const doc = await config.model.findByIdAndDelete(req.params.id);
    if (!doc) throw ApiError.notFound(`${config.label} not found.`);
    return sendSuccess(res, { id: String(req.params.id), deleted: true });
  });

  return { list, getOne, create, update, remove };
}
