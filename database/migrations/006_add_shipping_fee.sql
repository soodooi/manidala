-- Migration: Add shipping_fee and price_usd columns to base_products
-- Date: 2026-01-16

-- Add shipping_fee column
ALTER TABLE base_products ADD COLUMN shipping_fee REAL DEFAULT 0;

-- Add price_usd column if not exists
ALTER TABLE base_products ADD COLUMN price_usd REAL;

-- Create index for price_usd
CREATE INDEX IF NOT EXISTS idx_base_products_price_usd ON base_products(price_usd);
