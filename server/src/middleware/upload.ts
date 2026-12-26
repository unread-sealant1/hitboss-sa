import multer from "multer";
import { ApiError } from "../utils/ApiError";

/** Allowed image MIME types mapped to safe file extensions. */
export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/gif": ".gif",
};

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

/** Multer memory storage: files are validated, then streamed to Cloudinary or local disk. */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
      cb(new ApiError(400, "Unsupported file type. Please upload a JPG, PNG, WebP, AVIF or GIF image."));
      return;
    }
    cb(null, true);
  },
});
