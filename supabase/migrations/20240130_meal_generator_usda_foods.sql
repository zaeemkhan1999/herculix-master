-- Migration: Create normalized USDA foods table for meal generator v2
-- This replaces the hardcoded USDA_FOOD_CACHE in the frontend

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create USDA foods table with full text search support
CREATE TABLE IF NOT EXISTS usda_foods (
  fdc_id       INTEGER PRIMARY KEY,
  description  TEXT NOT NULL,
  food_name    TEXT NOT NULL,
  calories     DECIMAL(8,2) NOT NULL DEFAULT 0,
  protein      DECIMAL(6,2) NOT NULL DEFAULT 0,
  carbs        DECIMAL(6,2) NOT NULL DEFAULT 0,
  fat          DECIMAL(6,2) NOT NULL DEFAULT 0,
  fiber        DECIMAL(6,2) DEFAULT 0,
  sugar        DECIMAL(6,2) DEFAULT 0,
  sodium       DECIMAL(8,2) DEFAULT 0,
  
  -- Detailed nutrient data
  data         JSONB NOT NULL DEFAULT '{}',
  
  -- Categorization
  food_category TEXT,
  brand_name   TEXT,
  
  -- Metadata
  is_verified  BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT now(),
  updated_at   TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_usda_foods_description 
  ON usda_foods USING GIN (to_tsvector('english', description));

CREATE INDEX IF NOT EXISTS idx_usda_foods_food_name 
  ON usda_foods USING GIN (to_tsvector('english', food_name));

CREATE INDEX IF NOT EXISTS idx_usda_foods_category 
  ON usda_foods(food_category);

CREATE INDEX IF NOT EXISTS idx_usda_foods_nutrients 
  ON usda_foods(calories, protein, carbs, fat);

-- Add comment
COMMENT ON TABLE usda_foods IS 'Normalized USDA FoodData Central foods for meal planning';

-- Create function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_usda_foods_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-updating timestamp
CREATE TRIGGER trigger_update_usda_foods_updated_at
  BEFORE UPDATE ON usda_foods
  FOR EACH ROW
  EXECUTE FUNCTION update_usda_foods_updated_at();