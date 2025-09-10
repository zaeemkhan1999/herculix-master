-- Create suggested_foods table for AI coach meal planning system
CREATE TABLE IF NOT EXISTS suggested_foods (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL,
  calories INTEGER NOT NULL,
  protein DECIMAL(5,2) NOT NULL,
  carbs DECIMAL(5,2) NOT NULL,
  fat DECIMAL(5,2) NOT NULL,
  serving_size TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout')),
  suggested_time TEXT,
  date DATE NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS suggested_foods_user_date_idx ON suggested_foods(user_id, date);
CREATE INDEX IF NOT EXISTS suggested_foods_date_idx ON suggested_foods(date);
CREATE INDEX IF NOT EXISTS suggested_foods_completed_idx ON suggested_foods(is_completed);

-- Enable RLS (Row Level Security)
ALTER TABLE suggested_foods ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own suggested foods" ON suggested_foods
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own suggested foods" ON suggested_foods
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own suggested foods" ON suggested_foods
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own suggested foods" ON suggested_foods
  FOR DELETE USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_suggested_foods_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_suggested_foods_updated_at
  BEFORE UPDATE ON suggested_foods
  FOR EACH ROW
  EXECUTE FUNCTION update_suggested_foods_updated_at(); 