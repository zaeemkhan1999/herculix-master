// Macro calculation utilities

import { MealPlanConfig, MacroTargets } from '../types.ts';

// Macro distribution profiles
export const MACRO_DISTRIBUTION = {
  muscle_gain: {
    protein_per_kg: 2.2, // g/kg bodyweight
    fat_percentage: 25, // % of total calories
    minimum_protein: 200, // g
    minimum_carbs: 250, // g
    meal_distribution: {
      breakfast: { protein: 25, carbs: 20, fat: 20 },
      morning_snack: { protein: 15, carbs: 10, fat: 10 },
      lunch: { protein: 25, carbs: 25, fat: 25 },
      afternoon_snack: { protein: 10, carbs: 10, fat: 10 },
      pre_workout: { protein: 5, carbs: 15, fat: 5 },
      post_workout: { protein: 10, carbs: 15, fat: 5 },
      dinner: { protein: 10, carbs: 5, fat: 25 }
    }
  },
  fat_loss: {
    protein_per_kg: 2.4,
    fat_percentage: 30,
    minimum_protein: 180,
    minimum_carbs: 150,
    meal_distribution: {
      breakfast: { protein: 30, carbs: 25, fat: 15 },
      morning_snack: { protein: 15, carbs: 5, fat: 10 },
      lunch: { protein: 25, carbs: 30, fat: 30 },
      afternoon_snack: { protein: 10, carbs: 5, fat: 10 },
      pre_workout: { protein: 5, carbs: 15, fat: 5 },
      post_workout: { protein: 10, carbs: 15, fat: 5 },
      dinner: { protein: 5, carbs: 5, fat: 25 }
    }
  },
  maintenance: {
    protein_per_kg: 1.8,
    fat_percentage: 30,
    minimum_protein: 150,
    minimum_carbs: 200,
    meal_distribution: {
      breakfast: { protein: 25, carbs: 25, fat: 20 },
      morning_snack: { protein: 10, carbs: 10, fat: 10 },
      lunch: { protein: 30, carbs: 30, fat: 25 },
      afternoon_snack: { protein: 10, carbs: 10, fat: 10 },
      pre_workout: { protein: 5, carbs: 10, fat: 5 },
      post_workout: { protein: 10, carbs: 10, fat: 5 },
      dinner: { protein: 10, carbs: 5, fat: 25 }
    }
  }
};

/**
 * Calculate macros for a given portion
 */
export function calculateMacros(
  baseMacros: { calories: number; protein: number; carbs: number; fat: number },
  portionInGrams: number,
  basePortionGrams: number = 100
): MacroTargets {
  const multiplier = portionInGrams / basePortionGrams;
  
  return {
    calories: Math.round(baseMacros.calories * multiplier),
    protein: Math.round(baseMacros.protein * multiplier * 10) / 10,
    carbs: Math.round(baseMacros.carbs * multiplier * 10) / 10,
    fat: Math.round(baseMacros.fat * multiplier * 10) / 10
  };
}

/**
 * Calculate optimal macros based on body composition and goals
 */
export function calculateOptimalMacros(config: MealPlanConfig): MacroTargets & { distribution: any } {
  const { weight_kg } = config.userStats;
  const goalType = config.goalType || (config.targetCalories > (weight_kg * 33) ? 'muscle_gain' : 'fat_loss');
  const profile = MACRO_DISTRIBUTION[goalType];

  // Calculate protein based on bodyweight
  const targetProtein = Math.max(
    profile.minimum_protein,
    Math.round(weight_kg * profile.protein_per_kg)
  );

  // Calculate fat based on total calories
  const targetFat = Math.max(
    Math.round((config.targetCalories * (profile.fat_percentage / 100)) / 9),
    Math.round(weight_kg * 0.8) // Minimum fat for hormone function
  );

  // Calculate remaining calories for carbs
  const proteinCalories = targetProtein * 4;
  const fatCalories = targetFat * 9;
  const remainingCalories = config.targetCalories - proteinCalories - fatCalories;
  const targetCarbs = Math.max(
    profile.minimum_carbs,
    Math.round(remainingCalories / 4)
  );

  return {
    calories: config.targetCalories,
    protein: targetProtein,
    carbs: targetCarbs,
    fat: targetFat,
    distribution: profile.meal_distribution
  };
}

/**
 * Optimize meal macros based on timing and workout schedule
 */
export function optimizeMealMacros(
  mealType: string,
  mealTime: string,
  config: MealPlanConfig,
  dailyMacros: MacroTargets & { distribution: any }
): MacroTargets {
  const workoutTime = '17:00'; // Default, should come from user preferences
  const isTrainingDay = config.trainingDays.includes(new Date().getDay());

  // Get base distribution for this meal type
  const baseDistribution = dailyMacros.distribution[mealType] || {
    protein: 15,
    carbs: 15,
    fat: 15
  };

  // Adjust macros based on workout timing
  let adjustedDistribution = { ...baseDistribution };
  if (isTrainingDay && workoutTime) {
    const mealTimeMinutes = timeToMinutes(mealTime);
    const workoutTimeMinutes = timeToMinutes(workoutTime);
    const minutesDiff = mealTimeMinutes - workoutTimeMinutes;

    if (minutesDiff >= -60 && minutesDiff <= 0) {
      // Pre-workout: Increase carbs, reduce fat
      adjustedDistribution.carbs *= 1.3;
      adjustedDistribution.fat *= 0.5;
    } else if (minutesDiff > 0 && minutesDiff <= 120) {
      // Post-workout: Increase protein and carbs
      adjustedDistribution.protein *= 1.2;
      adjustedDistribution.carbs *= 1.4;
      adjustedDistribution.fat *= 0.5;
    }
  }

  // Calculate target macros for this meal
  return {
    calories: Math.round((dailyMacros.calories * (adjustedDistribution.protein * 4 + adjustedDistribution.carbs * 4 + adjustedDistribution.fat * 9)) / (100 * 4.5)),
    protein: Math.round((dailyMacros.protein * adjustedDistribution.protein) / 100),
    carbs: Math.round((dailyMacros.carbs * adjustedDistribution.carbs) / 100),
    fat: Math.round((dailyMacros.fat * adjustedDistribution.fat) / 100)
  };
}

/**
 * Convert time string to minutes
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Scale portions to match target macros
 */
export function scaleFoodPortions(
  foods: Array<{ fdc_id: number; portion_grams: number; macros: MacroTargets }>,
  targetMacros: MacroTargets
): Array<{ fdc_id: number; portion_grams: number; macros: MacroTargets }> {
  // Calculate current totals
  const currentTotals = foods.reduce((acc, food) => ({
    calories: acc.calories + food.macros.calories,
    protein: acc.protein + food.macros.protein,
    carbs: acc.carbs + food.macros.carbs,
    fat: acc.fat + food.macros.fat
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  // Calculate scale factors for each macro
  const scaleFactors = {
    protein: targetMacros.protein / currentTotals.protein || 1,
    carbs: targetMacros.carbs / currentTotals.carbs || 1,
    fat: targetMacros.fat / currentTotals.fat || 1
  };

  // Use the most conservative scale factor to avoid overshooting any macro
  const scaleFactor = Math.min(
    scaleFactors.protein,
    scaleFactors.carbs,
    scaleFactors.fat,
    1.5 // Cap at 150% to avoid unrealistic portions
  );

  // Scale all portions
  return foods.map(food => ({
    fdc_id: food.fdc_id,
    portion_grams: Math.round(food.portion_grams * scaleFactor),
    macros: {
      calories: Math.round(food.macros.calories * scaleFactor),
      protein: Math.round(food.macros.protein * scaleFactor * 10) / 10,
      carbs: Math.round(food.macros.carbs * scaleFactor * 10) / 10,
      fat: Math.round(food.macros.fat * scaleFactor * 10) / 10
    }
  }));
}

/**
 * Validate macro targets are achievable
 */
export function validateMacroTargets(macros: MacroTargets): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check calorie math
  const calculatedCalories = (macros.protein * 4) + (macros.carbs * 4) + (macros.fat * 9);
  const calorieDeviation = Math.abs(calculatedCalories - macros.calories);
  
  if (calorieDeviation > macros.calories * 0.05) { // 5% tolerance
    errors.push(`Calorie calculation mismatch: ${calculatedCalories} vs ${macros.calories}`);
  }

  // Check minimum values
  if (macros.protein < 50) errors.push('Protein too low (minimum 50g)');
  if (macros.carbs < 50) errors.push('Carbs too low (minimum 50g)');
  if (macros.fat < 20) errors.push('Fat too low (minimum 20g)');
  if (macros.calories < 1200) errors.push('Total calories too low (minimum 1200)');

  // Check maximum values
  if (macros.calories > 5000) errors.push('Total calories too high (maximum 5000)');

  return {
    valid: errors.length === 0,
    errors
  };
}