-- Food Log Table
CREATE TABLE IF NOT EXISTS food_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL,
  calories DECIMAL(8,2) DEFAULT 0,
  protein DECIMAL(6,2) DEFAULT 0,
  carbs DECIMAL(6,2) DEFAULT 0,
  fat DECIMAL(6,2) DEFAULT 0,
  fiber DECIMAL(6,2) DEFAULT 0,
  sugar DECIMAL(6,2) DEFAULT 0,
  sodium DECIMAL(8,2) DEFAULT 0,
  serving_size DECIMAL(8,2) DEFAULT 100,
  serving_unit TEXT DEFAULT 'g',
  meal_type TEXT DEFAULT 'other' CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout', 'other')),
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'nutrition_coach', 'usda', 'barcode')),
  usda_fdc_id INTEGER NULL,
  logged_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Nutrition Goals Table
CREATE TABLE IF NOT EXISTS nutrition_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  calories_goal INTEGER NOT NULL DEFAULT 2000,
  protein_goal DECIMAL(6,2) NOT NULL DEFAULT 150,
  carbs_goal DECIMAL(6,2) NOT NULL DEFAULT 250,
  fat_goal DECIMAL(6,2) NOT NULL DEFAULT 67,
  fiber_goal DECIMAL(6,2) DEFAULT 25,
  sugar_goal DECIMAL(6,2) DEFAULT 50,
  sodium_goal DECIMAL(8,2) DEFAULT 2300,
  goal_type TEXT DEFAULT 'maintain' CHECK (goal_type IN ('lose_weight', 'maintain', 'gain_weight')),
  activity_level TEXT DEFAULT 'moderate' CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Meal Plans Table
CREATE TABLE IF NOT EXISTS meal_plans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_name TEXT NOT NULL,
  description TEXT,
  duration_days INTEGER NOT NULL DEFAULT 1,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'cancelled')),
  total_calories_per_day INTEGER,
  meals_per_day INTEGER DEFAULT 3,
  plan_structure JSONB DEFAULT '{}',
  created_by TEXT DEFAULT 'user' CHECK (created_by IN ('user', 'nutrition_coach', 'ai')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Meal Plan Items Table (individual meals within a plan)
CREATE TABLE IF NOT EXISTS meal_plan_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  meal_plan_id UUID NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  meal_name TEXT NOT NULL,
  meal_description TEXT,
  ingredients JSONB DEFAULT '[]',
  instructions TEXT,
  total_calories DECIMAL(8,2),
  total_protein DECIMAL(6,2),
  total_carbs DECIMAL(6,2),
  total_fat DECIMAL(6,2),
  prep_time_minutes INTEGER,
  cook_time_minutes INTEGER,
  servings INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Food Favorites Table
CREATE TABLE IF NOT EXISTS food_favorites (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL,
  calories DECIMAL(8,2) DEFAULT 0,
  protein DECIMAL(6,2) DEFAULT 0,
  carbs DECIMAL(6,2) DEFAULT 0,
  fat DECIMAL(6,2) DEFAULT 0,
  serving_size DECIMAL(8,2) DEFAULT 100,
  serving_unit TEXT DEFAULT 'g',
  usda_fdc_id INTEGER NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, food_name)
);

-- Nutrition Progress Tracking
CREATE TABLE IF NOT EXISTS nutrition_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_calories DECIMAL(8,2) DEFAULT 0,
  total_protein DECIMAL(6,2) DEFAULT 0,
  total_carbs DECIMAL(6,2) DEFAULT 0,
  total_fat DECIMAL(6,2) DEFAULT 0,
  total_fiber DECIMAL(6,2) DEFAULT 0,
  total_sugar DECIMAL(6,2) DEFAULT 0,
  total_sodium DECIMAL(8,2) DEFAULT 0,
  meals_logged INTEGER DEFAULT 0,
  goal_calories_met BOOLEAN DEFAULT false,
  goal_protein_met BOOLEAN DEFAULT false,
  goal_carbs_met BOOLEAN DEFAULT false,
  goal_fat_met BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Scheduled Meals Table
CREATE TABLE IF NOT EXISTS scheduled_meals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_name TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout', 'other')),
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein DECIMAL(6,2) NOT NULL DEFAULT 0,
  carbs DECIMAL(6,2) NOT NULL DEFAULT 0,
  fat DECIMAL(6,2) NOT NULL DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  logged_as_food_log_id UUID REFERENCES food_log(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_food_log_user_date ON food_log(user_id, logged_at::date);
CREATE INDEX IF NOT EXISTS idx_food_log_meal_type ON food_log(meal_type);
CREATE INDEX IF NOT EXISTS idx_meal_plans_user_dates ON meal_plans(user_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_meal_plan_items_plan_day ON meal_plan_items(meal_plan_id, day_number);
CREATE INDEX IF NOT EXISTS idx_nutrition_progress_user_date ON nutrition_progress(user_id, date);

-- Indexes for scheduled_meals
CREATE INDEX IF NOT EXISTS idx_scheduled_meals_user_date ON scheduled_meals(user_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_scheduled_meals_meal_type ON scheduled_meals(meal_type);

-- Row Level Security (RLS) Policies
ALTER TABLE food_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_meals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for food_log
CREATE POLICY "Users can view own food logs" ON food_log
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own food logs" ON food_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own food logs" ON food_log
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own food logs" ON food_log
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for nutrition_goals
CREATE POLICY "Users can view own nutrition goals" ON nutrition_goals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own nutrition goals" ON nutrition_goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own nutrition goals" ON nutrition_goals
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for meal_plans
CREATE POLICY "Users can view own meal plans" ON meal_plans
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meal plans" ON meal_plans
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meal plans" ON meal_plans
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own meal plans" ON meal_plans
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for meal_plan_items
CREATE POLICY "Users can view own meal plan items" ON meal_plan_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM meal_plans 
      WHERE meal_plans.id = meal_plan_items.meal_plan_id 
      AND meal_plans.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own meal plan items" ON meal_plan_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM meal_plans 
      WHERE meal_plans.id = meal_plan_items.meal_plan_id 
      AND meal_plans.user_id = auth.uid()
    )
  );

-- RLS Policies for food_favorites
CREATE POLICY "Users can view own food favorites" ON food_favorites
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own food favorites" ON food_favorites
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own food favorites" ON food_favorites
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own food favorites" ON food_favorites
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for nutrition_progress
CREATE POLICY "Users can view own nutrition progress" ON nutrition_progress
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own nutrition progress" ON nutrition_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own nutrition progress" ON nutrition_progress
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for scheduled_meals
CREATE POLICY "Users can view own scheduled meals" ON scheduled_meals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own scheduled meals" ON scheduled_meals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own scheduled meals" ON scheduled_meals
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own scheduled meals" ON scheduled_meals
  FOR DELETE USING (auth.uid() = user_id);

-- Function to automatically update nutrition_progress when food_log changes
CREATE OR REPLACE FUNCTION update_nutrition_progress()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update nutrition progress for the day
  INSERT INTO nutrition_progress (
    user_id, 
    date, 
    total_calories, 
    total_protein, 
    total_carbs, 
    total_fat,
    total_fiber,
    total_sugar,
    total_sodium,
    meals_logged
  )
  SELECT 
    user_id,
    logged_at::date,
    SUM(calories),
    SUM(protein),
    SUM(carbs),
    SUM(fat),
    SUM(fiber),
    SUM(sugar),
    SUM(sodium),
    COUNT(DISTINCT meal_type)
  FROM food_log 
  WHERE user_id = COALESCE(NEW.user_id, OLD.user_id) 
    AND logged_at::date = COALESCE(NEW.logged_at::date, OLD.logged_at::date)
  GROUP BY user_id, logged_at::date
  ON CONFLICT (user_id, date) 
  DO UPDATE SET
    total_calories = EXCLUDED.total_calories,
    total_protein = EXCLUDED.total_protein,
    total_carbs = EXCLUDED.total_carbs,
    total_fat = EXCLUDED.total_fat,
    total_fiber = EXCLUDED.total_fiber,
    total_sugar = EXCLUDED.total_sugar,
    total_sodium = EXCLUDED.total_sodium,
    meals_logged = EXCLUDED.meals_logged,
    updated_at = now();
    
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update nutrition progress
DROP TRIGGER IF EXISTS trigger_update_nutrition_progress ON food_log;
CREATE TRIGGER trigger_update_nutrition_progress
  AFTER INSERT OR UPDATE OR DELETE ON food_log
  FOR EACH ROW EXECUTE FUNCTION update_nutrition_progress(); 