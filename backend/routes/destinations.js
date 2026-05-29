import express from "express";
import pool from "../config/db.js";
import fs from "fs";
import { requireAdmin } from "../middleware/auth.js";
import { uploadSingle, handleUpload } from "../utils/upload.js";
import { slugify } from "../utils/slug.js";
import { ensureUniqueSlug } from "../utils/uniqueSlug.js";
import logger from "../utils/logger.js";

const router = express.Router();

const get = (val) => (Array.isArray(val) ? val[0] : val);

// ── Helpers ───────────────────────────────────────────────────────────────────
const safeJSON = (value, fallback = "[]") => {
  if (Array.isArray(value)) return value;
  try { return JSON.parse(value || fallback); }
  catch { return JSON.parse(fallback); }
};

async function ensureDestinationColumns() {
  await pool.query(`ALTER TABLE destinations ADD COLUMN IF NOT EXISTS slug VARCHAR(255)`);
  await pool.query(`ALTER TABLE destinations ADD COLUMN IF NOT EXISTS meta_title VARCHAR(255)`);
  await pool.query(`ALTER TABLE destinations ADD COLUMN IF NOT EXISTS meta_description TEXT`);

  // NEW: destination_type column with auto-migration for existing records
  await pool.query(`ALTER TABLE destinations ADD COLUMN IF NOT EXISTS destination_type VARCHAR(20) DEFAULT 'International'`);
  await pool.query(`
    UPDATE destinations
    SET destination_type = CASE
      WHEN LOWER(TRIM(country)) = 'india' THEN 'Domestic'
      ELSE 'International'
    END
    WHERE destination_type IS NULL OR destination_type = 'International'
      AND (LOWER(TRIM(country)) = 'india')
  `);

  await pool.query(`
    WITH generated AS (
      SELECT id,
        LOWER(REGEXP_REPLACE(REGEXP_REPLACE(TRIM(name),'&',' and ','g'),'[^a-zA-Z0-9]+',' -','g')) AS base_slug,
        ROW_NUMBER() OVER (
          PARTITION BY LOWER(REGEXP_REPLACE(REGEXP_REPLACE(TRIM(name),'&',' and ','g'),'[^a-zA-Z0-9]+',' -','g'))
          ORDER BY id
        ) AS duplicate_index
      FROM destinations
    )
    UPDATE destinations d
    SET slug = CASE
      WHEN generated.duplicate_index = 1 THEN generated.base_slug
      ELSE generated.base_slug || '-' || d.id
    END
    FROM generated
    WHERE d.id = generated.id
      AND (d.slug IS NULL OR d.slug = '' OR d.slug = generated.base_slug || '-' || d.id)
  `);
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS destinations_slug_unique ON destinations(slug) WHERE slug IS NOT NULL`
  );
}

async function uniqueSlug(name, id = null) {
  const base = slugify(name);
  let candidate = base || `destination-${Date.now()}`;
  let suffix = 2;
  while (true) {
    const result = await pool.query(
      `SELECT id FROM destinations WHERE slug = $1 AND ($2::int IS NULL OR id <> $2::int) LIMIT 1`,
      [candidate, id]
    );
    if (result.rows.length === 0) return candidate;
    candidate = `${base}-${suffix}`;
    suffix++;
  }
}

function normalizeDestination(d) {
  if (!d) return d;
  return {
    ...d,
    slug:             d.slug || slugify(d.name),
    meta_title:       d.meta_title || `${d.name} Tour Packages`,
    meta_description: d.meta_description || d.description ||
      `Explore ${d.name} tour packages, itineraries, prices, and travel tips.`,
    destination_type: d.destination_type || "International",
    attractions: safeJSON(d.attractions),
    tips:         safeJSON(d.tips),
  };
}

function validateId(id, res) {
  if (!/^\d+$/.test(id)) {
    res.status(400).json({ error: "Valid destination id is required." });
    return false;
  }
  return true;
}

// =============================================================================
//  POST /  [ADMIN]
// =============================================================================
router.post("/", requireAdmin, handleUpload(uploadSingle), async (req, res, next) => {
  try {
    await ensureDestinationColumns();
    const { name, country, description, about_description } = req.body;

    if (!name || !country) return res.status(400).json({ error: "Name and country are required." });

    const attractions     = safeJSON(req.body.attractions);
    const tips            = safeJSON(req.body.tips);
    const slugBase        = get(req.body.slug) ? slugify(get(req.body.slug)) : slugify(name);
    const slug            = await ensureUniqueSlug(pool, "destinations", slugBase, null);
    const metaTitle       = req.body.meta_title || `${name} Tour Packages`;
    const metaDescription = req.body.meta_description || description || about_description || null;
    const destinationType = req.body.destination_type || "International";

    const result = await pool.query(
      `INSERT INTO destinations
       (name, country, description, about_description, best_time, climate, language, currency,
        region_id, image_url, is_popular, attractions, tips, slug, meta_title, meta_description, destination_type)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [
        name, country, description || null, about_description || null,
        req.body.best_time || null, req.body.climate || null,
        req.body.language || null, req.body.currency || null,
        req.body.region_id || null,
        req.file ? req.file.filename : null,
        JSON.stringify(attractions), JSON.stringify(tips),
        slug, metaTitle, metaDescription, destinationType,
      ]
    );
    res.status(201).json(normalizeDestination(result.rows[0]));
  } catch (err) {
    next(err);
  }
});

// =============================================================================
//  GET /  [PUBLIC] — supports ?destinationType=Domestic|International
// =============================================================================
router.get("/", async (req, res, next) => {
  try {
    await ensureDestinationColumns();
    const { destinationType } = req.query;

    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const values = [];
    let whereClause = "";

    if (destinationType === "Domestic" || destinationType === "International") {
      whereClause = `WHERE d.destination_type = $1`;
      values.push(destinationType);
    }

    const countResult = await pool.query(
      `SELECT COUNT(d.id)::int AS total FROM destinations d ${whereClause}`,
      values
    );
    const total      = countResult.rows[0].total;
    const totalPages = Math.ceil(total / limit);

    const dataValues = [...values, limit, offset];
    const data = await pool.query(
      `SELECT d.*, r.name AS region_name
       FROM destinations d
       LEFT JOIN regions r ON d.region_id = r.id
       ${whereClause}
       ORDER BY d.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      dataValues
    );
    res.json({
      data:        data.rows.map(normalizeDestination),
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    });
  } catch (err) {
    next(err);
  }
});

// =============================================================================
//  GET /popular  [PUBLIC] — supports ?destinationType=Domestic|International
//  MUST be before /:identifier
// =============================================================================
router.get("/popular", async (req, res, next) => {
  try {
    await ensureDestinationColumns();
    const { destinationType } = req.query;

    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 24));
    const offset = (page - 1) * limit;

    const values = [];
    let whereClause = "WHERE d.is_popular = true";

    if (destinationType === "Domestic" || destinationType === "International") {
      whereClause += ` AND d.destination_type = $1`;
      values.push(destinationType);
    }

    const countResult = await pool.query(
      `SELECT COUNT(d.id)::int AS total FROM destinations d ${whereClause}`,
      values
    );
    const total      = countResult.rows[0].total;
    const totalPages = Math.ceil(total / limit);

    const dataValues = [...values, limit, offset];
    const data = await pool.query(
      `SELECT d.*, COUNT(p.id)::int AS package_count
       FROM destinations d
       LEFT JOIN packages p ON d.id = p.destination_id
       ${whereClause}
       GROUP BY d.id ORDER BY d.name ASC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      dataValues
    );
    res.json({
      data:        data.rows.map(normalizeDestination),
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    });
  } catch (err) {
    next(err);
  }
});

// =============================================================================
//  GET /:identifier  [PUBLIC]
// =============================================================================
router.get("/:identifier", async (req, res, next) => {
  try {
    await ensureDestinationColumns();
    const { identifier } = req.params;
    const isId = /^\d+$/.test(identifier);
    const data = await pool.query(
      `SELECT * FROM destinations WHERE ${isId ? "id" : "slug"} = $1`,
      [isId ? Number(identifier) : identifier]
    );
    if (data.rows.length === 0) return res.status(404).json({ error: "Destination not found." });
    res.json(normalizeDestination(data.rows[0]));
  } catch (err) {
    next(err);
  }
});

// =============================================================================
//  PUT /:id  [ADMIN]
// =============================================================================
router.put("/:id", requireAdmin, handleUpload(uploadSingle), async (req, res, next) => {
  try {
    await ensureDestinationColumns();
    const { id } = req.params;
    if (!validateId(id, res)) return;

    const { name, country, description, about_description } = req.body;
    if (!name || !country) return res.status(400).json({ error: "Name and country are required." });

    const slugBase        = get(req.body.slug) ? slugify(get(req.body.slug)) : slugify(name);
    const slug            = await ensureUniqueSlug(pool, "destinations", slugBase, Number(id));
    const metaTitle       = req.body.meta_title || `${name} Tour Packages`;
    const metaDescription = req.body.meta_description || description || about_description || null;
    const destinationType = req.body.destination_type || "International";

    const fields = [
      "name=$1","country=$2","description=$3","about_description=$4",
      "best_time=$5","climate=$6","language=$7","currency=$8",
      "region_id=$9","attractions=$10","tips=$11","slug=$12",
      "meta_title=$13","meta_description=$14","destination_type=$15",
    ];
    const values = [
      name, country, description || null, about_description || null,
      req.body.best_time || null, req.body.climate || null,
      req.body.language || null, req.body.currency || null,
      req.body.region_id || null,
      JSON.stringify(safeJSON(req.body.attractions)),
      JSON.stringify(safeJSON(req.body.tips)),
      slug, metaTitle, metaDescription, destinationType,
    ];

    if (req.file) { fields.push(`image_url=$${values.length + 1}`); values.push(req.file.filename); }
    values.push(id);

    const result = await pool.query(
      `UPDATE destinations SET ${fields.join(", ")} WHERE id=$${values.length} RETURNING *`,
      values
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Destination not found." });
    res.json(normalizeDestination(result.rows[0]));
  } catch (err) {
    next(err);
  }
});

// =============================================================================
//  DELETE /:id  [ADMIN]
// =============================================================================
router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!validateId(id, res)) return;

    const data = await pool.query("DELETE FROM destinations WHERE id=$1 RETURNING image_url", [id]);
    if (data.rows.length === 0) return res.status(404).json({ error: "Destination not found." });

    const image = data.rows[0].image_url;
    if (image) fs.unlink(`uploads/${image}`, (err) => { if (err) logger.warn(`Failed to delete image: ${image}`); });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
