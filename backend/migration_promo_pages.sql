-- Promo landing pages (admin-managed, replaces hardcoded promo JSX)
CREATE TABLE IF NOT EXISTS promo_pages (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(255) NOT NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  destination_filter VARCHAR(255),
  hero_eyebrow TEXT,
  hero_headline_main VARCHAR(255),
  hero_headline_price VARCHAR(255),
  hero_subcopy TEXT,
  hero_trust_lines JSONB NOT NULL DEFAULT '[]'::jsonb,
  hero_slides JSONB NOT NULL DEFAULT '[]'::jsonb,
  sticky_label VARCHAR(120),
  sticky_price VARCHAR(120),
  wa_message TEXT,
  seo_title VARCHAR(255),
  seo_description TEXT,
  seo_image TEXT,
  experiences JSONB NOT NULL DEFAULT '[]'::jsonb,
  why_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  testimonials JSONB NOT NULL DEFAULT '[]'::jsonb,
  package_filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS promo_pages_slug_unique ON promo_pages (slug);
