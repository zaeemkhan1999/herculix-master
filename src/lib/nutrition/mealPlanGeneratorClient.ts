// Client-side meal plan generator integration
// This replaces the heavy logic in mealPlanGenerator.ts

import { supabase } from '../../config/supabase';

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
}

export interface GeneratedPlan {
  plan_id: string;
  message: string;
  days: Array<{
    day: number;
    date: string;
    is_training_day: boolean;
    meals: Array<{
      meal_name: string;
      meal_type: string;
      time: string;
      foods: Array<{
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
      }>;
      meal_totals: {
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
      };
      prep_instructions: string;
      timing_notes: string;
      confidence_score?: number;
    }>;
    day_totals?: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };
  }>;
  total_days: number;
  meals_per_day: number;
  daily_totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  config?: MealPlanConfig;
  created_at?: string;
}

/**
 * Generate a meal plan using the Supabase Edge Function
 */
export async function generateMealPlan(config: MealPlanConfig): Promise<GeneratedPlan> {
  try {
    console.log('🚀 Calling meal generator edge function...');
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new Error('User not authenticated');
    }
    
    // Add user ID to config
    const requestConfig = {
      ...config,
      user_id: user.id
    };
    
    // Call edge function (using simple version for now)
    const { data, error } = await supabase.functions.invoke('meal-generator-simple', {
      body: requestConfig
    });
    
    if (error) {
      console.error('❌ Edge function error:', error);
      throw new Error(error.message || 'Failed to generate meal plan');
    }
    
    if (!data) {
      throw new Error('No data returned from meal generator');
    }
    
    console.log('✅ Meal plan generated successfully:', data.plan_id);
    return data as GeneratedPlan;
    
  } catch (error) {
    console.error('❌ Error generating meal plan:', error);
    throw error;
  }
}

/**
 * Fetch an existing meal plan by ID
 */
export async function fetchMealPlan(planId: string): Promise<any> {
  try {
    // Fetch meal plan
    const { data: mealPlan, error: planError } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('id', planId)
      .single();
    
    if (planError) throw planError;
    
    // Fetch meal items with foods
    const { data: mealItems, error: itemsError } = await supabase
      .from('meal_plan_meals')
      .select(`
        *,
        meal_plan_foods (
          *,
          usda_foods (*)
        )
      `)
      .eq('meal_plan_id', planId)
      .order('day_number')
      .order('meal_time');
    
    if (itemsError) throw itemsError;
    
    return {
      ...mealPlan,
      items: mealItems
    };
    
  } catch (error) {
    console.error('Error fetching meal plan:', error);
    throw error;
  }
}

/**
 * Update meal plan status
 */
export async function updateMealPlanStatus(
  planId: string, 
  status: 'active' | 'completed' | 'paused' | 'cancelled'
): Promise<void> {
  try {
    const { error } = await supabase
      .from('meal_plans')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', planId);
    
    if (error) throw error;
    
  } catch (error) {
    console.error('Error updating meal plan status:', error);
    throw error;
  }
}

/**
 * Delete a meal plan
 */
export async function deleteMealPlan(planId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('meal_plans')
      .delete()
      .eq('id', planId);
    
    if (error) throw error;
    
  } catch (error) {
    console.error('Error deleting meal plan:', error);
    throw error;
  }
}

/**
 * Get user's active meal plans
 */
export async function getActiveMealPlans(userId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return data || [];
    
  } catch (error) {
    console.error('Error fetching active meal plans:', error);
    return [];
  }
}

/**
 * Schedule meals from a meal plan to specific dates
 */
export async function scheduleMealsFromPlan(
  planId: string,
  startDate: string
): Promise<void> {
  try {
    // Fetch meal plan with items
    const mealPlan = await fetchMealPlan(planId);
    
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    // Create scheduled meals
    const scheduledMeals = [];
    const start = new Date(startDate);
    
    for (const item of mealPlan.items) {
      const mealDate = new Date(start);
      mealDate.setDate(mealDate.getDate() + item.day_number - 1);
      
      // Calculate totals from foods
      const totals = item.meal_plan_foods.reduce((acc: any, food: any) => ({
        calories: acc.calories + food.calories,
        protein: acc.protein + food.protein,
        carbs: acc.carbs + food.carbs,
        fat: acc.fat + food.fat
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
      
      scheduledMeals.push({
        user_id: user.id,
        meal_name: item.meal_name,
        meal_type: item.meal_type,
        scheduled_date: mealDate.toISOString().split('T')[0],
        scheduled_time: item.meal_time || '12:00',
        calories: totals.calories,
        protein: totals.protein,
        carbs: totals.carbs,
        fat: totals.fat,
        is_completed: false
      });
    }
    
    // Insert scheduled meals
    const { error } = await supabase
      .from('scheduled_meals')
      .insert(scheduledMeals);
    
    if (error) throw error;
    
  } catch (error) {
    console.error('Error scheduling meals:', error);
    throw error;
  }
}

/**
 * Helper to calculate daily calorie needs
 */
export function calculateDailyCalories(
  weight_kg: number,
  height_cm: number,
  age: number,
  gender: string,
  activityLevel: string,
  goal: 'muscle_gain' | 'fat_loss' | 'maintenance'
): number {
  // Mifflin-St Jeor equation
  let bmr: number;
  if (gender === 'male') {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age + 5;
  } else {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age - 161;
  }
  
  // Activity multipliers
  const activityMultipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  };
  
  const tdee = bmr * (activityMultipliers[activityLevel] || 1.55);
  
  // Goal adjustments
  switch (goal) {
    case 'muscle_gain':
      return Math.round(tdee * 1.1); // 10% surplus
    case 'fat_loss':
      return Math.round(tdee * 0.85); // 15% deficit
    default:
      return Math.round(tdee);
  }
}

/**
 * Helper to calculate macro ratios
 */
export function calculateMacroRatios(
  calories: number,
  weight_kg: number,
  goal: 'muscle_gain' | 'fat_loss' | 'maintenance'
): { protein: number; carbs: number; fat: number } {
  let proteinPerKg: number;
  let fatPercentage: number;
  
  switch (goal) {
    case 'muscle_gain':
      proteinPerKg = 2.2;
      fatPercentage = 25;
      break;
    case 'fat_loss':
      proteinPerKg = 2.4;
      fatPercentage = 30;
      break;
    default:
      proteinPerKg = 1.8;
      fatPercentage = 30;
  }
  
  const protein = Math.round(weight_kg * proteinPerKg);
  const fat = Math.round((calories * (fatPercentage / 100)) / 9);
  const proteinCalories = protein * 4;
  const fatCalories = fat * 9;
  const carbCalories = calories - proteinCalories - fatCalories;
  const carbs = Math.round(carbCalories / 4);
  
  return { protein, carbs, fat };
}