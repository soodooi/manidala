-- Migration: Add market field to base_products
-- Date: 2026-01-17

-- Add market column to base_products
ALTER TABLE base_products ADD COLUMN market TEXT DEFAULT NULL;

-- Create index for market filtering
CREATE INDEX IF NOT EXISTS idx_base_products_market ON base_products(market);
