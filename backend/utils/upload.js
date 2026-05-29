import multer from "multer";
import path from "path";
import fs from "fs";
import logger from "./logger.js";
import { slugify } from "./slug.js";

const UPLOAD_DIR = "uploads/";
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB per file
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

// Ensure uploads directory exists
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    // Sanitize original filename — strip path traversal, non-alphanumeric chars
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safeName);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    const err = new Error("Only JPEG, PNG, and WebP images are allowed.");
    err.statusCode = 400;
    cb(err, false);
  }
}

/** Single-image upload (e.g. destinations, categories) */
export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
}).single("image");

/** Package image upload: one cover + up to 4 gallery images */
export const uploadPackageImages = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 5 },
}).fields([
  { name: "image",  maxCount: 1 },
  { name: "images", maxCount: 4 },
});

/** Promo hero carousel: up to 3 header slides (indexed fields) */
export const uploadPromoHeroSlides = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 3 },
}).fields([
  { name: "hero_slide_0", maxCount: 1 },
  { name: "hero_slide_1", maxCount: 1 },
  { name: "hero_slide_2", maxCount: 1 },
]);

/**
 * Express middleware wrapper — converts multer cb errors into
 * proper JSON 400 responses instead of crashing the handler.
 */
export function handleUpload(uploadFn) {
  return (req, res, next) => {
    uploadFn(req, res, (err) => {
      if (!err) return next();
      logger.warn(`File upload rejected: ${err.message}`);
      const status = err.statusCode || (err.code === "LIMIT_FILE_SIZE" ? 413 : 400);
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? `File too large. Maximum allowed size is ${MAX_FILE_SIZE / 1024 / 1024} MB.`
          : err.message || "File upload error.";
      return res.status(status).json({ error: message });
    });
  };
}
