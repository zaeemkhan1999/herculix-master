-- Migration: Seed initial USDA foods data
-- This table will be populated dynamically from USDA API calls
-- Initial seed data is optional - the system will cache foods as they're discovered

-- Optionally insert some common foods for faster initial performance
INSERT INTO usda_foods (fdc_id, food_name, description, calories, protein, carbs, fat, fiber, sugar, sodium, food_category, data) VALUES
-- Proteins
(170567, 'Chicken Breast', 'Chicken, broilers or fryers, breast, meat only, cooked, roasted', 165, 31, 0, 3.6, 0, 0, 74, 'Poultry', '{"per_100g": {"calories": 165, "protein": 31, "carbs": 0, "fat": 3.6}}'),
(173410, 'Salmon', 'Fish, salmon, Atlantic, wild, raw', 142, 19.8, 0, 6.3, 0, 0, 44, 'Seafood', '{"per_100g": {"calories": 142, "protein": 19.8, "carbs": 0, "fat": 6.3}}'),
(174272, 'Lean Beef', 'Beef, ground, 93% lean meat / 7% fat, raw', 152, 21.4, 0, 7, 0, 0, 66, 'Beef', '{"per_100g": {"calories": 152, "protein": 21.4, "carbs": 0, "fat": 7}}'),
(175167, 'Turkey Breast', 'Turkey, all classes, breast, meat only, cooked, roasted', 135, 30.1, 0, 0.7, 0, 0, 65, 'Poultry', '{"per_100g": {"calories": 135, "protein": 30.1, "carbs": 0, "fat": 0.7}}'),
(173424, 'Tuna', 'Fish, tuna, fresh, yellowfin, raw', 109, 24.4, 0, 0.5, 0, 0, 45, 'Seafood', '{"per_100g": {"calories": 109, "protein": 24.4, "carbs": 0, "fat": 0.5}}'),
(172470, 'Eggs', 'Egg, whole, raw, fresh', 143, 12.6, 0.7, 9.5, 0, 0.4, 142, 'Eggs', '{"per_100g": {"calories": 143, "protein": 12.6, "carbs": 0.7, "fat": 9.5}}'),
(174303, 'Pork Loin', 'Pork, fresh, loin, center loin (chops), bone-in, separable lean only, cooked, broiled', 242, 26.2, 0, 14.6, 0, 0, 62, 'Pork', '{"per_100g": {"calories": 242, "protein": 26.2, "carbs": 0, "fat": 14.6}}'),
(168153, 'Greek Yogurt', 'Yogurt, Greek, plain, nonfat', 59, 10.2, 3.6, 0.4, 0, 3.2, 36, 'Dairy', '{"per_100g": {"calories": 59, "protein": 10.2, "carbs": 3.6, "fat": 0.4}}'),

-- Carbohydrates
(168917, 'Brown Rice', 'Rice, brown, long-grain, cooked', 112, 2.6, 23.5, 0.9, 1.8, 0.4, 5, 'Grains', '{"per_100g": {"calories": 112, "protein": 2.6, "carbs": 23.5, "fat": 0.9}}'),
(168880, 'White Rice', 'Rice, white, long-grain, regular, enriched, cooked', 130, 2.7, 28.2, 0.3, 0.4, 0.1, 1, 'Grains', '{"per_100g": {"calories": 130, "protein": 2.7, "carbs": 28.2, "fat": 0.3}}'),
(168940, 'Quinoa', 'Quinoa, cooked', 120, 4.4, 21.3, 1.9, 2.8, 0.9, 7, 'Grains', '{"per_100g": {"calories": 120, "protein": 4.4, "carbs": 21.3, "fat": 1.9}}'),
(169705, 'Oats', 'Oats, raw', 389, 16.9, 66.3, 6.9, 10.6, 0.9, 2, 'Grains', '{"per_100g": {"calories": 389, "protein": 16.9, "carbs": 66.3, "fat": 6.9}}'),
(170285, 'Sweet Potato', 'Sweet potato, cooked, baked in skin, flesh, without salt', 90, 2, 20.7, 0.2, 3.3, 6.5, 36, 'Vegetables', '{"per_100g": {"calories": 90, "protein": 2, "carbs": 20.7, "fat": 0.2}}'),
(170026, 'Potato', 'Potatoes, flesh and skin, raw', 77, 2, 17.5, 0.1, 2.1, 0.8, 6, 'Vegetables', '{"per_100g": {"calories": 77, "protein": 2, "carbs": 17.5, "fat": 0.1}}'),
(168165, 'Pasta', 'Pasta, cooked, enriched, without added salt', 158, 5.8, 31, 0.9, 1.8, 0.6, 1, 'Grains', '{"per_100g": {"calories": 158, "protein": 5.8, "carbs": 31, "fat": 0.9}}'),
(172421, 'Bread', 'Bread, whole-wheat, commercially prepared', 247, 12.9, 41.3, 3.4, 6, 4.3, 450, 'Grains', '{"per_100g": {"calories": 247, "protein": 12.9, "carbs": 41.3, "fat": 3.4}}'),

-- Vegetables
(170393, 'Broccoli', 'Broccoli, raw', 34, 2.8, 6.6, 0.4, 2.6, 1.7, 33, 'Vegetables', '{"per_100g": {"calories": 34, "protein": 2.8, "carbs": 6.6, "fat": 0.4}}'),
(169986, 'Spinach', 'Spinach, raw', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 79, 'Vegetables', '{"per_100g": {"calories": 23, "protein": 2.9, "carbs": 3.6, "fat": 0.4}}'),
(170457, 'Carrots', 'Carrots, raw', 41, 0.9, 9.6, 0.2, 2.8, 4.7, 69, 'Vegetables', '{"per_100g": {"calories": 41, "protein": 0.9, "carbs": 9.6, "fat": 0.2}}'),
(169967, 'Bell Peppers', 'Peppers, sweet, red, raw', 31, 1, 6, 0.3, 2.1, 4.2, 4, 'Vegetables', '{"per_100g": {"calories": 31, "protein": 1, "carbs": 6, "fat": 0.3}}'),
(170094, 'Tomatoes', 'Tomatoes, red, ripe, raw, year round average', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 5, 'Vegetables', '{"per_100g": {"calories": 18, "protein": 0.9, "carbs": 3.9, "fat": 0.2}}'),
(169228, 'Lettuce', 'Lettuce, cos or romaine, raw', 17, 1.2, 3.3, 0.3, 2.1, 1.2, 8, 'Vegetables', '{"per_100g": {"calories": 17, "protein": 1.2, "carbs": 3.3, "fat": 0.3}}'),
(169988, 'Kale', 'Kale, raw', 49, 4.3, 8.8, 0.9, 3.6, 2.3, 38, 'Vegetables', '{"per_100g": {"calories": 49, "protein": 4.3, "carbs": 8.8, "fat": 0.9}}'),
(170489, 'Asparagus', 'Asparagus, raw', 20, 2.2, 3.9, 0.1, 2.1, 1.9, 2, 'Vegetables', '{"per_100g": {"calories": 20, "protein": 2.2, "carbs": 3.9, "fat": 0.1}}'),

-- Fruits
(169910, 'Banana', 'Bananas, raw', 89, 1.1, 22.8, 0.3, 2.6, 12.2, 1, 'Fruits', '{"per_100g": {"calories": 89, "protein": 1.1, "carbs": 22.8, "fat": 0.3}}'),
(169911, 'Apple', 'Apples, raw, with skin', 52, 0.3, 13.8, 0.2, 2.4, 10.4, 1, 'Fruits', '{"per_100g": {"calories": 52, "protein": 0.3, "carbs": 13.8, "fat": 0.2}}'),
(169916, 'Berries', 'Blueberries, raw', 57, 0.7, 14.5, 0.3, 2.4, 10, 1, 'Fruits', '{"per_100g": {"calories": 57, "protein": 0.7, "carbs": 14.5, "fat": 0.3}}'),
(169917, 'Orange', 'Oranges, raw, all commercial varieties', 47, 0.9, 11.8, 0.1, 2.4, 9.4, 0, 'Fruits', '{"per_100g": {"calories": 47, "protein": 0.9, "carbs": 11.8, "fat": 0.1}}'),
(169924, 'Strawberries', 'Strawberries, raw', 32, 0.7, 7.7, 0.3, 2, 4.9, 1, 'Fruits', '{"per_100g": {"calories": 32, "protein": 0.7, "carbs": 7.7, "fat": 0.3}}'),
(169266, 'Grapes', 'Grapes, red or green (European type, such as Thompson seedless), raw', 69, 0.7, 18.1, 0.2, 0.9, 15.5, 2, 'Fruits', '{"per_100g": {"calories": 69, "protein": 0.7, "carbs": 18.1, "fat": 0.2}}'),
(169915, 'Pineapple', 'Pineapple, raw, all varieties', 50, 0.5, 13.1, 0.1, 1.4, 9.9, 1, 'Fruits', '{"per_100g": {"calories": 50, "protein": 0.5, "carbs": 13.1, "fat": 0.1}}'),
(169097, 'Mango', 'Mangos, raw', 60, 0.8, 15, 0.4, 1.6, 13.7, 1, 'Fruits', '{"per_100g": {"calories": 60, "protein": 0.8, "carbs": 15, "fat": 0.4}}'),

-- Healthy Fats
(170179, 'Almonds', 'Nuts, almonds', 579, 21.2, 21.6, 49.9, 12.5, 4.4, 1, 'Nuts', '{"per_100g": {"calories": 579, "protein": 21.2, "carbs": 21.6, "fat": 49.9}}'),
(170184, 'Walnuts', 'Nuts, walnuts, english', 654, 15.2, 13.7, 65.2, 6.7, 2.6, 2, 'Nuts', '{"per_100g": {"calories": 654, "protein": 15.2, "carbs": 13.7, "fat": 65.2}}'),
(171705, 'Olive Oil', 'Oil, olive, salad or cooking', 884, 0, 0, 100, 0, 0, 2, 'Oils', '{"per_100g": {"calories": 884, "protein": 0, "carbs": 0, "fat": 100}}'),
(173430, 'Avocado', 'Avocados, raw, all commercial varieties', 160, 2, 8.5, 14.7, 6.7, 0.7, 7, 'Fruits', '{"per_100g": {"calories": 160, "protein": 2, "carbs": 8.5, "fat": 14.7}}'),
(170187, 'Peanut Butter', 'Peanut butter, smooth style, without salt', 588, 25.1, 20, 50.4, 6, 9.2, 17, 'Nut Butters', '{"per_100g": {"calories": 588, "protein": 25.1, "carbs": 20, "fat": 50.4}}'),
(170149, 'Chia Seeds', 'Seeds, chia seeds, dried', 486, 16.5, 42.1, 30.7, 34.4, 0, 16, 'Seeds', '{"per_100g": {"calories": 486, "protein": 16.5, "carbs": 42.1, "fat": 30.7}}'),
(170150, 'Flax Seeds', 'Seeds, flaxseed', 534, 18.3, 28.9, 42.2, 27.3, 1.6, 30, 'Seeds', '{"per_100g": {"calories": 534, "protein": 18.3, "carbs": 28.9, "fat": 42.2}}'),
(171706, 'Coconut Oil', 'Oil, coconut', 892, 0, 0, 99.1, 0, 0, 0, 'Oils', '{"per_100g": {"calories": 892, "protein": 0, "carbs": 0, "fat": 99.1}}'),

-- Dairy
(171265, 'Milk', 'Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D', 50, 3.3, 4.8, 2, 0, 5.1, 47, 'Dairy', '{"per_100g": {"calories": 50, "protein": 3.3, "carbs": 4.8, "fat": 2}}'),
(171287, 'Cheese', 'Cheese, cheddar', 402, 24.9, 1.3, 33.1, 0, 0.5, 621, 'Dairy', '{"per_100g": {"calories": 402, "protein": 24.9, "carbs": 1.3, "fat": 33.1}}'),
(170182, 'Cottage Cheese', 'Cheese, cottage, lowfat, 2% milkfat', 81, 10.5, 4.3, 2.3, 0, 4.3, 336, 'Dairy', '{"per_100g": {"calories": 81, "protein": 10.5, "carbs": 4.3, "fat": 2.3}}'),
(171271, 'Whey Protein', 'Whey, sweet, dried', 353, 12.9, 74.5, 1.1, 0, 74.5, 1079, 'Supplements', '{"per_100g": {"calories": 353, "protein": 12.9, "carbs": 74.5, "fat": 1.1}}'),

-- Legumes
(172420, 'Black Beans', 'Beans, black, mature seeds, cooked, boiled, without salt', 132, 8.9, 23.7, 0.5, 8.7, 0.3, 1, 'Legumes', '{"per_100g": {"calories": 132, "protein": 8.9, "carbs": 23.7, "fat": 0.5}}'),
(173735, 'Chickpeas', 'Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt', 164, 8.9, 27.4, 2.6, 7.6, 4.8, 7, 'Legumes', '{"per_100g": {"calories": 164, "protein": 8.9, "carbs": 27.4, "fat": 2.6}}'),
(173744, 'Lentils', 'Lentils, mature seeds, cooked, boiled, without salt', 116, 9, 20.1, 0.4, 7.9, 1.8, 2, 'Legumes', '{"per_100g": {"calories": 116, "protein": 9, "carbs": 20.1, "fat": 0.4}}'),
(174264, 'Tofu', 'Tofu, raw, regular, prepared with calcium sulfate', 76, 8, 1.9, 4.8, 0.3, 0.6, 7, 'Soy', '{"per_100g": {"calories": 76, "protein": 8, "carbs": 1.9, "fat": 4.8}}')

ON CONFLICT (fdc_id) DO UPDATE SET
  food_name = EXCLUDED.food_name,
  description = EXCLUDED.description,
  calories = EXCLUDED.calories,
  protein = EXCLUDED.protein,
  carbs = EXCLUDED.carbs,
  fat = EXCLUDED.fat,
  fiber = EXCLUDED.fiber,
  sugar = EXCLUDED.sugar,
  sodium = EXCLUDED.sodium,
  food_category = EXCLUDED.food_category,
  data = EXCLUDED.data,
  updated_at = now();