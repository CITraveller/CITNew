import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { body, validationResult } from "express-validator";
import { requireAdmin } from "../middleware/auth.js";
import logger from "../utils/logger.js";

const router = express.Router();

// ── Cookie settings ───────────────────────────────────────────────────────────
const isProd = process.env.NODE_ENV === "production";

function buildCookieOptions() {
  return {
    httpOnly: true,                             // JS cannot read this cookie
    sameSite: isProd ? "none"  : "lax",
    secure:   isProd,                           // HTTPS only in production
    maxAge:   2 * 60 * 60 * 1000,              // 2 hours
    path:     "/",
  };
}

// ── POST /admin/login ────────────────────────────────────────────────────────
router.post(
  "/login",
  // Input validation & sanitization
  body("username")
    .trim()
    .notEmpty().withMessage("Username is required.")
    .isLength({ max: 100 }).withMessage("Username too long."),
  body("password")
    .notEmpty().withMessage("Password is required.")
    .isLength({ max: 256 }).withMessage("Password too long."),

  async (req, res, next) => {
    try {
      // Return validation errors before touching credentials
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      const { username, password } = req.body;

      const adminUsername    = process.env.ADMIN_USERNAME;
      const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
      const jwtSecret        = process.env.JWT_SECRET;

      if (!adminUsername || !adminPasswordHash || !jwtSecret) {
        logger.error("Admin auth env vars are not configured.");
        return res.status(503).json({ error: "Authentication service is not configured." });
      }

      // Constant-time username comparison (prevent timing attacks)
      const isUser     = username === adminUsername;
      // Always run bcrypt.compare — even on wrong username — to prevent
      // timing-based username enumeration.
      const isPassword = await bcrypt.compare(
        password,
        isUser ? adminPasswordHash : "$2b$12$invalidhashpaddingtomakeconstanttimecompare.X"
      );

      if (!isUser || !isPassword) {
        // Generic message — do not reveal which field was wrong
        logger.warn(`Failed admin login attempt for username: ${username} from IP: ${req.ip}`);
        return res.status(401).json({ error: "Invalid credentials." });
      }

      const token = jwt.sign(
        { role: "admin", username },
        jwtSecret,
        { expiresIn: "2h", algorithm: "HS256" }
      );

      res.cookie("admin_token", token, buildCookieOptions());

      logger.info(`Admin login successful: ${username} from IP: ${req.ip}`);
      return res.json({
        token,
        admin: { username },
        expiresIn: 7200,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ── POST /admin/logout ────────────────────────────────────────────────────────
router.post("/logout", (req, res) => {
  // Clear cookie with same options it was set with (same path/domain/secure)
  res.clearCookie("admin_token", buildCookieOptions());
  logger.info(`Admin logout from IP: ${req.ip}`);
  res.json({ success: true });
});

// ── GET /admin/me ─────────────────────────────────────────────────────────────
// Protected — verifies the token server-side; used by the SPA on load
// to validate the stored token is still valid.
router.get("/me", requireAdmin, (req, res) => {
  res.json({ admin: { username: req.admin.username } });
});

export default router;
