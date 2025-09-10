// Meal structure and timing utilities

import { MealPlanConfig, MealStructure, MacroTargets } from '../types.ts';

// Meal timing strategies
export const MEAL_TIMING_STRATEGIES = {
  regular: {
    breakfast: '08:00',
    morning_snack: '10:30',
    lunch: '13:00',
    afternoon_snack: '16:00',
    dinner: '19:00',
    evening_snack: '21:00'
  },
  intermittent_fasting: {
    lunch: '12:00',
    afternoon_snack: '15:00',
    dinner: '18:00',
    evening_snack: '19:30'
  },
  early_training: {
    pre_workout: '05:30',
    breakfast: '07:00',
    morning_snack: '10:00',
    lunch: '13:00',
    afternoon_snack: '16:00',
    dinner: '19:00'
  },
  late_training: {
    breakfast: '08:00',
    morning_snack: '10:30',
    lunch: '13:00',
    pre_workout: '16:00',
    post_workout: '18:00',
    dinner: '20:00'
  },
  pre_post_workout: {
    breakfast: '08:00',
    morning_snack: '10:30',
    lunch: '13:00',
    pre_workout: '16:00',
    post_workout: '18:00',
    dinner: '20:00'
  }
};

// Template mappings for meal types
const MEAL_TYPE_TEMPLATES = {
  breakfast: ['high_protein_breakfast', 'muscle_building_breakfast'],
  lunch: ['balanced_lunch', 'muscle_building_lunch'],
  dinner: ['lean_dinner', 'recovery_dinner'],
  snack: ['protein_snack', 'energy_snack'],
  morning_snack: ['protein_snack'],
  afternoon_snack: ['energy_snack'],
  evening_snack: ['protein_snack'],
  pre_workout: ['pre_workout_fuel'],
  post_workout: ['post_workout_shake', 'post_workout_meal']
};

/**
 * Get optimal meal timing based on strategy
 */
export function getOptimalMealTiming(
  strategy: keyof typeof MEAL_TIMING_STRATEGIES,
  goalType: 'muscle_gain' | 'fat_loss' | 'maintenance',
  workoutTime?: string
): Record<string, string> {
  const baseTimings = MEAL_TIMING_STRATEGIES[strategy] || MEAL_TIMING_STRATEGIES.regular;
  
  // Adjust timings based on workout time if provided
  if (workoutTime && (strategy === 'early_training' || strategy === 'late_training')) {
    const [workoutHour] = workoutTime.split(':').map(Number);
    
    if (workoutHour < 10) {
      // Early morning workout
      return {
        pre_workout: '05:30',
        post_workout: `${String(workoutHour + 1).padStart(2, '0')}:00`,
        breakfast: `${String(workoutHour + 2).padStart(2, '0')}:00`,
        morning_snack: '10:30',
        lunch: '13:00',
        afternoon_snack: '16:00',
        dinner: '19:00'
      };
    } else if (workoutHour >= 16) {
      // Evening workout
      return {
        breakfast: '08:00',
        morning_snack: '10:30',
        lunch: '13:00',
        pre_workout: `${String(workoutHour - 1).padStart(2, '0')}:00`,
        post_workout: `${String(workoutHour + 1).padStart(2, '0')}:00`,
        dinner: `${String(Math.min(workoutHour + 2, 21)).padStart(2, '0')}:00`
      };
    }
  }
  
  return baseTimings;
}

/**
 * Get meal types based on meals per day and timing strategy
 */
export function getMealTypes(
  mealsPerDay: number,
  strategy: keyof typeof MEAL_TIMING_STRATEGIES,
  isTrainingDay: boolean
): string[] {
  const availableMeals = Object.keys(MEAL_TIMING_STRATEGIES[strategy]);
  
  // Filter out workout meals on non-training days
  const filteredMeals = availableMeals.filter(meal => {
    if (!isTrainingDay && (meal.includes('workout'))) {
      return false;
    }
    return true;
  });
  
  if (mealsPerDay >= filteredMeals.length) {
    return filteredMeals;
  }
  
  // Prioritize meals based on strategy
  if (strategy === 'intermittent_fasting') {
    return filteredMeals.slice(0, mealsPerDay);
  }
  
  // For other strategies, ensure we have essential meals
  const essentialMeals = ['breakfast', 'lunch', 'dinner'].filter(meal => 
    filteredMeals.includes(meal)
  );
  const optionalMeals = filteredMeals.filter(meal => 
    !essentialMeals.includes(meal)
  );
  
  if (mealsPerDay <= essentialMeals.length) {
    return essentialMeals.slice(0, mealsPerDay);
  }
  
  return [
    ...essentialMeals,
    ...optionalMeals.slice(0, mealsPerDay - essentialMeals.length)
  ];
}

/**
 * Get appropriate template for meal type and goal
 */
export function getTemplateForMeal(
  mealType: string,
  goalType: 'muscle_gain' | 'fat_loss' | 'maintenance',
  isTrainingDay: boolean
): string | undefined {
  const templates = MEAL_TYPE_TEMPLATES[mealType as keyof typeof MEAL_TYPE_TEMPLATES];
  if (!templates || templates.length === 0) return undefined;
  
  // Select template based on goal
  if (goalType === 'muscle_gain' && templates.find(t => t.includes('muscle_building'))) {
    return templates.find(t => t.includes('muscle_building'));
  }
  
  if (goalType === 'fat_loss' && templates.find(t => t.includes('lean'))) {
    return templates.find(t => t.includes('lean'));
  }
  
  // Return first available template
  return templates[0];
}

/**
 * Build base meal structure for all days
 */
export function buildMealStructure(config: MealPlanConfig): { days: any[] } {
  const days = [];
  const strategy = config.mealTimingStrategy === 'pre_post_workout' 
    ? 'late_training' 
    : config.mealTimingStrategy;
  
  const goalType = config.goalType || (
    config.targetCalories > (config.userStats.weight_kg * 33) 
      ? 'muscle_gain' 
      : 'fat_loss'
  );
  
  const mealTiming = getOptimalMealTiming(
    strategy as keyof typeof MEAL_TIMING_STRATEGIES,
    goalType,
    '17:00' // Default workout time
  );
  
  // Generate structure for each day
  for (let day = 1; day <= config.durationDays; day++) {
    const isTrainingDay = config.trainingDays.includes(day % 7 || 7);
    const mealTypes = getMealTypes(
      config.mealsPerDay,
      strategy as keyof typeof MEAL_TIMING_STRATEGIES,
      isTrainingDay
    );
    
    // Generate meals with timing
    const meals = mealTypes.map(type => {
      const mealTime = mealTiming[type] || '12:00';
      const template = getTemplateForMeal(type, goalType, isTrainingDay);
      
      return {
        meal_type: type,
        time: mealTime,
        template
      };
    }).sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
    
    days.push({
      day,
      is_training_day: isTrainingDay,
      meals
    });
  }
  
  return { days };
}

/**
 * Convert time string to minutes
 */
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Get timing notes for a meal
 */
export function getTimingNotes(mealType: string, time: string): string {
  const notes: Record<string, string> = {
    pre_workout: 'Consume 60-90 minutes before training for optimal energy.',
    post_workout: 'Consume within 30 minutes post-workout for optimal recovery.',
    breakfast: 'Start your day with balanced nutrition to kickstart metabolism.',
    lunch: 'Mid-day fuel to maintain energy and focus.',
    dinner: 'Evening meal to support recovery and prepare for tomorrow.',
    morning_snack: 'Bridge between breakfast and lunch to maintain stable blood sugar.',
    afternoon_snack: 'Pre-training fuel or afternoon energy boost.',
    evening_snack: 'Optional light snack if needed, avoid heavy foods before bed.'
  };
  
  return notes[mealType] || `Scheduled for ${time}`;
}

/**
 * Distribute daily macros across meals
 */
export function distributeDailyMacros(
  dailyMacros: MacroTargets,
  meals: MealStructure[],
  goalType: 'muscle_gain' | 'fat_loss' | 'maintenance'
): MealStructure[] {
  const distribution = MACRO_DISTRIBUTION[goalType];
  
  return meals.map(meal => {
    const mealDistribution = distribution.meal_distribution[meal.meal_type] || {
      protein: 100 / meals.length,
      carbs: 100 / meals.length,
      fat: 100 / meals.length
    };
    
    const targetMacros: MacroTargets = {
      calories: Math.round(dailyMacros.calories * (
        (mealDistribution.protein * 4 + mealDistribution.carbs * 4 + mealDistribution.fat * 9) / 
        (100 * 4.5)
      )),
      protein: Math.round((dailyMacros.protein * mealDistribution.protein) / 100),
      carbs: Math.round((dailyMacros.carbs * mealDistribution.carbs) / 100),
      fat: Math.round((dailyMacros.fat * mealDistribution.fat) / 100)
    };
    
    return {
      ...meal,
      target_macros: targetMacros
    };
  });
}

// Re-export from macros to avoid circular dependency
import { MACRO_DISTRIBUTION } from './macros.ts';
export { MACRO_DISTRIBUTION };