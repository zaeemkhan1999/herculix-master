// Common supplement stacks
export const SUPPLEMENT_STACKS = {
  basic: [
    { name: 'Whey Protein', dosage: '25g', timing: 'post-workout or between meals' },
    { name: 'Creatine Monohydrate', dosage: '5g', timing: 'daily with high-carb meal' },
    { name: 'Multivitamin', dosage: '1 serving', timing: 'with first meal' },
    { name: 'Fish Oil', dosage: '2000mg', timing: 'split between meals' }
  ],
  advanced: [
    { name: 'Whey Protein Isolate', dosage: '25g', timing: 'post-workout' },
    { name: 'Casein Protein', dosage: '30g', timing: 'before bed' },
    { name: 'Creatine Monohydrate', dosage: '5g', timing: 'with post-workout shake' },
    { name: 'Pre-Workout', dosage: '1 serving', timing: '30min before training' },
    { name: 'Citrulline Malate', dosage: '6-8g', timing: '30min before training' },
    { name: 'Beta-Alanine', dosage: '3-5g', timing: 'with pre-workout' },
    { name: 'BCAAs', dosage: '5-10g', timing: 'during workout' },
    { name: 'EAAs', dosage: '5-10g', timing: 'during/after workout' },
    { name: 'Fish Oil', dosage: '3000mg', timing: 'split between meals' },
    { name: 'Multivitamin', dosage: '1 serving', timing: 'with first meal' },
    { name: 'Vitamin D3', dosage: '2000-5000 IU', timing: 'with fatty meal' },
    { name: 'ZMA', dosage: '1 serving', timing: 'before bed on empty stomach' },
    { name: 'Digestive Enzymes', dosage: '1 serving', timing: 'with largest meals' }
  ],
  cutting: [
    { name: 'Whey Protein Isolate', dosage: '25g', timing: 'post-workout' },
    { name: 'Casein Protein', dosage: '30g', timing: 'before bed' },
    { name: 'Creatine Monohydrate', dosage: '5g', timing: 'with post-workout shake' },
    { name: 'Pre-Workout', dosage: '1 serving', timing: '30min before training' },
    { name: 'Citrulline Malate', dosage: '6-8g', timing: '30min before training' },
    { name: 'Beta-Alanine', dosage: '3-5g', timing: 'with pre-workout' },
    { name: 'BCAAs', dosage: '5-10g', timing: 'during workout' },
    { name: 'EAAs', dosage: '5-10g', timing: 'during/after workout' },
    { name: 'Fish Oil', dosage: '3000mg', timing: 'split between meals' },
    { name: 'Multivitamin', dosage: '1 serving', timing: 'with first meal' },
    { name: 'Vitamin D3', dosage: '2000-5000 IU', timing: 'with fatty meal' },
    { name: 'ZMA', dosage: '1 serving', timing: 'before bed on empty stomach' },
    { name: 'Digestive Enzymes', dosage: '1 serving', timing: 'with largest meals' },
    { name: 'L-Carnitine', dosage: '2-3g', timing: 'pre-workout' },
    { name: 'CLA', dosage: '3-4g', timing: 'split between meals' },
    { name: 'Green Tea Extract', dosage: '500mg', timing: 'morning/pre-workout' }
  ],
  bulking: [
    { name: 'Whey Protein Isolate', dosage: '25g', timing: 'post-workout' },
    { name: 'Casein Protein', dosage: '30g', timing: 'before bed' },
    { name: 'Creatine Monohydrate', dosage: '5g', timing: 'with post-workout shake' },
    { name: 'Pre-Workout', dosage: '1 serving', timing: '30min before training' },
    { name: 'Citrulline Malate', dosage: '6-8g', timing: '30min before training' },
    { name: 'Beta-Alanine', dosage: '3-5g', timing: 'with pre-workout' },
    { name: 'BCAAs', dosage: '5-10g', timing: 'during workout' },
    { name: 'EAAs', dosage: '5-10g', timing: 'during/after workout' },
    { name: 'Fish Oil', dosage: '3000mg', timing: 'split between meals' },
    { name: 'Multivitamin', dosage: '1 serving', timing: 'with first meal' },
    { name: 'Vitamin D3', dosage: '2000-5000 IU', timing: 'with fatty meal' },
    { name: 'ZMA', dosage: '1 serving', timing: 'before bed on empty stomach' },
    { name: 'Digestive Enzymes', dosage: '1 serving', timing: 'with largest meals' },
    { name: 'Mass Gainer', dosage: '1 serving', timing: 'post-workout/between meals' },
    { name: 'HMB', dosage: '3g', timing: 'split between meals' },
    { name: 'Insulin Optimizer', dosage: '1 serving', timing: 'with high-carb meals' }
  ]
};

// Common bodybuilding foods with USDA data
export const USDA_FOOD_CACHE = {
  // Lean Proteins
  'chicken_breast_raw': {
    food_name: 'Chicken breast, raw',
    usda_id: '05062',
    per_100g: { calories: 120, protein: 22.5, carbs: 0, fat: 2.6 }
  },
  'chicken_breast_cooked': {
    food_name: 'Chicken breast, cooked',
    usda_id: '05064',
    per_100g: { calories: 165, protein: 31, carbs: 0, fat: 3.6 }
  },
  'turkey_breast_cooked': {
    food_name: 'Turkey breast, cooked',
    usda_id: '07243',
    per_100g: { calories: 157, protein: 30, carbs: 0, fat: 3.4 }
  },
  'lean_beef_raw': {
    food_name: 'Beef, top round, raw',
    usda_id: '23636',
    per_100g: { calories: 131, protein: 23.2, carbs: 0, fat: 4.1 }
  },
  'salmon_raw': {
    food_name: 'Salmon, Atlantic, raw',
    usda_id: '15076',
    per_100g: { calories: 208, protein: 20.4, carbs: 0, fat: 13.4 }
  },
  'tilapia_raw': {
    food_name: 'Tilapia, raw',
    usda_id: '15261',
    per_100g: { calories: 96, protein: 20.1, carbs: 0, fat: 1.7 }
  },
  'cod_raw': {
    food_name: 'Cod, Atlantic, raw',
    usda_id: '15015',
    per_100g: { calories: 82, protein: 17.8, carbs: 0, fat: 0.7 }
  },
  'tuna_canned': {
    food_name: 'Tuna, light, canned in water',
    usda_id: '15121',
    per_100g: { calories: 116, protein: 25.5, carbs: 0, fat: 1 }
  },
  'egg_whole_raw': {
    food_name: 'Egg, whole, raw',
    usda_id: '01123',
    per_100g: { calories: 143, protein: 12.6, carbs: 0.7, fat: 9.5 }
  },
  'egg_white_raw': {
    food_name: 'Egg white, raw',
    usda_id: '01124',
    per_100g: { calories: 52, protein: 10.9, carbs: 0.7, fat: 0.2 }
  },
  'greek_yogurt': {
    food_name: 'Greek yogurt, nonfat',
    usda_id: '01287',
    per_100g: { calories: 59, protein: 10.2, carbs: 3.6, fat: 0.4 }
  },
  'cottage_cheese': {
    food_name: 'Cottage cheese, lowfat',
    usda_id: '01016',
    per_100g: { calories: 72, protein: 12.4, carbs: 2.7, fat: 1 }
  },

  // Protein Supplements
  'whey_protein_isolate': {
    food_name: 'Whey protein isolate',
    usda_id: '45361328',
    per_100g: { calories: 370, protein: 90, carbs: 2, fat: 0.5 }
  },
  'casein_protein': {
    food_name: 'Casein protein',
    usda_id: '45361329',
    per_100g: { calories: 375, protein: 88, carbs: 3, fat: 0.5 }
  },

  // Complex Carbs
  'oats_raw': {
    food_name: 'Oats, raw',
    usda_id: '20038',
    per_100g: { calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9 }
  },
  'quinoa_cooked': {
    food_name: 'Quinoa, cooked',
    usda_id: '20137',
    per_100g: { calories: 120, protein: 4.4, carbs: 21.3, fat: 1.9 }
  },
  'brown_rice_cooked': {
    food_name: 'Rice, brown, cooked',
    usda_id: '20037',
    per_100g: { calories: 112, protein: 2.6, carbs: 23.5, fat: 0.9 }
  },
  'rice_white_cooked': {
    food_name: 'Rice, white, cooked',
    usda_id: '20045',
    per_100g: { calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3 }
  },
  'sweet_potato_raw': {
    food_name: 'Sweet potato, raw',
    usda_id: '11507',
    per_100g: { calories: 86, protein: 1.6, carbs: 20.1, fat: 0.1 }
  },
  'potato_white_raw': {
    food_name: 'Potato, white, raw',
    usda_id: '11352',
    per_100g: { calories: 69, protein: 1.7, carbs: 15.7, fat: 0.1 }
  },
  'ezekiel_bread': {
    food_name: 'Ezekiel bread',
    usda_id: '45262701',
    per_100g: { calories: 240, protein: 9, carbs: 48, fat: 1 }
  },

  // Fast-digesting Carbs
  'banana_raw': {
    food_name: 'Banana, raw',
    usda_id: '09040',
    per_100g: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3 }
  },
  'rice_cakes': {
    food_name: 'Rice cakes, plain',
    usda_id: '42289',
    per_100g: { calories: 392, protein: 7.1, carbs: 81.1, fat: 3.7 }
  },
  'dates_dried': {
    food_name: 'Dates, medjool',
    usda_id: '09421',
    per_100g: { calories: 277, protein: 1.8, carbs: 75, fat: 0.2 }
  },
  'honey': {
    food_name: 'Honey',
    usda_id: '19296',
    per_100g: { calories: 304, protein: 0.3, carbs: 82.4, fat: 0 }
  },

  // Healthy Fats
  'avocado_raw': {
    food_name: 'Avocado, raw',
    usda_id: '09037',
    per_100g: { calories: 160, protein: 2, carbs: 8.5, fat: 14.7 }
  },
  'almonds_raw': {
    food_name: 'Almonds, raw',
    usda_id: '12061',
    per_100g: { calories: 579, protein: 21.2, carbs: 21.7, fat: 49.9 }
  },
  'walnuts_raw': {
    food_name: 'Walnuts, raw',
    usda_id: '12155',
    per_100g: { calories: 654, protein: 15.2, carbs: 13.7, fat: 65.2 }
  },
  'chia_seeds': {
    food_name: 'Chia seeds',
    usda_id: '12006',
    per_100g: { calories: 486, protein: 16.5, carbs: 42.1, fat: 30.7 }
  },
  'flax_seeds': {
    food_name: 'Flax seeds',
    usda_id: '12220',
    per_100g: { calories: 534, protein: 18.3, carbs: 28.9, fat: 42.2 }
  },
  'olive_oil': {
    food_name: 'Olive oil',
    usda_id: '04053',
    per_100g: { calories: 884, protein: 0, carbs: 0, fat: 100 }
  },
  'coconut_oil': {
    food_name: 'Coconut oil',
    usda_id: '04047',
    per_100g: { calories: 862, protein: 0, carbs: 0, fat: 100 }
  },
  'mct_oil': {
    food_name: 'MCT oil',
    usda_id: '04046',
    per_100g: { calories: 862, protein: 0, carbs: 0, fat: 100 }
  },

  // Fibrous Vegetables
  'broccoli_raw': {
    food_name: 'Broccoli, raw',
    usda_id: '11090',
    per_100g: { calories: 34, protein: 2.8, carbs: 6.6, fat: 0.4 }
  },
  'spinach_raw': {
    food_name: 'Spinach, raw',
    usda_id: '11457',
    per_100g: { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4 }
  },
  'kale_raw': {
    food_name: 'Kale, raw',
    usda_id: '11233',
    per_100g: { calories: 49, protein: 4.3, carbs: 8.8, fat: 0.9 }
  },
  'asparagus_raw': {
    food_name: 'Asparagus, raw',
    usda_id: '11011',
    per_100g: { calories: 20, protein: 2.2, carbs: 3.9, fat: 0.1 }
  },
  'bell_pepper_raw': {
    food_name: 'Bell pepper, raw',
    usda_id: '11333',
    per_100g: { calories: 31, protein: 1, carbs: 6, fat: 0.3 }
  },
  'cucumber_raw': {
    food_name: 'Cucumber, raw',
    usda_id: '11205',
    per_100g: { calories: 15, protein: 0.7, carbs: 3.6, fat: 0.1 }
  },
  'zucchini_raw': {
    food_name: 'Zucchini, raw',
    usda_id: '11477',
    per_100g: { calories: 17, protein: 1.2, carbs: 3.1, fat: 0.3 }
  }
};

// Enhanced meal templates for different goals and times
export const MEAL_TEMPLATES = {
  // Breakfast Templates
  high_protein_breakfast: {
    meal_name: 'High Protein Breakfast',
    meal_type: 'breakfast',
    foods: [
      { key: 'egg_whole_raw', portion: 150 }, // 3 eggs
      { key: 'egg_white_raw', portion: 100 }, // 2 egg whites
      { key: 'oats_raw', portion: 50 }, // 1/2 cup oats
      { key: 'banana_raw', portion: 100 }, // 1 medium banana
      { key: 'spinach_raw', portion: 50 } // handful of spinach
    ],
    supplements: [
      { name: 'Multivitamin', dosage: '1 serving', timing: 'with meal' },
      { name: 'Fish Oil', dosage: '2000mg', timing: 'with meal' }
    ]
  },
  muscle_building_breakfast: {
    meal_name: 'Muscle Building Breakfast',
    meal_type: 'breakfast',
    foods: [
      { key: 'oats_raw', portion: 80 }, // 3/4 cup oats
      { key: 'whey_protein_isolate', portion: 30 }, // 1 scoop
      { key: 'banana_raw', portion: 120 }, // large banana
      { key: 'almond_raw', portion: 30 }, // small handful
      { key: 'honey', portion: 15 } // 1 tbsp
    ],
    supplements: [
      { name: 'Multivitamin', dosage: '1 serving', timing: 'with meal' },
      { name: 'Creatine', dosage: '5g', timing: 'with meal' }
    ]
  },

  // Pre-workout Templates
  pre_workout_meal: {
    meal_name: 'Pre-Workout Power Meal',
    meal_type: 'pre_workout',
    foods: [
      { key: 'rice_white_cooked', portion: 150 }, // quick carbs
      { key: 'chicken_breast_cooked', portion: 120 }, // lean protein
      { key: 'banana_raw', portion: 120 } // potassium + quick carbs
    ],
    supplements: [
      { name: 'Pre-Workout', dosage: '1 serving', timing: '30min before training' },
      { name: 'BCAAs', dosage: '5g', timing: 'during workout' }
    ]
  },
  quick_pre_workout: {
    meal_name: 'Quick Pre-Workout Boost',
    meal_type: 'pre_workout',
    foods: [
      { key: 'rice_cakes', portion: 50 }, // 2 rice cakes
      { key: 'honey', portion: 20 }, // quick carbs
      { key: 'whey_protein_isolate', portion: 25 } // quick protein
    ],
    supplements: [
      { name: 'Pre-Workout', dosage: '1 serving', timing: '30min before training' },
      { name: 'Citrulline Malate', dosage: '6g', timing: '30min before training' }
    ]
  },

  // Post-workout Templates
  post_workout_shake: {
    meal_name: 'Post-Workout Recovery Shake',
    meal_type: 'post_workout',
    foods: [
      { key: 'whey_protein_isolate', portion: 40 }, // 1.5 scoops
      { key: 'banana_raw', portion: 120 }, // 1 large banana
      { key: 'honey', portion: 15 } // quick carbs
    ],
    supplements: [
      { name: 'Creatine Monohydrate', dosage: '5g', timing: 'mix in shake' },
      { name: 'EAAs', dosage: '5g', timing: 'with shake' }
    ]
  },
  post_workout_meal: {
    meal_name: 'Post-Workout Growth Meal',
    meal_type: 'post_workout',
    foods: [
      { key: 'chicken_breast_cooked', portion: 200 },
      { key: 'rice_white_cooked', portion: 200 },
      { key: 'sweet_potato_raw', portion: 150 },
      { key: 'broccoli_raw', portion: 100 }
    ],
    supplements: [
      { name: 'Creatine Monohydrate', dosage: '5g', timing: 'with meal' },
      { name: 'Digestive Enzymes', dosage: '1 serving', timing: 'with meal' }
    ]
  },

  // Main Meal Templates
  muscle_building_lunch: {
    meal_name: 'Muscle Building Lunch',
    meal_type: 'lunch',
    foods: [
      { key: 'chicken_breast_cooked', portion: 200 },
      { key: 'rice_white_cooked', portion: 200 },
      { key: 'broccoli_raw', portion: 100 },
      { key: 'olive_oil', portion: 15 }
    ]
  },
  lean_protein_lunch: {
    meal_name: 'Lean Protein Lunch',
    meal_type: 'lunch',
    foods: [
      { key: 'tilapia_raw', portion: 150 },
      { key: 'quinoa_cooked', portion: 150 },
      { key: 'asparagus_raw', portion: 100 },
      { key: 'avocado_raw', portion: 50 }
    ]
  },

  // Evening Meal Templates
  slow_digesting_dinner: {
    meal_name: 'Slow-Digesting Dinner',
    meal_type: 'dinner',
    foods: [
      { key: 'salmon_raw', portion: 180 },
      { key: 'sweet_potato_raw', portion: 150 },
      { key: 'broccoli_raw', portion: 150 },
      { key: 'olive_oil', portion: 15 }
    ]
  },
  bedtime_protein: {
    meal_name: 'Bedtime Protein Boost',
    meal_type: 'evening_snack',
    foods: [
      { key: 'casein_protein', portion: 30 },
      { key: 'cottage_cheese', portion: 150 },
      { key: 'almonds_raw', portion: 30 }
    ],
    supplements: [
      { name: 'ZMA', dosage: '1 serving', timing: 'before bed' }
    ]
  }
}; 