-- Migration: Create normalized meal_plan_foods table
-- This replaces the JSON blob storage of ingredients in meal_plan_items

CREATE TABLE IF NOT EXISTS meal_plan_foods (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  meal_item_id      UUID NOT NULL REFERENCES meal_plan_items(id) ON DELETE CASCADE,
  
  -- Food reference (either USDA or custom)
  usda_fdc_id       INTEGER REFERENCES usda_foods(fdc_id),
  custom_food_name  TEXT,
  
  -- Portion and macros for this specific serving
  portion_grams     DECIMAL(8,2) NOT NULL,
  portion_unit      TEXT DEFAULT 'g',
  
  -- Calculated macros for this portion
  calories          DECIMAL(8,2) NOT NULL,
  protein           DECIMAL(6,2) NOT NULL,
  carbs             DECIMAL(6,2) NOT NULL,
  fat               DECIMAL(6,2) NOT NULL,
  fiber             DECIMAL(6,2) DEFAULT 0,
  sugar             DECIMAL(6,2) DEFAULT 0,
  sodium            DECIMAL(8,2) DEFAULT 0,
  
  -- Optional preparation notes
  prep_notes        TEXT,
  
  -- Sort order within the meal
  sort_order        INTEGER DEFAULT 0,
  
  -- Metadata
  created_at        TIMESTAMPTZ DEFAULT now(),
  
  -- Ensure either USDA or custom food is specified
  CONSTRAINT chk_food_source CHECK (
    (usda_fdc_id IS NOT NULL AND custom_food_name IS NULL) OR 
    (usda_fdc_id IS NULL AND custom_food_name IS NOT NULL)
  )
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_meal_plan_foods_item ON meal_plan_foods(meal_item_id);
CREATE INDEX IF NOT EXISTS idx_meal_plan_foods_usda ON meal_plan_foods(usda_fdc_id);
CREATE INDEX IF NOT EXISTS idx_meal_plan_foods_sort ON meal_plan_foods(meal_item_id, sort_order);

-- Add comments
COMMENT ON TABLE meal_plan_foods IS 'Individual food items within meal plan meals';
COMMENT ON COLUMN meal_plan_foods.usda_fdc_id IS 'Reference to USDA food database';
COMMENT ON COLUMN meal_plan_foods.custom_food_name IS 'For non-USDA foods or user-created items';

-- Enable RLS
ALTER TABLE meal_plan_foods ENABLE ROW LEVEL SECURITY;

-- RLS Policies (inherit from meal_plan_items)
CREATE POLICY "Users can view own meal plan foods" ON meal_plan_foods
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM meal_plan_items mpi
      JOIN meal_plans mp ON mp.id = mpi.meal_plan_id
      WHERE mpi.id = meal_plan_foods.meal_item_id 
      AND mp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own meal plan foods" ON meal_plan_foods
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM meal_plan_items mpi
      JOIN meal_plans mp ON mp.id = mpi.meal_plan_id
      WHERE mpi.id = meal_plan_foods.meal_item_id 
      AND mp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own meal plan foods" ON meal_plan_foods
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM meal_plan_items mpi
      JOIN meal_plans mp ON mp.id = mpi.meal_plan_id
      WHERE mpi.id = meal_plan_foods.meal_item_id 
      AND mp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own meal plan foods" ON meal_plan_foods
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM meal_plan_items mpi
      JOIN meal_plans mp ON mp.id = mpi.meal_plan_id
      WHERE mpi.id = meal_plan_foods.meal_item_id 
      AND mp.user_id = auth.uid()
    )
  );

-- Update meal_plan_items table to add missing columns if needed
ALTER TABLE meal_plan_items 
  ADD COLUMN IF NOT EXISTS meal_time TIME,
  ADD COLUMN IF NOT EXISTS is_training_day BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS timing_notes TEXT,
  ADD COLUMN IF NOT EXISTS scientific_notes TEXT;