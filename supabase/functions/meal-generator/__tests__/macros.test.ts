// Tests for macro calculation utilities

import { assertEquals, assertExists } from 'https://deno.land/std@0.168.0/testing/asserts.ts';
import {
  calculateMacros,
  calculateOptimalMacros,
  optimizeMealMacros,
  scaleFoodPortions,
  validateMacroTargets
} from '../lib/macros.ts';
import { MealPlanConfig, MacroTargets } from '../types.ts';

Deno.test('calculateMacros - scales macros correctly', () => {
  const baseMacros = {
    calories: 100,
    protein: 20,
    carbs: 10,
    fat: 5
  };
  
  const result = calculateMacros(baseMacros, 150); // 150g portion
  
  assertEquals(result.calories, 150);
  assertEquals(result.protein, 30);
  assertEquals(result.carbs, 15);
  assertEquals(result.fat, 7.5);
});

Deno.test('calculateMacros - handles decimal rounding', () => {
  const baseMacros = {
    calories: 143,
    protein: 12.6,
    carbs: 0.7,
    fat: 9.5
  };
  
  const result = calculateMacros(baseMacros, 75); // 75g portion
  
  assertEquals(result.calories, 107);
  assertEquals(result.protein, 9.5); // Rounded to 1 decimal
  assertEquals(result.carbs, 0.5);
  assertEquals(result.fat, 7.1);
});

Deno.test('calculateOptimalMacros - muscle gain profile', () => {
  const config: MealPlanConfig = {
    durationDays: 7,
    mealsPerDay: 6,
    targetCalories: 3000,
    targetProtein: 200,
    targetCarbs: 350,
    targetFat: 100,
    dietaryRestrictions: [],
    mealTimingStrategy: 'regular',
    trainingDays: [1, 3, 5],
    userStats: {
      weight_kg: 80,
      height_cm: 180,
      age: 25,
      gender: 'male',
      fitness_level: 'intermediate'
    },
    goalType: 'muscle_gain',
    user_id: 'test-user'
  };
  
  const result = calculateOptimalMacros(config);
  
  // Should use 2.2g/kg for muscle gain
  assertEquals(result.protein, 200); // Max of minimum (200) and calculated (176)
  assertExists(result.distribution);
  assertEquals(result.distribution.breakfast.protein, 25);
});

Deno.test('calculateOptimalMacros - fat loss profile', () => {
  const config: MealPlanConfig = {
    durationDays: 7,
    mealsPerDay: 5,
    targetCalories: 1800,
    targetProtein: 150,
    targetCarbs: 150,
    targetFat: 60,
    dietaryRestrictions: [],
    mealTimingStrategy: 'regular',
    trainingDays: [2, 4, 6],
    userStats: {
      weight_kg: 70,
      height_cm: 165,
      age: 30,
      gender: 'female',
      fitness_level: 'beginner'
    },
    goalType: 'fat_loss',
    user_id: 'test-user'
  };
  
  const result = calculateOptimalMacros(config);
  
  // Should use 2.4g/kg for fat loss
  assertEquals(result.protein, 180); // Max of minimum (180) and calculated (168)
  assertEquals(result.fat, 60); // 30% of 1800 calories
});

Deno.test('validateMacroTargets - valid macros', () => {
  const macros: MacroTargets = {
    calories: 2000,
    protein: 150,
    carbs: 200,
    fat: 67
  };
  
  const result = validateMacroTargets(macros);
  
  assertEquals(result.valid, true);
  assertEquals(result.errors.length, 0);
});

Deno.test('validateMacroTargets - calorie mismatch', () => {
  const macros: MacroTargets = {
    calories: 2000,
    protein: 150, // 600 cal
    carbs: 200,   // 800 cal
    fat: 100      // 900 cal = 2300 total
  };
  
  const result = validateMacroTargets(macros);
  
  assertEquals(result.valid, false);
  assertEquals(result.errors.length, 1);
  assertEquals(result.errors[0].includes('Calorie calculation mismatch'), true);
});

Deno.test('validateMacroTargets - macros too low', () => {
  const macros: MacroTargets = {
    calories: 1000,
    protein: 30,
    carbs: 40,
    fat: 15
  };
  
  const result = validateMacroTargets(macros);
  
  assertEquals(result.valid, false);
  assertEquals(result.errors.length, 4); // All values too low
});

Deno.test('scaleFoodPortions - scales to match targets', () => {
  const foods = [
    {
      fdc_id: 1,
      portion_grams: 100,
      macros: { calories: 200, protein: 30, carbs: 10, fat: 5 }
    },
    {
      fdc_id: 2,
      portion_grams: 50,
      macros: { calories: 100, protein: 5, carbs: 20, fat: 2 }
    }
  ];
  
  const targetMacros: MacroTargets = {
    calories: 450,
    protein: 70,
    carbs: 60,
    fat: 14
  };
  
  const result = scaleFoodPortions(foods, targetMacros);
  
  // Should scale up but not exceed 1.5x
  assertEquals(result[0].portion_grams, 150); // Capped at 1.5x
  assertEquals(result[1].portion_grams, 75);  // Capped at 1.5x
});

Deno.test('optimizeMealMacros - pre-workout timing', () => {
  const config: MealPlanConfig = {
    durationDays: 1,
    mealsPerDay: 6,
    targetCalories: 2500,
    targetProtein: 180,
    targetCarbs: 300,
    targetFat: 80,
    dietaryRestrictions: [],
    mealTimingStrategy: 'pre_post_workout',
    trainingDays: [new Date().getDay()], // Today is training day
    userStats: {
      weight_kg: 75,
      height_cm: 175,
      age: 28,
      gender: 'male',
      fitness_level: 'intermediate'
    },
    user_id: 'test-user'
  };
  
  const dailyMacros = {
    calories: 2500,
    protein: 180,
    carbs: 300,
    fat: 80,
    distribution: {
      pre_workout: { protein: 5, carbs: 15, fat: 5 }
    }
  };
  
  const result = optimizeMealMacros('pre_workout', '16:00', config, dailyMacros);
  
  // Pre-workout should have increased carbs
  assertExists(result.carbs);
  assertEquals(result.carbs > 40, true); // Should be higher than base 15% of 300g
});