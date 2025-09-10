-- Migration: Create meal templates catalog for meal generator v2
-- This replaces the hardcoded MEAL_TEMPLATES in the frontend

CREATE TABLE IF NOT EXISTS meal_templates (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  template_key  TEXT UNIQUE NOT NULL,
  meal_name     TEXT NOT NULL,
  meal_type     TEXT NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner','snack','pre_workout','post_workout')),
  
  -- Template structure
  base_foods    JSONB NOT NULL DEFAULT '[]', -- Array of {fdc_id, portion_grams, is_required}
  
  -- Macro targets (can be scaled)
  target_calories INTEGER,
  target_protein  DECIMAL(6,2),
  target_carbs    DECIMAL(6,2),
  target_fat      DECIMAL(6,2),
  
  -- Instructions and notes
  prep_instructions TEXT,
  timing_notes      TEXT,
  
  -- Categorization
  diet_tags         TEXT[] DEFAULT '{}', -- e.g. ['high_protein', 'low_carb', 'vegan']
  cuisine_type      TEXT,
  prep_time_minutes INTEGER DEFAULT 15,
  difficulty        TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'easy',
  
  -- Metadata
  is_active         BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_meal_templates_type ON meal_templates(meal_type);
CREATE INDEX IF NOT EXISTS idx_meal_templates_key ON meal_templates(template_key);
CREATE INDEX IF NOT EXISTS idx_meal_templates_diet_tags ON meal_templates USING GIN(diet_tags);
CREATE INDEX IF NOT EXISTS idx_meal_templates_active ON meal_templates(is_active) WHERE is_active = true;

-- Add comments
COMMENT ON TABLE meal_templates IS 'Reusable meal templates for AI meal plan generation';
COMMENT ON COLUMN meal_templates.base_foods IS 'JSON array of food items with fdc_id and default portions';

-- Create function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_meal_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-updating timestamp
CREATE TRIGGER trigger_update_meal_templates_updated_at
  BEFORE UPDATE ON meal_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_meal_templates_updated_at();