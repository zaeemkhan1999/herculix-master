-- Migration: Seed initial meal templates
-- These templates are now OPTIONAL since we use AI generation
-- They can serve as fallbacks or examples

-- Templates are kept for backwards compatibility and as examples
INSERT INTO meal_templates (
  template_key, 
  meal_name, 
  meal_type, 
  base_foods, 
  target_calories, 
  target_protein, 
  target_carbs, 
  target_fat,
  prep_instructions,
  timing_notes,
  diet_tags,
  prep_time_minutes
) VALUES
-- Breakfast Templates
(
  'high_protein_breakfast',
  'High Protein Power Breakfast',
  'breakfast',
  '[
    {"fdc_id": 172470, "portion_grams": 150, "is_required": true},
    {"fdc_id": 169705, "portion_grams": 50, "is_required": true},
    {"fdc_id": 169916, "portion_grams": 100, "is_required": false},
    {"fdc_id": 170187, "portion_grams": 20, "is_required": false}
  ]',
  550, 35, 45, 18,
  'Scramble eggs with a splash of milk. Cook oats with water or milk. Top with berries and a dollop of peanut butter.',
  'Ideal morning meal to kickstart metabolism and provide sustained energy.',
  '{"high_protein", "balanced"}',
  15
),

(
  'muscle_building_breakfast',
  'Muscle Building Morning Fuel',
  'breakfast',
  '[
    {"fdc_id": 168153, "portion_grams": 200, "is_required": true},
    {"fdc_id": 169705, "portion_grams": 80, "is_required": true},
    {"fdc_id": 169910, "portion_grams": 120, "is_required": true},
    {"fdc_id": 170179, "portion_grams": 30, "is_required": false}
  ]',
  600, 40, 75, 15,
  'Mix Greek yogurt with cooked oats. Slice banana on top and sprinkle with almonds.',
  'Perfect for morning training days - provides quick and slow-releasing carbs.',
  '{"muscle_gain", "high_protein"}',
  10
),

-- Lunch Templates
(
  'balanced_lunch',
  'Balanced Power Lunch',
  'lunch',
  '[
    {"fdc_id": 170567, "portion_grams": 150, "is_required": true},
    {"fdc_id": 168917, "portion_grams": 150, "is_required": true},
    {"fdc_id": 170393, "portion_grams": 150, "is_required": true},
    {"fdc_id": 171705, "portion_grams": 10, "is_required": false}
  ]',
  450, 35, 45, 12,
  'Grill chicken breast with herbs. Steam broccoli until tender. Serve over brown rice, drizzle with olive oil.',
  'Balanced macros for sustained afternoon energy.',
  '{"balanced", "clean_eating"}',
  25
),

(
  'muscle_building_lunch',
  'Muscle Gain Power Bowl',
  'lunch',
  '[
    {"fdc_id": 174272, "portion_grams": 200, "is_required": true},
    {"fdc_id": 170285, "portion_grams": 200, "is_required": true},
    {"fdc_id": 169986, "portion_grams": 100, "is_required": true},
    {"fdc_id": 173430, "portion_grams": 50, "is_required": false}
  ]',
  650, 45, 55, 20,
  'Brown lean beef with spices. Roast sweet potato cubes. Sauté spinach with garlic. Top with sliced avocado.',
  'High calorie meal for muscle building phase.',
  '{"muscle_gain", "high_protein", "nutrient_dense"}',
  30
),

-- Dinner Templates
(
  'lean_dinner',
  'Lean & Clean Dinner',
  'dinner',
  '[
    {"fdc_id": 173410, "portion_grams": 150, "is_required": true},
    {"fdc_id": 170489, "portion_grams": 200, "is_required": true},
    {"fdc_id": 169228, "portion_grams": 100, "is_required": true},
    {"fdc_id": 171705, "portion_grams": 15, "is_required": false}
  ]',
  350, 35, 15, 15,
  'Bake salmon with lemon and herbs. Roast asparagus spears. Serve over mixed lettuce with olive oil dressing.',
  'Light dinner that won''t interfere with sleep quality.',
  '{"low_carb", "clean_eating", "omega_3"}',
  25
),

(
  'recovery_dinner',
  'Post-Training Recovery Dinner',
  'dinner',
  '[
    {"fdc_id": 175167, "portion_grams": 180, "is_required": true},
    {"fdc_id": 168940, "portion_grams": 150, "is_required": true},
    {"fdc_id": 169967, "portion_grams": 150, "is_required": true},
    {"fdc_id": 170184, "portion_grams": 20, "is_required": false}
  ]',
  500, 40, 45, 12,
  'Grill turkey breast until cooked through. Prepare quinoa according to package. Sauté bell peppers. Top with crushed walnuts.',
  'Optimal recovery meal with complete proteins and complex carbs.',
  '{"recovery", "high_protein", "anti_inflammatory"}',
  30
),

-- Snack Templates
(
  'protein_snack',
  'Quick Protein Boost',
  'snack',
  '[
    {"fdc_id": 168153, "portion_grams": 150, "is_required": true},
    {"fdc_id": 170179, "portion_grams": 25, "is_required": true},
    {"fdc_id": 169916, "portion_grams": 50, "is_required": false}
  ]',
  250, 20, 15, 10,
  'Mix Greek yogurt with almonds and optional berries.',
  'Perfect between meals to maintain protein intake.',
  '{"high_protein", "quick"}',
  5
),

(
  'energy_snack',
  'Energy Booster Snack',
  'snack',
  '[
    {"fdc_id": 169910, "portion_grams": 120, "is_required": true},
    {"fdc_id": 170187, "portion_grams": 30, "is_required": true}
  ]',
  300, 10, 35, 15,
  'Slice banana and spread with peanut butter.',
  'Quick energy for pre-workout or afternoon boost.',
  '{"energy", "pre_workout"}',
  5
),

-- Pre-Workout Templates
(
  'pre_workout_fuel',
  'Pre-Workout Energy Fuel',
  'pre_workout',
  '[
    {"fdc_id": 169705, "portion_grams": 40, "is_required": true},
    {"fdc_id": 169910, "portion_grams": 100, "is_required": true},
    {"fdc_id": 170187, "portion_grams": 15, "is_required": false}
  ]',
  350, 15, 55, 8,
  'Prepare quick oats with water. Slice banana on top. Add small amount of peanut butter if desired.',
  'Consume 60-90 minutes before training for optimal energy.',
  '{"pre_workout", "energy", "performance"}',
  10
),

-- Post-Workout Templates
(
  'post_workout_shake',
  'Post-Workout Recovery Shake',
  'post_workout',
  '[
    {"fdc_id": 171271, "portion_grams": 30, "is_required": true},
    {"fdc_id": 169910, "portion_grams": 120, "is_required": true},
    {"fdc_id": 171265, "portion_grams": 250, "is_required": true}
  ]',
  350, 35, 45, 5,
  'Blend whey protein with milk and banana. Add ice if desired.',
  'Consume within 30 minutes post-workout for optimal recovery.',
  '{"post_workout", "recovery", "muscle_gain"}',
  5
),

(
  'post_workout_meal',
  'Complete Recovery Meal',
  'post_workout',
  '[
    {"fdc_id": 170567, "portion_grams": 150, "is_required": true},
    {"fdc_id": 168880, "portion_grams": 200, "is_required": true},
    {"fdc_id": 170393, "portion_grams": 100, "is_required": false}
  ]',
  500, 40, 55, 8,
  'Grill chicken breast. Prepare white rice for quick carb absorption. Steam broccoli as optional veggie.',
  'Complete meal for serious recovery and muscle protein synthesis.',
  '{"post_workout", "recovery", "muscle_gain", "refeed"}',
  20
)

ON CONFLICT (template_key) DO UPDATE SET
  meal_name = EXCLUDED.meal_name,
  meal_type = EXCLUDED.meal_type,
  base_foods = EXCLUDED.base_foods,
  target_calories = EXCLUDED.target_calories,
  target_protein = EXCLUDED.target_protein,
  target_carbs = EXCLUDED.target_carbs,
  target_fat = EXCLUDED.target_fat,
  prep_instructions = EXCLUDED.prep_instructions,
  timing_notes = EXCLUDED.timing_notes,
  diet_tags = EXCLUDED.diet_tags,
  prep_time_minutes = EXCLUDED.prep_time_minutes,
  updated_at = now();