-- ============================================================
-- Migration: Add destination_type to destinations table
-- Safe to run multiple times (idempotent)
-- ============================================================

-- 1. Add column with default
ALTER TABLE destinations
  ADD COLUMN IF NOT EXISTS destination_type VARCHAR(20) DEFAULT 'International';

-- 2. Auto-classify existing records based on country
UPDATE destinations
SET destination_type = CASE
  WHEN LOWER(TRIM(country)) = 'india' THEN 'Domestic'
  ELSE 'International'
END
WHERE destination_type IS NULL
   OR destination_type = 'International';

-- 3. Verify
SELECT destination_type, COUNT(*) AS count
FROM destinations
GROUP BY destination_type
ORDER BY destination_type;

SELECT 'destination_type migration complete' AS result;
