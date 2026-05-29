-- ============================================================
-- TourRadar Lead-Gen Refactor: Database Migration
-- Run this script on your PostgreSQL database
-- ============================================================

-- 1. CREATE INQUIRIES TABLE (core of the new system)
CREATE TABLE IF NOT EXISTS inquiries (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(150) NOT NULL,
  phone        VARCHAR(30)  NOT NULL,
  email        VARCHAR(150),
  destination  VARCHAR(200),
  package_id   INTEGER REFERENCES packages(id) ON DELETE SET NULL,
  travel_date  VARCHAR(50),
  travellers   INTEGER DEFAULT 1,
  budget       VARCHAR(80),
  message      TEXT,
  status       VARCHAR(30) DEFAULT 'new'
                 CHECK (status IN ('new','contacted','converted','closed')),
  created_at   TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_status     ON inquiries(status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries(created_at DESC);

-- 2. ADMIN AUTH + SEO DESTINATION FIELDS
ALTER TABLE destinations ADD COLUMN IF NOT EXISTS slug VARCHAR(255);
ALTER TABLE destinations ADD COLUMN IF NOT EXISTS meta_title VARCHAR(255);
ALTER TABLE destinations ADD COLUMN IF NOT EXISTS meta_description TEXT;

WITH generated AS (
  SELECT
    id,
    LOWER(REGEXP_REPLACE(REGEXP_REPLACE(TRIM(name), '&', ' and ', 'g'), '[^a-zA-Z0-9]+', '-', 'g')) AS base_slug,
    ROW_NUMBER() OVER (
      PARTITION BY LOWER(REGEXP_REPLACE(REGEXP_REPLACE(TRIM(name), '&', ' and ', 'g'), '[^a-zA-Z0-9]+', '-', 'g'))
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
  AND (d.slug IS NULL OR d.slug = '' OR d.slug = generated.base_slug || '-' || d.id);

CREATE UNIQUE INDEX IF NOT EXISTS destinations_slug_unique
ON destinations(slug)
WHERE slug IS NOT NULL;

-- 3. ADMIN-MANAGED TOUR CATEGORIES
CREATE TABLE IF NOT EXISTS tour_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  image_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. DROP TABLES NO LONGER NEEDED (bookings, saved_packages, users)
--    ⚠️  IMPORTANT: Only run these if you have backed up your data first.
--    Uncomment the lines below when you are ready.

-- DROP TABLE IF EXISTS saved_packages CASCADE;
-- DROP TABLE IF EXISTS bookings CASCADE;
-- DROP TABLE IF EXISTS review_interactions CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;

-- 3. OPTIONAL: Remove seat-related columns from packages table
--    (These were used by the booking flow — no longer needed)
-- ALTER TABLE packages DROP COLUMN IF EXISTS total_seats;
-- ALTER TABLE packages DROP COLUMN IF EXISTS available_seats;
-- ALTER TABLE packages DROP COLUMN IF EXISTS start_date;
-- ALTER TABLE packages DROP COLUMN IF EXISTS end_date;

-- 4. Store package gallery images as an array.
ALTER TABLE packages
  ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';

-- 5. VERIFY
SELECT 'inquiries table created' AS result WHERE EXISTS (
  SELECT 1 FROM information_schema.tables WHERE table_name = 'inquiries'
);
