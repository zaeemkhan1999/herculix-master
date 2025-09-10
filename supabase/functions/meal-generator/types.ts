// Type definitions for meal generator

export interface MealPlanConfig {
  durationDays: number;
  mealsPerDay: number;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  dietaryRestrictions: string[];
  mealTimingStrategy: 'pre_post_workout' | 'intermittent_fasting' | 'regular' | 'early_training' | 'late_training';
  trainingDays: number[];
  userStats: {
    weight_kg: number;
    height_cm: number;
    age: number;
    gender: string;
    fitness_level: string;
  };
  goalType?: 'muscle_gain' | 'fat_loss' | 'maintenance';
  planName?: string;
  user_id: string;
}

export interface FoodItem {
  fdc_id: number;
  food_name: string;
  description: string;
  portion_grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  brand_name?: string;
  data_source?: 'usda' | 'cached' | 'custom';
}

export interface MealStructure {
  meal_type: string;
  time: string;
  target_macros: MacroTargets;
  template?: string;
}

export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Meal {
  meal_name: string;
  meal_type: string;
  time: string;
  foods: FoodItem[];
  meal_totals: MacroTargets;
  prep_instructions: string;
  timing_notes: string;
  confidence_score?: number;
}

export interface DayPlan {
  day: number;
  date?: string;
  is_training_day: boolean;
  meals: Meal[];
  day_totals: MacroTargets;
}

export interface GeneratedPlan {
  plan_id?: string;
  days: DayPlan[];
  config: MealPlanConfig;
  created_at?: string;
}

export interface MealTemplate {
  id: string;
  template_key: string;
  meal_name: string;
  meal_type: string;
  base_foods: Array<{
    fdc_id: number;
    portion_grams: number;
    is_required: boolean;
  }>;
  target_calories: number;
  target_protein: number;
  target_carbs: number;
  target_fat: number;
  prep_instructions: string;
  timing_notes: string;
  diet_tags: string[];
}

export interface USDAFood {
  fdc_id: number;
  food_name: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  food_category: string;
  data: any;
}