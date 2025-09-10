// Meal timing strategies
export const MEAL_TIMING_STRATEGIES = {
  standard: {
    breakfast: '08:00',
    morning_snack: '10:30',
    lunch: '13:00',
    afternoon_snack: '15:30',
    pre_workout: '17:00',
    post_workout: '19:00',
    dinner: '20:00',
    evening_snack: '22:00'
  },
  intermittent_fasting: {
    lunch: '13:00',
    afternoon_snack: '15:30',
    pre_workout: '17:00',
    post_workout: '19:00',
    dinner: '20:00'
  },
  early_training: {
    pre_workout: '06:00',
    post_workout: '08:00',
    breakfast: '09:30',
    morning_snack: '11:00',
    lunch: '13:30',
    afternoon_snack: '16:00',
    dinner: '19:00',
    evening_snack: '21:00'
  },
  late_training: {
    breakfast: '08:00',
    morning_snack: '10:30',
    lunch: '13:00',
    afternoon_snack: '15:30',
    pre_workout: '18:00',
    post_workout: '20:00',
    dinner: '20:30'
  }
};

// Meal timing rules for different goals
export const MEAL_TIMING_RULES = {
  muscle_gain: {
    min_meals_per_day: 6,
    protein_timing: {
      max_hours_between: 4,
      post_workout_window: 2,
      pre_sleep: 1
    },
    carb_timing: {
      breakfast_percentage: 25,
      pre_workout_percentage: 20,
      post_workout_percentage: 30,
      other_meals_percentage: 25
    },
    fat_timing: {
      morning_percentage: 30,
      mid_day_percentage: 50,
      evening_percentage: 20,
      workout_window: 'minimize' // Reduce fats around workout
    }
  },
  fat_loss: {
    min_meals_per_day: 4,
    protein_timing: {
      max_hours_between: 5,
      post_workout_window: 2,
      pre_sleep: 1
    },
    carb_timing: {
      breakfast_percentage: 20,
      pre_workout_percentage: 30,
      post_workout_percentage: 40,
      other_meals_percentage: 10
    },
    fat_timing: {
      morning_percentage: 20,
      mid_day_percentage: 60,
      evening_percentage: 20,
      workout_window: 'minimize'
    }
  }
};

// Add supplement timing optimization
export const SUPPLEMENT_TIMING = {
  pre_workout: {
    optimal_window: { start: 30, end: 45 }, // minutes before workout
    supplements: [
      { name: 'Pre-Workout', timing: 30 }, // 30 min before
      { name: 'Citrulline Malate', timing: 45 }, // 45 min before
      { name: 'Beta-Alanine', timing: 30 }, // 30 min before
      { name: 'L-Carnitine', timing: 45 } // 45 min before
    ]
  },
  post_workout: {
    optimal_window: { start: 0, end: 30 }, // minutes after workout
    supplements: [
      { name: 'Whey Protein', timing: 0 }, // immediately after
      { name: 'Creatine', timing: 0 }, // with post-workout shake
      { name: 'EAAs', timing: 0 }, // with post-workout shake
      { name: 'BCAAs', timing: 0 } // with post-workout shake
    ]
  },
  morning: {
    optimal_window: { start: 0, end: 60 }, // minutes after waking
    supplements: [
      { name: 'Multivitamin', timing: 30 }, // with first meal
      { name: 'Vitamin D3', timing: 30 }, // with first meal
      { name: 'Fish Oil', timing: 30 } // with first meal
    ]
  },
  evening: {
    optimal_window: { start: -120, end: -30 }, // minutes before bed
    supplements: [
      { name: 'Casein Protein', timing: -60 }, // 1 hour before bed
      { name: 'ZMA', timing: -30 }, // 30 min before bed
      { name: 'Magnesium', timing: -30 } // 30 min before bed
    ]
  },
  with_meals: {
    supplements: [
      { name: 'Digestive Enzymes', timing: 0 }, // with meal
      { name: 'Fish Oil', timing: 0 }, // with meal
      { name: 'CLA', timing: 0 } // with meal
    ]
  }
};

// Function to get optimal meal timing based on schedule and goals
export function getOptimalMealTiming(
  strategy: keyof typeof MEAL_TIMING_STRATEGIES,
  goal: keyof typeof MEAL_TIMING_RULES,
  workoutTime: string,
  wakeTime: string = '07:00',
  bedTime: string = '23:00'
) {
  const baseSchedule = MEAL_TIMING_STRATEGIES[strategy];
  const rules = MEAL_TIMING_RULES[goal];
  
  // Convert times to minutes for easier calculations
  const workoutMinutes = timeToMinutes(workoutTime);
  const wakeMinutes = timeToMinutes(wakeTime);
  const bedMinutes = timeToMinutes(bedTime);
  
  // Adjust meal times based on workout time
  const adjustedSchedule: Record<string, string> = {};
  const workoutDuration = 60; // 1 hour workout
  
  // Calculate pre and post workout windows
  const preWorkoutWindow = workoutMinutes - 60; // 1 hour before workout
  const postWorkoutWindow = workoutMinutes + workoutDuration + 30; // 30 min after workout
  
  // Adjust each meal time
  Object.entries(baseSchedule).forEach(([meal, time]) => {
    const mealMinutes = timeToMinutes(time);
    let adjustedTime = mealMinutes;
    
    // Adjust meals around workout
    if (meal === 'pre_workout') {
      adjustedTime = preWorkoutWindow;
    } else if (meal === 'post_workout') {
      adjustedTime = postWorkoutWindow;
    } else {
      // Adjust other meals to maintain spacing
      if (mealMinutes > preWorkoutWindow && mealMinutes < postWorkoutWindow) {
        if (mealMinutes - preWorkoutWindow < postWorkoutWindow - mealMinutes) {
          adjustedTime = preWorkoutWindow - 60; // Move before pre-workout
        } else {
          adjustedTime = postWorkoutWindow + 60; // Move after post-workout
        }
      }
    }
    
    // Ensure meal is within wake/bed times
    adjustedTime = Math.max(wakeMinutes + 30, Math.min(bedMinutes - 60, adjustedTime));
    adjustedSchedule[meal] = minutesToTime(adjustedTime);
  });
  
  return adjustedSchedule;
}

// Helper function to convert time string to minutes
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Helper function to convert minutes to time string
function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

// Function to get macro distribution for a meal based on timing
export function getMealMacroDistribution(
  mealTime: string,
  workoutTime: string,
  goal: keyof typeof MEAL_TIMING_RULES,
  dailyMacros: { protein: number; carbs: number; fat: number }
) {
  const rules = MEAL_TIMING_RULES[goal];
  const mealMinutes = timeToMinutes(mealTime);
  const workoutMinutes = timeToMinutes(workoutTime);
  const hoursDiff = (mealMinutes - workoutMinutes) / 60;
  
  let distribution = {
    protein: dailyMacros.protein / 6, // Base even distribution
    carbs: dailyMacros.carbs / 6,
    fat: dailyMacros.fat / 6
  };
  
  // Adjust based on workout timing
  if (hoursDiff >= -1 && hoursDiff <= 0) {
    // Pre-workout: High carbs, moderate protein, low fat
    distribution = {
      protein: dailyMacros.protein * 0.15,
      carbs: dailyMacros.carbs * rules.carb_timing.pre_workout_percentage / 100,
      fat: dailyMacros.fat * 0.05
    };
  } else if (hoursDiff > 0 && hoursDiff <= 2) {
    // Post-workout: High carbs, high protein, low fat
    distribution = {
      protein: dailyMacros.protein * 0.25,
      carbs: dailyMacros.carbs * rules.carb_timing.post_workout_percentage / 100,
      fat: dailyMacros.fat * 0.05
    };
  } else if (mealTime.startsWith('08')) {
    // Breakfast: Moderate everything
    distribution = {
      protein: dailyMacros.protein * 0.2,
      carbs: dailyMacros.carbs * rules.carb_timing.breakfast_percentage / 100,
      fat: dailyMacros.fat * rules.fat_timing.morning_percentage / 100
    };
  } else if (mealTime.startsWith('22')) {
    // Evening: High protein, low carb, moderate fat
    distribution = {
      protein: dailyMacros.protein * 0.2,
      carbs: dailyMacros.carbs * 0.05,
      fat: dailyMacros.fat * rules.fat_timing.evening_percentage / 100
    };
  }
  
  return {
    protein: Math.round(distribution.protein),
    carbs: Math.round(distribution.carbs),
    fat: Math.round(distribution.fat)
  };
} 

// Function to get supplement timing for a meal
export function getSupplementTiming(
  mealTime: string,
  workoutTime: string,
  wakeTime: string = '07:00',
  bedTime: string = '23:00'
): Array<{ name: string; dosage: string; timing: string }> {
  const mealMinutes = timeToMinutes(mealTime);
  const workoutMinutes = timeToMinutes(workoutTime);
  const wakeMinutes = timeToMinutes(wakeTime);
  const bedMinutes = timeToMinutes(bedTime);
  
  const supplements: Array<{ name: string; dosage: string; timing: string }> = [];
  
  // Check pre-workout window
  const minutesBeforeWorkout = workoutMinutes - mealMinutes;
  if (minutesBeforeWorkout >= SUPPLEMENT_TIMING.pre_workout.optimal_window.start && 
      minutesBeforeWorkout <= SUPPLEMENT_TIMING.pre_workout.optimal_window.end) {
    SUPPLEMENT_TIMING.pre_workout.supplements.forEach(supp => {
      supplements.push({
        name: supp.name,
        dosage: getSupplementDosage(supp.name),
        timing: `${supp.timing} minutes before training`
      });
    });
  }
  
  // Check post-workout window
  const minutesAfterWorkout = mealMinutes - (workoutMinutes + 60); // 60 min workout
  if (minutesAfterWorkout >= SUPPLEMENT_TIMING.post_workout.optimal_window.start && 
      minutesAfterWorkout <= SUPPLEMENT_TIMING.post_workout.optimal_window.end) {
    SUPPLEMENT_TIMING.post_workout.supplements.forEach(supp => {
      supplements.push({
        name: supp.name,
        dosage: getSupplementDosage(supp.name),
        timing: 'immediately after workout'
      });
    });
  }
  
  // Check morning window
  const minutesAfterWake = mealMinutes - wakeMinutes;
  if (minutesAfterWake >= SUPPLEMENT_TIMING.morning.optimal_window.start && 
      minutesAfterWake <= SUPPLEMENT_TIMING.morning.optimal_window.end) {
    SUPPLEMENT_TIMING.morning.supplements.forEach(supp => {
      supplements.push({
        name: supp.name,
        dosage: getSupplementDosage(supp.name),
        timing: 'with first meal'
      });
    });
  }
  
  // Check evening window
  const minutesBeforeBed = bedMinutes - mealMinutes;
  if (minutesBeforeBed >= Math.abs(SUPPLEMENT_TIMING.evening.optimal_window.start) && 
      minutesBeforeBed <= Math.abs(SUPPLEMENT_TIMING.evening.optimal_window.end)) {
    SUPPLEMENT_TIMING.evening.supplements.forEach(supp => {
      supplements.push({
        name: supp.name,
        dosage: getSupplementDosage(supp.name),
        timing: `${Math.abs(supp.timing)} minutes before bed`
      });
    });
  }
  
  // Add with-meal supplements
  SUPPLEMENT_TIMING.with_meals.supplements.forEach(supp => {
    supplements.push({
      name: supp.name,
      dosage: getSupplementDosage(supp.name),
      timing: 'with meal'
    });
  });
  
  return supplements;
}

// Helper function to get supplement dosage
function getSupplementDosage(supplementName: string): string {
  const dosages: Record<string, string> = {
    'Pre-Workout': '1 serving',
    'Citrulline Malate': '6-8g',
    'Beta-Alanine': '3-5g',
    'L-Carnitine': '2-3g',
    'Whey Protein': '25-30g',
    'Creatine': '5g',
    'EAAs': '5-10g',
    'BCAAs': '5-10g',
    'Multivitamin': '1 serving',
    'Vitamin D3': '2000-5000 IU',
    'Fish Oil': '2000-3000mg',
    'Casein Protein': '30g',
    'ZMA': '1 serving',
    'Magnesium': '200-400mg',
    'Digestive Enzymes': '1 serving',
    'CLA': '3-4g'
  };
  
  return dosages[supplementName] || '1 serving';
} 